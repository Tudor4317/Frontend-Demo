import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Card, { CardContent, CardHeader } from '../components/Card.jsx';
import Badge from '../components/Badge.jsx';
import { showToast } from '../components/Toast.jsx';
import { useAuth } from '../auth/AuthContext';
import {
  fetchAssistantStatus,
  fetchLibraryImages,
  sendAssistantMessage,
} from '../api/apiClient.js';
import {
  ArrowUpIcon,
  BotIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  CloudRainIcon,
  HistoryIcon,
  ImageIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchIcon,
  SparklesIcon,
  TreeIcon,
  Trash2Icon,
  UserIcon,
  WarningIcon,
  XCircleIcon,
  XIcon,
} from '../components/icons.jsx';
import cx from '../components/cx.js';

const STORAGE_KEY = 'ts.assistant.chats.v1';
const MAX_CHATS = 15;
const MAX_MESSAGES = 80;
const MAX_ATTACHMENTS = 8;

const WELCOME = {
  role: 'assistant',
  content:
    'Ask about the capture dates, coordinates and tree counts of your photos. Attach a library image with + to review its trees, or ask for a comparison between two datasets.',
  toolCalls: [],
  reasoning: [],
  photos: [],
};

/* ------------------------------- storage -------------------------------- */
function newId() {
  return `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function createChat() {
  return {
    id: newId(),
    title: 'New chat',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [{ ...WELCOME, ts: Date.now() }],
  };
}

function loadChats() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (Array.isArray(parsed)) {
      const valid = parsed.filter((chat) => chat && chat.id && Array.isArray(chat.messages));
      if (valid.length) return valid.slice(0, MAX_CHATS);
    }
  } catch {
    // A corrupt history should never break the page: start a fresh chat.
  }
  return [createChat()];
}

function saveChats(chats) {
  try {
    // Tool results can be large (dataset listings, weather payloads). They are
    // only needed while the answer is on screen, so drop them before storing
    // the conversation history — the summary and arguments stay.
    const compact = chats.slice(0, MAX_CHATS).map((chat) => ({
      ...chat,
      messages: chat.messages.map((message) => {
        if (!message.toolCalls?.length) return message;
        return {
          ...message,
          toolCalls: message.toolCalls.map((call) => {
            const clone = { ...call };
            delete clone.result;
            return clone;
          }),
        };
      }),
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // Storage can be full or disabled; the session still works in memory.
  }
}

function relativeTime(ts) {
  if (!ts) return '';
  const seconds = Math.max(1, Math.round((Date.now() - ts) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/* -------------------------------- page ---------------------------------- */
export default function AssistantPage() {
  const { user } = useAuth();
  const initial = useMemo(loadChats, []);
  const [chats, setChats] = useState(initial);
  const [activeId, setActiveId] = useState(initial[0].id);
  const [input, setInput] = useState('');
  const [attached, setAttached] = useState([]);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [library, setLibrary] = useState([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  const activeChat = chats.find((chat) => chat.id === activeId) || chats[0];
  const messages = useMemo(() => activeChat?.messages || [], [activeChat]);

  useEffect(() => {
    saveChats(chats);
  }, [chats]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeId, messages, sending]);

  // Auto-grow the composer as the draft gets longer.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 192)}px`;
  }, [input]);

  const loadStatus = async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      setStatus(await fetchAssistantStatus());
    } catch (err) {
      setStatusError(
        err?.response?.data?.message || err?.message || 'Could not read assistant status.',
      );
    } finally {
      setStatusLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const updateMessages = useCallback(
    (updater, { titleFrom } = {}) => {
      setChats((list) =>
        list.map((chat) => {
          if (chat.id !== activeId) return chat;
          const next = typeof updater === 'function' ? updater(chat.messages) : updater;
          return {
            ...chat,
            messages: next.slice(-MAX_MESSAGES),
            title:
              titleFrom && chat.title === 'New chat'
                ? titleFrom.length > 52
                  ? `${titleFrom.slice(0, 52)}…`
                  : titleFrom
                : chat.title,
            updatedAt: Date.now(),
          };
        }),
      );
    },
    [activeId],
  );

  const startNewChat = () => {
    const chat = createChat();
    setChats((list) => [chat, ...list].slice(0, MAX_CHATS));
    setActiveId(chat.id);
    setAttached([]);
    setInput('');
    inputRef.current?.focus();
  };

  const selectChat = (id) => {
    if (id === activeId) return;
    setActiveId(id);
    setAttached([]);
    setInput('');
  };

  const deleteChat = (id) => {
    const remaining = chats.filter((chat) => chat.id !== id);
    if (!remaining.length) {
      const chat = createChat();
      setChats([chat]);
      setActiveId(chat.id);
      return;
    }
    setChats(remaining);
    if (id === activeId) setActiveId(remaining[0].id);
  };

  const openPicker = async () => {
    setPickerOpen(true);
    if (library.length || libraryLoading) return;
    setLibraryLoading(true);
    try {
      const data = await fetchLibraryImages();
      setLibrary(data.images || []);
    } catch {
      showToast({
        title: 'Library unavailable',
        message: 'Could not load your library images.',
        type: 'error',
      });
    } finally {
      setLibraryLoading(false);
    }
  };

  const send = async (text) => {
    const content = (text ?? input).trim();
    if (!content || sending) return;

    const photoAttachments = attached;
    const userMessage = {
      role: 'user',
      content,
      ts: Date.now(),
      attachments: photoAttachments.map((photo) => ({
        id: photo.id,
        name: photo.name,
        thumbnailUrl: photo.thumbnailUrl,
        processedImageUrl: photo.processedImageUrl,
        captureDate: photo.captureDate || photo.date,
        treeCount: photo.treeCount,
      })),
    };

    const history = [...messages, userMessage]
      .filter(
        (message) =>
          message.role === 'user' ||
          (message.role === 'assistant' && message.content && !message.error),
      )
      .map((message) => ({ role: message.role, content: message.content }));

    updateMessages((current) => [...current, userMessage], { titleFrom: content });
    setInput('');
    setAttached([]);
    setSending(true);

    try {
      const reply = await sendAssistantMessage({
        messages: history,
        attachments: photoAttachments.map((photo) => photo.id),
      });
      updateMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: reply.blocked ? reply.message : reply.message || 'No answer returned.',
          model: reply.model,
          blocked: Boolean(reply.blocked),
          guardrail: reply.guardrail,
          toolCalls: (reply.toolCalls || []).filter((call) => call.name !== 'answer'),
          reasoning: reply.reasoning || [],
          photos: reply.photos || [],
          usage: reply.usage,
          rounds: reply.rounds,
          ts: Date.now(),
        },
      ]);
      loadStatus();
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        err?.message ||
        'The assistant is unavailable.';
      updateMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: message,
          error: true,
          toolCalls: [],
          reasoning: [],
          photos: [],
          ts: Date.now(),
        },
      ]);
      showToast({ title: 'Assistant error', message, type: 'error' });
    } finally {
      setSending(false);
    }
  };

  const maxAttachments = status?.maxAttachments || MAX_ATTACHMENTS;

  return (
    <div className="space-y-5">
      <div className="animate-fade-in-down flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary-100 bg-primary-50 text-primary-700">
            <BotIcon className="h-5 w-5" />
          </div>
          <h2 className="text-3xl font-medium tracking-tight text-neutral-900">Assistant</h2>
        </div>
      </div>

      {!statusLoading && status && !status.reachable && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <WarningIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Model service is not reachable</p>
            <p className="mt-0.5 text-xs leading-relaxed">
              {status.error || 'Start the local model service first.'}
              <br />
              Run <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                ollama serve
              </code>{' '}
              and then{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                ollama pull {status.configuredModel}
              </code>
              .
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="relative flex min-h-[640px] flex-col overflow-hidden border-white/70 bg-gradient-to-b from-white via-white to-primary-50/40 shadow-card">
          <CardHeader className="flex items-center justify-between gap-3 border-white/70 bg-white/60 backdrop-blur">
            <div className="flex min-w-0 items-center gap-2">
              <SparklesIcon className="h-5 w-5 text-accent-600" />
              <h3 className="truncate font-semibold text-neutral-800">Conversation</h3>
              {activeChat?.title && activeChat.title !== 'New chat' && (
                <span className="truncate text-xs text-neutral-400">· {activeChat.title}</span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {status?.thinking && (
                <span className="hidden rounded-full border border-accent-200 bg-accent-50 px-2 py-0.5 text-[10px] font-medium text-accent-700 sm:inline">
                  reasoning on
                </span>
              )}
              <button
                type="button"
                onClick={startNewChat}
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-neutral-600 shadow-sm transition-colors hover:border-primary-300 hover:text-primary-700"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                New chat
              </button>
            </div>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col p-0">
            <div
              className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6"
              style={{ maxHeight: '60vh' }}
            >
              {messages.map((message, index) => (
                <MessageRow
                  key={`${activeChat?.id}-${index}`}
                  message={message}
                  userName={user?.name || user?.email || 'You'}
                />
              ))}
              {sending && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Avatar assistant />
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
                      Assistant
                    </span>
                  </div>
                  <p className="flex items-center gap-2 pl-10 text-sm text-neutral-500">
                    <span className="flex gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary-400 [animation-delay:-0.2s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary-400 [animation-delay:-0.1s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary-400" />
                    </span>
                    Thinking with the local model…
                  </p>
                </div>
              )}
              <div ref={endRef} />
            </div>

            <div className="border-t border-white/70 bg-white/40 px-3 py-3 backdrop-blur-sm sm:px-4">
              <div className="rounded-[26px] border border-neutral-200/70 bg-white/70 p-2 shadow-[0_14px_40px_-18px_rgba(16,24,40,0.35)] backdrop-blur-xl transition focus-within:border-primary-300 focus-within:ring-4 focus-within:ring-primary-100/60">
                {attached.length > 0 && (
                  <div className="flex flex-wrap gap-2 px-1 pb-1 pt-2">
                    {attached.map((photo) => (
                      <span
                        key={photo.id}
                        className="group flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white/90 py-1 pl-1 pr-2 text-[11px] text-neutral-700 shadow-sm"
                      >
                        <span className="h-6 w-6 overflow-hidden rounded-full bg-neutral-100">
                          {(photo.thumbnailUrl || photo.processedImageUrl) && (
                            <img
                              src={photo.thumbnailUrl || photo.processedImageUrl}
                              alt={photo.name}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </span>
                        <span className="max-w-[9rem] truncate">{photo.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setAttached((list) => list.filter((p) => p.id !== photo.id))
                          }
                          className="rounded-full p-0.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                          aria-label={`Remove ${photo.name}`}
                        >
                          <XIcon className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-end gap-1.5 pt-1.5">
                  <button
                    type="button"
                    onClick={openPicker}
                    disabled={sending}
                    title="Attach library images"
                    aria-label="Attach library images"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-white/90 text-neutral-600 shadow-sm transition-colors hover:border-primary-300 hover:text-primary-700 disabled:opacity-50"
                  >
                    <PlusIcon className="h-4 w-4" />
                  </button>

                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        send();
                      }
                    }}
                    rows={1}
                    placeholder="Ask about your photos, trees, datasets — or attach an image and ask what changed…"
                    className="max-h-48 min-h-[42px] flex-1 resize-none border-0 bg-transparent px-1 py-2.5 text-sm text-neutral-800 shadow-none placeholder-neutral-400 focus:border-0 focus:ring-0"
                    disabled={sending}
                  />

                  <button
                    type="button"
                    onClick={() => send()}
                    disabled={!input.trim() || sending}
                    aria-label="Send message"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-600 text-white shadow-sm transition-all hover:bg-primary-700 disabled:opacity-40"
                  >
                    <ArrowUpIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <HistoryCard
            chats={chats}
            activeId={activeId}
            onSelect={selectChat}
            onDelete={deleteChat}
            onNew={startNewChat}
          />
          <StatusCard
            status={status}
            loading={statusLoading}
            error={statusError}
            onRefresh={loadStatus}
          />
        </div>
      </div>

      {pickerOpen && (
        <LibraryPicker
          images={library}
          loading={libraryLoading}
          attached={attached}
          max={maxAttachments}
          onClose={() => setPickerOpen(false)}
          onConfirm={(selection) => {
            setAttached(selection);
            setPickerOpen(false);
            inputRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------ messages -------------------------------- */
function MessageRow({ message, userName }) {
  const isUser = message.role === 'user';
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Avatar assistant={!isUser} />
        {isUser ? (
          <span className="text-xs font-semibold text-neutral-700">{userName || 'You'}</span>
        ) : (
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
            Assistant
          </span>
        )}
        {message.blocked && (
          <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-amber-600">
            <WarningIcon className="h-3.5 w-3.5" /> Out of scope
          </span>
        )}
        {message.error && (
          <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-red-600">
            <XCircleIcon className="h-3.5 w-3.5" /> Error
          </span>
        )}
      </div>

      <div
        className={cx(
          'min-w-0 pl-10 text-sm leading-relaxed',
          message.error ? 'text-red-700' : 'text-neutral-700',
        )}
      >
        {isUser && message.attachments?.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {message.attachments.map((photo) => (
              <span
                key={photo.id}
                className="flex items-center gap-1.5 rounded-full border border-primary-200 bg-white/90 py-1 pl-1 pr-2 text-[11px] text-neutral-700 shadow-sm"
              >
                <span className="h-6 w-6 overflow-hidden rounded-full bg-neutral-100">
                  {(photo.thumbnailUrl || photo.processedImageUrl) && (
                    <img
                      src={photo.thumbnailUrl || photo.processedImageUrl}
                      alt={photo.name}
                      className="h-full w-full object-cover"
                    />
                  )}
                </span>
                <span className="max-w-[9rem] truncate">{photo.name}</span>
              </span>
            ))}
          </div>
        )}
        <RichText text={message.content} />
      </div>

      {(message.reasoning?.length > 0 ||
        message.toolCalls?.length > 0 ||
        message.photos?.length > 0) && (
        <div className="space-y-2 pl-10">
          {message.reasoning?.length > 0 && <ReasoningBlock items={message.reasoning} />}
          {message.toolCalls?.length > 0 && <ToolTrace calls={message.toolCalls} />}
          {message.photos?.length > 0 && <PhotoAttachments photos={message.photos} />}
        </div>
      )}
    </div>
  );
}

function Avatar({ assistant }) {
  return assistant ? (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-sm">
      <BotIcon className="h-4 w-4" />
    </span>
  ) : (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-neutral-100 text-neutral-500">
      <UserIcon className="h-4 w-4" />
    </span>
  );
}

/* ------------------------------- reasoning ------------------------------ */
function ReasoningBlock({ items }) {
  const totalMs = items.reduce((sum, item) => sum + (item.durationMs || 0), 0);
  return (
    <details className="group rounded-xl border border-neutral-200/80 bg-neutral-50/80 text-xs shadow-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2">
        <SparklesIcon className="h-3.5 w-3.5 shrink-0 text-accent-500" />
        <span className="font-medium text-neutral-700">Reasoning</span>
        <span className="text-neutral-400">
          {items.length} step{items.length > 1 ? 's' : ''}
          {totalMs ? ` · ${(totalMs / 1000).toFixed(1)}s` : ''}
        </span>
        <ChevronDownIcon className="ml-auto h-3.5 w-3.5 text-neutral-400 transition-transform group-open:rotate-180" />
      </summary>
      <div className="max-h-64 space-y-2 overflow-y-auto border-t border-neutral-200/70 px-3 py-2">
        {items.map((item) => (
          <div key={item.round}>
            <p className="text-[10px] uppercase tracking-wide text-neutral-400">
              Round {item.round}
            </p>
            <p className="whitespace-pre-line text-[12px] leading-relaxed text-neutral-600">
              {item.text}
            </p>
          </div>
        ))}
      </div>
    </details>
  );
}

/* ------------------------------ tool trace ------------------------------ */
function ToolTrace({ calls }) {
  const visible = calls.filter((call) => call.name !== 'answer');
  if (!visible.length) return null;
  const totalMs = visible.reduce((sum, call) => sum + (call.durationMs || 0), 0);

  return (
    <details className="group rounded-xl border border-neutral-200/80 bg-white/80 text-xs shadow-sm backdrop-blur">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2">
        <CheckCircleIcon className="h-3.5 w-3.5 shrink-0 text-primary-600" />
        <span className="font-medium text-neutral-700">
          Used {visible.length} tool{visible.length > 1 ? 's' : ''}
        </span>
        {totalMs ? <span className="text-neutral-400">· {totalMs}ms</span> : null}
        <ChevronDownIcon className="ml-auto h-3.5 w-3.5 text-neutral-400 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-1 border-t border-neutral-200/70 px-2 py-2">
        {visible.map((call, index) => (
          <ToolCallRow key={`${call.name}-${index}`} call={call} />
        ))}
      </div>
    </details>
  );
}

function ToolCallRow({ call }) {
  const weatherResult =
    call.name === 'weather_for_photo' && call.result?.weather ? call.result : null;

  return (
    <details className="rounded-lg border border-neutral-200/70 bg-neutral-50/60">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-2.5 py-1.5">
        {call.ok === false || call.error ? (
          <XCircleIcon className="h-3.5 w-3.5 shrink-0 text-red-500" />
        ) : (
          <CheckCircleIcon className="h-3.5 w-3.5 shrink-0 text-primary-600" />
        )}
        <span className="font-mono font-medium text-neutral-700">{call.name}</span>
        <span className="min-w-0 flex-1 truncate text-neutral-500">{call.summary}</span>
        {call.durationMs != null && (
          <span className="shrink-0 text-[10px] text-neutral-400">{call.durationMs}ms</span>
        )}
      </summary>
      <div className="space-y-2 border-t border-neutral-200/70 px-2.5 py-2">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-neutral-400">arguments</p>
          <pre className="mt-0.5 overflow-x-auto whitespace-pre-wrap break-words font-mono text-[11px] text-neutral-600">
            {JSON.stringify(call.arguments ?? {}, null, 2)}
          </pre>
        </div>

        {weatherResult && <WeatherCard result={weatherResult} />}

        {call.error && <p className="text-[11px] text-red-600">{call.error}</p>}
        {call.result && !weatherResult && (
          <details className="rounded-md bg-white/70">
            <summary className="cursor-pointer list-none px-1 py-0.5 text-[10px] uppercase tracking-wide text-neutral-400">
              result
            </summary>
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words px-1 pb-1 font-mono text-[11px] text-neutral-600">
              {JSON.stringify(call.result, null, 2)}
            </pre>
          </details>
        )}
      </div>
    </details>
  );
}

function WeatherCard({ result }) {
  const weather = result.weather || {};
  return (
    <div className="rounded-lg border border-sky-200/80 bg-sky-50/70 p-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <CloudRainIcon className="h-4 w-4 text-sky-600" />
        <span className="text-xs font-semibold text-sky-900">Weather · {result.date}</span>
        <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">
          {result.provider === 'open-meteo' ? 'historical archive' : 'openweather'}
        </span>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-1.5 text-[11px]">
        <WeatherStat
          label="Temp"
          value={
            weather.tempMinC != null && weather.tempMaxC != null
              ? `${weather.tempMinC}–${weather.tempMaxC} °C`
              : weather.tempC != null
                ? `${weather.tempC} °C`
                : '—'
          }
        />
        <WeatherStat label="Rain" value={`${weather.precipitationMm ?? 0} mm`} />
        <WeatherStat label="Wind" value={`${weather.windSpeedKmh ?? '—'} km/h`} />
      </div>
      <p className="mt-1.5 text-[11px] text-sky-800/90">{result.summary}</p>

      {result.possibilities?.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {result.possibilities.slice(0, 4).map((item) => (
            <span
              key={item.cause}
              title={item.evidence}
              className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-medium text-sky-800"
            >
              {item.cause}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function WeatherStat({ label, value }) {
  return (
    <div className="rounded-md bg-white/70 px-1.5 py-1">
      <p className="text-[9px] uppercase tracking-wide text-sky-500">{label}</p>
      <p className="font-medium text-sky-900">{value}</p>
    </div>
  );
}

/* ------------------------------ attachments ----------------------------- */
function PhotoAttachments({ photos }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {photos.map((photo) => (
        <div
          key={photo.id}
          className="overflow-hidden rounded-lg border border-neutral-200 bg-white"
        >
          {photo.processedImageUrl ? (
            <img
              src={photo.thumbnailUrl || photo.processedImageUrl}
              alt={photo.name}
              className="h-28 w-full bg-neutral-50 object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-20 items-center justify-center bg-neutral-50">
              <TreeIcon className="h-6 w-6 text-neutral-300" />
            </div>
          )}
          <div className="space-y-0.5 p-2">
            <p className="truncate text-xs font-medium text-neutral-700">{photo.name}</p>
            <p className="text-[10px] text-neutral-500">
              {[photo.captureDate, photo.treeCount != null ? `${photo.treeCount} trees` : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------- picker -------------------------------- */
function LibraryPicker({ images, loading, attached, max, onClose, onConfirm }) {
  const [selected, setSelected] = useState(attached.map((photo) => photo.id));
  const [query, setQuery] = useState('');

  useEffect(() => {
    setSelected(attached.map((photo) => photo.id));
    // Only re-sync when the picker opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return images;
    return images.filter((image) =>
      `${image.name} ${image.description || ''}`.toLowerCase().includes(needle),
    );
  }, [images, query]);

  const toggle = (id) => {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((value) => value !== id);
      if (current.length >= max) {
        showToast({
          title: 'Attachment limit',
          message: `Attach at most ${max} images per message.`,
          type: 'warning',
        });
        return current;
      }
      return [...current, id];
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/50 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Attach library images"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="mx-auto w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start gap-3 border-b border-neutral-100 px-5 py-4">
          <div className="min-w-0 flex-1">
            <h3 className="flex items-center gap-2 text-base font-semibold text-neutral-900">
              <ImageIcon className="h-5 w-5 text-accent-600" />
              Attach from your library
            </h3>
            <p className="mt-0.5 text-xs text-neutral-500">
              The assistant only sees the metadata and preview of library images — not your disk.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close the picker"
            className="rounded-full p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-neutral-100 px-5 py-3">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter by name or description…"
              className="block w-full rounded-lg border-neutral-300 py-2 pl-8 text-sm shadow-sm placeholder-neutral-400 focus:border-primary-500 focus:ring-primary-500"
            />
          </div>
          <span className="shrink-0 text-xs text-neutral-500">
            {selected.length}/{max} selected
          </span>
        </div>

        <div className="max-h-[55vh] overflow-y-auto px-5 py-4">
          {loading && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {[0, 1, 2, 3].map((key) => (
                <div key={key} className="aspect-square animate-pulse rounded-xl bg-neutral-100" />
              ))}
            </div>
          )}

          {!loading && images.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 px-6 py-10 text-center">
              <ImageIcon className="mb-2 h-7 w-7 text-neutral-300" />
              <p className="text-sm font-medium text-neutral-700">Your library is empty</p>
              <p className="mt-1 text-xs text-neutral-500">
                Save an image in the workspace first, then attach it here.
              </p>
            </div>
          )}

          {!loading && images.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {filtered.map((image) => {
                const isSelected = selected.includes(image.id);
                return (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => toggle(image.id)}
                    className={cx(
                      'group relative overflow-hidden rounded-xl border text-left transition-all',
                      isSelected
                        ? 'border-primary-500 ring-2 ring-primary-200'
                        : 'border-neutral-200 hover:border-primary-300',
                    )}
                  >
                    <span className="block aspect-square bg-neutral-100">
                      {(image.thumbnailUrl || image.processedImageUrl) && (
                        <img
                          src={image.thumbnailUrl || image.processedImageUrl}
                          alt={image.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      )}
                    </span>
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-1.5 pt-4">
                      <span className="block truncate text-[11px] font-medium text-white">
                        {image.name}
                      </span>
                      <span className="block text-[10px] text-white/70">
                        {[
                          image.captureDate || image.date,
                          image.treeCount != null ? `${image.treeCount} trees` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <span
                      className={cx(
                        'absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full border text-white shadow-sm',
                        isSelected
                          ? 'border-primary-600 bg-primary-600'
                          : 'border-white/70 bg-black/20 opacity-0 group-hover:opacity-100',
                      )}
                    >
                      {isSelected && <CheckCircleIcon className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {!loading && images.length > 0 && filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-neutral-500">
              No library image matches “{query}”.
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-neutral-100 bg-neutral-50/60 px-5 py-3">
          <p className="text-[11px] text-neutral-500">
            Library images only · up to {max} per message
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-400"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                const selection = selected
                  .map((id) => images.find((image) => image.id === id))
                  .filter(Boolean);
                onConfirm(selection);
              }}
              disabled={!selected.length}
              className="rounded-full bg-primary-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-40"
            >
              Attach {selected.length} image{selected.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- history ------------------------------- */
function HistoryCard({ chats, activeId, onSelect, onDelete, onNew }) {
  const ordered = [...chats].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <HistoryIcon className="h-5 w-5 text-accent-600" />
          <h3 className="font-semibold text-neutral-800">History</h3>
          <button
            type="button"
            onClick={onNew}
            className="ml-auto inline-flex items-center gap-1 rounded-full border border-neutral-200 px-2 py-1 text-[10px] font-medium text-neutral-600 hover:border-primary-300 hover:text-primary-700"
          >
            <PlusIcon className="h-3 w-3" /> New
          </button>
        </div>
      </CardHeader>
      <CardContent className="max-h-[260px] space-y-1 overflow-y-auto p-2">
        {ordered.map((chat) => {
          const isActive = chat.id === activeId;
          const userMessages = chat.messages.filter((message) => message.role === 'user').length;
          return (
            <div
              key={chat.id}
              className={cx(
                'group flex items-center gap-1 rounded-lg px-2 py-1.5 transition-colors',
                isActive ? 'bg-primary-50/80' : 'hover:bg-neutral-50',
              )}
            >
              <button
                type="button"
                onClick={() => onSelect(chat.id)}
                className="min-w-0 flex-1 text-left"
              >
                <p
                  className={cx(
                    'truncate text-xs font-medium',
                    isActive ? 'text-primary-800' : 'text-neutral-700',
                  )}
                >
                  {chat.title || 'New chat'}
                </p>
                <p className="text-[10px] text-neutral-400">
                  {relativeTime(chat.updatedAt)} · {userMessages} question
                  {userMessages === 1 ? '' : 's'}
                </p>
              </button>
              <button
                type="button"
                onClick={() => onDelete(chat.id)}
                aria-label={`Delete ${chat.title}`}
                title="Delete this chat"
                className="rounded p-1 text-neutral-300 opacity-0 transition-opacity hover:bg-white hover:text-red-500 group-hover:opacity-100"
              >
                <Trash2Icon className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function StatusCard({ status, loading, error, onRefresh }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <BotIcon className="h-5 w-5 text-accent-600" />
          <h3 className="font-semibold text-neutral-800">Model</h3>
          <button
            type="button"
            onClick={onRefresh}
            className="ml-auto rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600"
            title="Refresh status"
          >
            <RefreshCwIcon className={cx('h-4 w-4', loading && 'animate-spin')} />
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {loading && !status && <p className="text-neutral-500">Checking model service…</p>}
        {error && <p className="text-xs text-red-600">{error}</p>}
        {status && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-500">Model</span>
              <span className="truncate font-mono text-xs font-medium text-neutral-800">
                {status.model}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-500">Status</span>
              <Badge variant={status.reachable ? 'success' : 'error'}>
                {status.reachable ? 'local · ready' : 'offline'}
              </Badge>
            </div>
            {status.configuredModel && status.configuredModel !== status.model && (
              <p className="rounded-lg bg-amber-50 px-2 py-1.5 text-[11px] text-amber-700">
                {status.configuredModel} is not installed; using {status.model}.
              </p>
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-500">Indexed photos</span>
              <span className="font-semibold text-neutral-800">{status.photoCount ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-500">Library images</span>
              <span className="font-semibold text-neutral-800">{status.libraryCount ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-500">Weather tool</span>
              <Badge variant={status.weather?.available ? 'success' : 'warning'}>
                {status.weather?.available ? 'ready' : 'no API key'}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-500">Tools</span>
              <span className="font-semibold text-neutral-800">{status.tools?.length ?? 0}</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {status.thinking && <Badge variant="info">reasoning</Badge>}
              {status.guardrails && <Badge variant="info">scope guard</Badge>}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------ rich text ------------------------------- */
function RichText({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, index) => {
        if (!line.trim()) return <div key={index} className="h-1" />;
        const heading = /^#{1,4}\s+/.test(line);
        const bullet = /^\s*[-*•]\s+/.test(line);
        const clean = heading
          ? line.replace(/^#{1,4}\s+/, '')
          : bullet
            ? line.replace(/^\s*[-*•]\s+/, '')
            : line;
        if (bullet) {
          return (
            <p key={index} className="flex gap-2 leading-relaxed">
              <span className="mt-[0.35em] h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" />
              <span>{formatBold(clean)}</span>
            </p>
          );
        }
        return (
          <p
            key={index}
            className={cx('leading-relaxed', heading && 'pt-1 font-semibold text-neutral-900')}
          >
            {formatBold(clean)}
          </p>
        );
      })}
    </div>
  );
}

function formatBold(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, index) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (/^`[^`]+`$/.test(part)) {
      return (
        <code
          key={index}
          className="rounded bg-neutral-100 px-1 py-0.5 font-mono text-[0.85em] text-neutral-700"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      return (
        <a
          key={index}
          href={link[2]}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-primary-700 underline decoration-primary-300 underline-offset-2 hover:text-primary-800"
        >
          {link[1]}
        </a>
      );
    }
    return part;
  });
}
