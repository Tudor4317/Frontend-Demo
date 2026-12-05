import { useState } from 'react';
import Card, { CardHeader } from '../components/Card.jsx';
import { EditTreesModal, LibrarySearch, SaveImageForm, SavedImages } from './LibraryPage.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { LeafIcon, SearchIcon } from '../components/icons.jsx';

/**
 * Workspace — one card with the whole library workflow:
 *  - left: add a photo (upload → saved straight to the library) + the grid
 *  - right: the RAG assistant for the saved images
 */
export default function DashboardPage() {
  const { user } = useAuth();

  const [refreshKey, setRefreshKey] = useState(0);
  const [editingImage, setEditingImage] = useState(null);
  const [libraryCount, setLibraryCount] = useState(null);

  const bumpLibrary = () => setRefreshKey((key) => key + 1);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = (user?.name || '').split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      <header className="animate-fade-in-down">
        <h2 className="text-3xl font-medium tracking-tight text-neutral-900">
          {greeting}, <span className="text-primary-700">{firstName}</span>
        </h2>
      </header>

      <Card className="overflow-hidden">
        <CardHeader className="flex flex-wrap items-center gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary-100 bg-primary-50 text-primary-700">
              <LeafIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-medium text-neutral-900">Workspace</h3>
              <p className="truncate text-xs text-neutral-500">
                Upload a photo and browse the library
              </p>
            </div>
          </div>
        </CardHeader>

        <div className="grid xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          {/* upload + library */}
          <div className="min-w-0 border-b border-neutral-200/70 p-5 xl:border-b-0 xl:border-r">
            <div className="mb-4 flex items-center gap-3">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
                Add a photo
              </h4>
              <span className="h-px flex-1 bg-neutral-200/70" />
            </div>

            <SaveImageForm onSaved={bumpLibrary} />

            <div className="mt-6 border-t border-neutral-200/70 pt-5">
              <SavedImages
                bare
                refreshKey={refreshKey}
                onEdit={setEditingImage}
                onRefresh={bumpLibrary}
                onLoaded={setLibraryCount}
              />
            </div>
          </div>

          {/* RAG assistant */}
          <aside className="min-w-0 bg-neutral-50/50 p-5">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-primary-100 bg-white text-primary-700 shadow-sm">
                <SearchIcon className="h-4 w-4" />
              </span>
              <div>
                <h4 className="text-sm font-semibold text-neutral-800">Search the library</h4>
                <p className="text-[11px] text-neutral-500">Semantic search across saved images</p>
              </div>
            </div>
            <LibrarySearch bare imageCount={libraryCount} onEdit={setEditingImage} />
          </aside>
        </div>
      </Card>

      {editingImage && (
        <EditTreesModal
          image={editingImage}
          onClose={() => setEditingImage(null)}
          onSaved={() => {
            setEditingImage(null);
            bumpLibrary();
          }}
        />
      )}
    </div>
  );
}
