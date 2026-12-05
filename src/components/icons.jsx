/**
 * Icon set — Lucide (https://lucide.dev), a professionally drawn open-source
 * icon library. Keeping the same component names as before means every screen
 * keeps working while the artwork gets sharper, consistent and more legible.
 */
import {
  User as UserGlyph,
  LogOut as LogOutGlyph,
  Upload as UploadGlyph,
  Folder as FolderGlyph,
  Image as ImageGlyph,
  Check as CheckGlyph,
  TriangleAlert as WarningGlyph,
  RefreshCw as RefreshCwGlyph,
  CalendarDays as CalendarGlyph,
  ExternalLink as ExternalLinkGlyph,
  Sparkles as SparklesGlyph,
  CircleAlert as AlertCircleGlyph,
  House as HomeGlyph,
  Trash2 as Trash2Glyph,
  LayoutList as SessionGlyph,
  ArrowLeft as ArrowLeftGlyph,
  X as XGlyph,
  Search as SearchGlyph,
  Download as DownloadGlyph,
  Menu as MenuGlyph,
  LogIn as LogInGlyph,
  UserPlus as UserPlusGlyph,
  Leaf as LeafGlyph,
  GitCompareArrows as GitCompareGlyph,
  TreePine as TreeGlyph,
  MapPin as MapPinGlyph,
  Bot as BotGlyph,
  ChevronDown as ChevronDownGlyph,
  ArrowRight as ArrowRightGlyph,
  CircleCheck as CheckCircleGlyph,
  CircleX as XCircleGlyph,
  Lightbulb as LightbulbGlyph,
  Pencil as PencilGlyph,
  Undo2 as UndoGlyph,
  Redo2 as RedoGlyph,
  ChevronsUpDown as ChevronsUpDownGlyph,
  Minimize2 as MinimizeGlyph,
  Maximize2 as MaximizeGlyph,
  Plus as PlusGlyph,
  Paperclip as PaperclipGlyph,
  History as HistoryGlyph,
  ArrowUp as ArrowUpGlyph,
  CloudRain as CloudRainGlyph,
  Sun as SunGlyph,
  ChevronLeft as ChevronLeftGlyph,
  ChevronRight as ChevronRightGlyph,
} from 'lucide-react';

/**
 * Lucide icons render as clean 1.75 px strokes (between the old 1.5 and 2 px
 * mix) and inherit `currentColor`, so the existing Tailwind colour classes and
 * `h-*`/`w-*` sizing keep working unchanged.
 */
function icon(Glyph) {
  const Component = ({ strokeWidth = 1.75, ...props }) => (
    <Glyph strokeWidth={strokeWidth} aria-hidden="true" {...props} />
  );
  Component.displayName = Glyph.displayName || Glyph.name || 'Icon';
  return Component;
}

// ---------- Auth / general ----------
export const UserIcon = icon(UserGlyph);
export const LogOutIcon = icon(LogOutGlyph);
export const LogInIcon = icon(LogInGlyph);
export const UserPlusIcon = icon(UserPlusGlyph);

// ---------- Files / upload ----------
export const UploadIcon = icon(UploadGlyph);
export const FolderIcon = icon(FolderGlyph);
export const ImageIcon = icon(ImageGlyph);
export const PaperclipIcon = icon(PaperclipGlyph);
export const DownloadIcon = icon(DownloadGlyph);

// ---------- Status ----------
export const CheckIcon = icon(CheckGlyph);
export const CheckCircleIcon = icon(CheckCircleGlyph);
export const WarningIcon = icon(WarningGlyph);
export const AlertCircleIcon = icon(AlertCircleGlyph);
export const XCircleIcon = icon(XCircleGlyph);
export const RefreshCwIcon = icon(RefreshCwGlyph);
export const SearchIcon = icon(SearchGlyph);

// ---------- Navigation ----------
export const HomeIcon = icon(HomeGlyph);
export const MenuIcon = icon(MenuGlyph);
export const XIcon = icon(XGlyph);
export const ArrowLeftIcon = icon(ArrowLeftGlyph);
export const ArrowRightIcon = icon(ArrowRightGlyph);
export const ArrowUpIcon = icon(ArrowUpGlyph);
export const ChevronDownIcon = icon(ChevronDownGlyph);
export const ChevronLeftIcon = icon(ChevronLeftGlyph);
export const ChevronRightIcon = icon(ChevronRightGlyph);
export const ChevronsUpDownIcon = icon(ChevronsUpDownGlyph);

// ---------- Domain ----------
export const TreeIcon = icon(TreeGlyph);
export const LeafIcon = icon(LeafGlyph);
export const GitCompareIcon = icon(GitCompareGlyph);
export const MapPinIcon = icon(MapPinGlyph);
export const CalendarIcon = icon(CalendarGlyph);
export const SessionIcon = icon(SessionGlyph);
export const Trash2Icon = icon(Trash2Glyph);
export const HistoryIcon = icon(HistoryGlyph);
export const SparklesIcon = icon(SparklesGlyph);
export const LightbulbIcon = icon(LightbulbGlyph);
export const BotIcon = icon(BotGlyph);
export const CloudRainIcon = icon(CloudRainGlyph);
export const SunIcon = icon(SunGlyph);
export const ExternalLinkIcon = icon(ExternalLinkGlyph);

// ---------- Editing ----------
export const PencilIcon = icon(PencilGlyph);
export const UndoIcon = icon(UndoGlyph);
export const RedoIcon = icon(RedoGlyph);
export const PlusIcon = icon(PlusGlyph);
export const MinimizeIcon = icon(MinimizeGlyph);
export const MaximizeIcon = icon(MaximizeGlyph);

