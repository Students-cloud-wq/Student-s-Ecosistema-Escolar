import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  Download,
  Eye,
  Plus,
  Filter,
  CheckCircle2,
  FileText,
  Trash2,
  Sparkles,
  TrendingUp,
  FolderOpen,
  Calendar,
  Layers,
  ArrowUpDown,
  BookMarked,
  HelpCircle,
  LayoutGrid,
  List,
  HardDrive,
  FileCode,
  FileSpreadsheet,
  FileArchive,
} from 'lucide-react';
import { LibraryCategory, LibraryResource } from '../../../types';
import { useSchool } from '../../../context/SchoolContext';
import { LibraryReaderModal } from './LibraryReaderModal';
import { UploadResourceModal } from './UploadResourceModal';

export const SchoolLibraryModule: React.FC = () => {
  const {
    libraryResources,
    subjects,
    role,
    deleteLibraryResource,
    downloadLibraryResource,
    getSubjectById,
  } = useSchool();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<LibraryCategory | 'all'>('all');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'downloads' | 'name'>('recent');

  // Modal states
  const [activeReadingResource, setActiveReadingResource] = useState<LibraryResource | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [showMobileStats, setShowMobileStats] = useState(false);

  // File view mode: 'grid' (cuadrados) vs 'list' (archivos apilados verticalmente como en el administrador de archivos)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    try {
      return (localStorage.getItem('school_library_view_mode') as 'grid' | 'list') || 'grid';
    } catch {
      return 'grid';
    }
  });

  const handleSetViewMode = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    try {
      localStorage.setItem('school_library_view_mode', mode);
    } catch {}
  };

  const getFileBadge = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    if (ext === 'pdf') {
      return {
        label: 'PDF',
        bg: 'bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/80',
        color: 'text-rose-600 [html[data-theme=dark]_&]:text-rose-300',
        border: 'border-rose-200 [html[data-theme=dark]_&]:border-rose-800',
      };
    }
    if (ext === 'doc' || ext === 'docx') {
      return {
        label: 'DOC',
        bg: 'bg-blue-50 [html[data-theme=dark]_&]:bg-blue-950/80',
        color: 'text-blue-600 [html[data-theme=dark]_&]:text-blue-300',
        border: 'border-blue-200 [html[data-theme=dark]_&]:border-blue-800',
      };
    }
    if (ext === 'xls' || ext === 'xlsx') {
      return {
        label: 'XLS',
        bg: 'bg-emerald-50 [html[data-theme=dark]_&]:bg-emerald-950/80',
        color: 'text-emerald-600 [html[data-theme=dark]_&]:text-emerald-300',
        border: 'border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800',
      };
    }
    if (ext === 'ppt' || ext === 'pptx') {
      return {
        label: 'PPT',
        bg: 'bg-orange-50 [html[data-theme=dark]_&]:bg-orange-950/80',
        color: 'text-orange-600 [html[data-theme=dark]_&]:text-orange-300',
        border: 'border-orange-200 [html[data-theme=dark]_&]:border-orange-800',
      };
    }
    if (ext === 'md' || ext === 'txt') {
      return {
        label: ext.toUpperCase(),
        bg: 'bg-purple-50 [html[data-theme=dark]_&]:bg-purple-950/80',
        color: 'text-purple-600 [html[data-theme=dark]_&]:text-purple-300',
        border: 'border-purple-200 [html[data-theme=dark]_&]:border-purple-800',
      };
    }
    return {
      label: ext ? ext.slice(0, 4).toUpperCase() : 'FILE',
      bg: 'bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800',
      color: 'text-slate-700 [html[data-theme=dark]_&]:text-slate-300',
      border: 'border-slate-200 [html[data-theme=dark]_&]:border-slate-700',
    };
  };

  const canUpload = role === 'admin' || role === 'teacher';

  // Metrics
  const stats = useMemo(() => {
    const total = libraryResources.length;
    const reading = libraryResources.filter((r) => r.category === 'reading').length;
    const feedback = libraryResources.filter((r) => r.category === 'feedback').length;
    const longTerm = libraryResources.filter((r) => r.category === 'long_term_project').length;
    const totalDownloads = libraryResources.reduce((acc, r) => acc + (r.downloads_count || 0), 0);
    return { total, reading, feedback, longTerm, totalDownloads };
  }, [libraryResources]);

  // Filtering & Sorting
  const filteredResources = useMemo(() => {
    return libraryResources
      .filter((r) => {
        // Category filter
        if (selectedCategory !== 'all' && r.category !== selectedCategory) {
          return false;
        }
        // Subject filter
        if (selectedSubjectId !== 'all' && r.subject_id !== selectedSubjectId) {
          return false;
        }
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = r.title.toLowerCase().includes(q);
          const matchDesc = r.description.toLowerCase().includes(q);
          const matchAuthor = r.author_name.toLowerCase().includes(q);
          const matchTag = r.tags?.some((t) => t.toLowerCase().includes(q));
          return matchTitle || matchDesc || matchAuthor || matchTag;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'downloads') {
          return (b.downloads_count || 0) - (a.downloads_count || 0);
        }
        if (sortBy === 'name') {
          return a.title.localeCompare(b.title);
        }
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [libraryResources, selectedCategory, selectedSubjectId, searchQuery, sortBy]);

  const getCategoryTheme = (cat: LibraryCategory) => {
    switch (cat) {
      case 'reading':
        return {
          label: 'Lectura Crítica',
          icon: BookOpen,
          badgeBg: 'bg-blue-50 text-blue-700 border-blue-200 [html[data-theme=dark]_&]:bg-blue-950/70 [html[data-theme=dark]_&]:text-blue-300 [html[data-theme=dark]_&]:border-blue-900',
          accentBorder: 'border-l-blue-500',
        };
      case 'feedback':
        return {
          label: 'Retroalimentación',
          icon: CheckCircle2,
          badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200 [html[data-theme=dark]_&]:bg-emerald-950/70 [html[data-theme=dark]_&]:text-emerald-300 [html[data-theme=dark]_&]:border-emerald-900',
          accentBorder: 'border-l-emerald-500',
        };
      case 'long_term_project':
        return {
          label: 'Trabajo a Largo Plazo',
          icon: Layers,
          badgeBg: 'bg-purple-50 text-purple-700 border-purple-200 [html[data-theme=dark]_&]:bg-purple-950/70 [html[data-theme=dark]_&]:text-purple-300 [html[data-theme=dark]_&]:border-purple-900',
          accentBorder: 'border-l-purple-500',
        };
      case 'study_guide':
      default:
        return {
          label: 'Guía de Estudio',
          icon: FileText,
          badgeBg: 'bg-amber-50 text-amber-700 border-amber-200 [html[data-theme=dark]_&]:bg-amber-950/70 [html[data-theme=dark]_&]:text-amber-300 [html[data-theme=dark]_&]:border-amber-900',
          accentBorder: 'border-l-amber-500',
        };
    }
  };

  return (
    <section className="space-y-4 sm:space-y-6 animate-fadeIn">
      {/* Desktop Hero Header Banner */}
      <div className="hidden sm:block relative overflow-hidden rounded-3xl bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl border border-indigo-950/50">
        {/* Background ambient accents */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-10 w-60 h-60 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Módulo Académico Institucional</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight font-['Outfit']">
              Biblioteca Escolar Digital
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
              Repositorio centralizado donde los profesores publican textos de lectura crítica, solucionarios de retroalimentación y manuales metodológicos para trabajos a largo plazo. Todos los archivos están listos para ser leídos directamente en la aplicación o descargados a tu dispositivo.
            </p>
          </div>

          {canUpload && (
            <div className="shrink-0">
              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 flex items-center justify-center gap-2.5 transition-all transform hover:-translate-y-0.5"
              >
                <Plus className="w-4 h-4" />
                <span>Subir Archivo a la Biblioteca</span>
              </button>
            </div>
          )}
        </div>

        {/* Quick Stat Counter Cards */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/10">
          <div className="p-3 rounded-2xl bg-white/5 backdrop-blur-xs border border-white/10">
            <span className="text-[11px] text-slate-400 font-medium">Recursos Totales</span>
            <div className="text-lg sm:text-xl font-black mt-0.5 font-['Outfit']">{stats.total}</div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 backdrop-blur-xs border border-white/10">
            <span className="text-[11px] text-blue-300 font-medium">📖 Libros & Lectura</span>
            <div className="text-lg sm:text-xl font-black mt-0.5 font-['Outfit'] text-blue-400">
              {stats.reading}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 backdrop-blur-xs border border-white/10">
            <span className="text-[11px] text-emerald-300 font-medium">🎯 Retroalimentación</span>
            <div className="text-lg sm:text-xl font-black mt-0.5 font-['Outfit'] text-emerald-400">
              {stats.feedback}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 backdrop-blur-xs border border-white/10">
            <span className="text-[11px] text-purple-300 font-medium">🏗️ Proyectos Anuales</span>
            <div className="text-lg sm:text-xl font-black mt-0.5 font-['Outfit'] text-purple-400">
              {stats.longTerm}
            </div>
          </div>
        </div>
      </div>

      {/* Compact Mobile Header (Files appear immediately without scrolling) */}
      <div className="block sm:hidden p-3 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit'] truncate">
                Biblioteca Escolar
              </h2>
              <span className="text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                {libraryResources.length} materiales disponibles
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setShowMobileStats((prev) => !prev)}
              className="p-2 rounded-xl bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 text-xs font-semibold"
              title="Alternar estadísticas"
            >
              <TrendingUp className="w-4 h-4" />
            </button>
            {canUpload && (
              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Subir</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Mobile Stats Drawer */}
        {showMobileStats && (
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800 animate-fadeIn">
            <div className="p-2 rounded-xl bg-blue-50/70 [html[data-theme=dark]_&]:bg-blue-950/40 border border-blue-100 [html[data-theme=dark]_&]:border-blue-900 text-xs">
              <span className="text-[10px] text-blue-700 [html[data-theme=dark]_&]:text-blue-300 font-medium">Lecturas</span>
              <div className="font-bold text-blue-900 [html[data-theme=dark]_&]:text-blue-200">{stats.reading} libros</div>
            </div>
            <div className="p-2 rounded-xl bg-emerald-50/70 [html[data-theme=dark]_&]:bg-emerald-950/40 border border-emerald-100 [html[data-theme=dark]_&]:border-emerald-900 text-xs">
              <span className="text-[10px] text-emerald-700 [html[data-theme=dark]_&]:text-emerald-300 font-medium">Solucionarios</span>
              <div className="font-bold text-emerald-900 [html[data-theme=dark]_&]:text-emerald-200">{stats.feedback} guías</div>
            </div>
            <div className="p-2 rounded-xl bg-purple-50/70 [html[data-theme=dark]_&]:bg-purple-950/40 border border-purple-100 [html[data-theme=dark]_&]:border-purple-900 text-xs">
              <span className="text-[10px] text-purple-700 [html[data-theme=dark]_&]:text-purple-300 font-medium">Proyectos</span>
              <div className="font-bold text-purple-900 [html[data-theme=dark]_&]:text-purple-200">{stats.longTerm} manuales</div>
            </div>
            <div className="p-2 rounded-xl bg-indigo-50/70 [html[data-theme=dark]_&]:bg-indigo-950/40 border border-indigo-100 [html[data-theme=dark]_&]:border-indigo-900 text-xs">
              <span className="text-[10px] text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 font-medium">Descargas</span>
              <div className="font-bold text-indigo-900 [html[data-theme=dark]_&]:text-indigo-200">{stats.totalDownloads} bajados</div>
            </div>
          </div>
        )}
      </div>

      {/* Control & Search Bar */}
      <div className="p-3 sm:p-4 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 shadow-xs space-y-2.5">
        {/* Category Pills (horizontal scroll on mobile) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 custom-scrollbar text-xs flex-nowrap">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              selectedCategory === 'all'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-200'
            }`}
          >
            Todos ({libraryResources.length})
          </button>
          <button
            onClick={() => setSelectedCategory('reading')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
              selectedCategory === 'reading'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-blue-50 [html[data-theme=dark]_&]:bg-blue-950/40 text-blue-700 [html[data-theme=dark]_&]:text-blue-300 hover:bg-blue-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Lecturas ({stats.reading})</span>
          </button>
          <button
            onClick={() => setSelectedCategory('feedback')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
              selectedCategory === 'feedback'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 [html[data-theme=dark]_&]:bg-emerald-950/40 text-emerald-700 [html[data-theme=dark]_&]:text-emerald-300 hover:bg-emerald-100'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Retroalimentación ({stats.feedback})</span>
          </button>
          <button
            onClick={() => setSelectedCategory('long_term_project')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
              selectedCategory === 'long_term_project'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-purple-50 [html[data-theme=dark]_&]:bg-purple-950/40 text-purple-700 [html[data-theme=dark]_&]:text-purple-300 hover:bg-purple-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Proyectos ({stats.longTerm})</span>
          </button>
        </div>

        {/* Filter Inputs (Search, Subject, Sorting) */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 pt-1">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por título, tema, autor o etiqueta (#Lectura, #APA)..."
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-800 [html[data-theme=dark]_&]:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-800 [html[data-theme=dark]_&]:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">Todas las materias</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-800 [html[data-theme=dark]_&]:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            >
              <option value="recent">Más recientes</option>
              <option value="downloads">Más descargados</option>
              <option value="name">Alfabético (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Vista de Archivos & Resumen de Recursos */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80">
          <div className="flex items-center gap-2 text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 font-medium">
            <span>
              Mostrando <strong className="text-slate-900 [html[data-theme=dark]_&]:text-white font-bold">{filteredResources.length}</strong> {filteredResources.length === 1 ? 'archivo disponible' : 'archivos disponibles'}
            </span>
          </div>

          {/* Vista de Archivos: Cuadrados vs. Disposición vertical de archivos apilados */}
          <div className="flex items-center gap-1.5 bg-slate-100 [html[data-theme=dark]_&]:bg-slate-900 p-1 rounded-xl border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800">
            <span className="text-[11px] font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 px-2 hidden sm:inline">
              Vista de archivos:
            </span>
            <button
              type="button"
              onClick={() => handleSetViewMode('grid')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'grid'
                  ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-indigo-600 [html[data-theme=dark]_&]:text-white shadow-xs'
                  : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
              }`}
              title="Vista en Cuadrícula (Cuadrados)"
              aria-label="Vista en Cuadrados"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cuadrados</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetViewMode('list')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'list'
                  ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-indigo-600 [html[data-theme=dark]_&]:text-white shadow-xs'
                  : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
              }`}
              title="Vista en Administrador de Archivos (Archivos apilados verticalmente)"
              aria-label="Vista en Archivos Apilados"
            >
              <List className="w-3.5 h-3.5" />
              <span>Archivos apilados</span>
            </button>
          </div>
        </div>
      </div>

      {/* Resources Display (Empty state, or Grid View, or Vertical Stacked File Manager View) */}
      {filteredResources.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border-2 border-dashed border-slate-200 [html[data-theme=dark]_&]:border-slate-800 space-y-3 shadow-xs">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950 text-indigo-500 flex items-center justify-center">
            <FolderOpen className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800 [html[data-theme=dark]_&]:text-white">
            No se encontraron recursos en este filtro
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Prueba ajustando los términos de búsqueda o cambiando la categoría seleccionada.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setSelectedSubjectId('all');
            }}
            className="px-4 py-2 rounded-xl bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 text-xs font-semibold hover:bg-slate-200 transition-colors"
          >
            Limpiar Filtros
          </button>
        </div>
      ) : viewMode === 'list' ? (
        /* Disposición vertical de archivos apilados estilo Administrador de Archivos con separación notoria */
        <div className="space-y-4">
          {filteredResources.map((resource) => {
            const subject = getSubjectById(resource.subject_id);
            const theme = getCategoryTheme(resource.category);
            const CategoryIcon = theme.icon;
            const fileBadge = getFileBadge(resource.file_name);

            return (
              <article
                key={resource.id}
                className="group rounded-2xl sm:rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border-2 border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-indigo-400 [html[data-theme=dark]_&]:hover:border-indigo-500 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Columna Archivo: Icono tipo extensión + Nombre de archivo + Badges + Título + Autor */}
                <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${fileBadge.bg} ${fileBadge.color} ${fileBadge.border} shadow-2xs font-mono font-black text-xs transition-transform group-hover:scale-105`}
                    title={`Tipo: ${fileBadge.label}`}
                  >
                    {fileBadge.label}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span
                        onClick={() => setActiveReadingResource(resource)}
                        className="text-xs sm:text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-mono truncate hover:text-indigo-600 [html[data-theme=dark]_&]:hover:text-indigo-400 cursor-pointer"
                        title={resource.file_name}
                      >
                        {resource.file_name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 px-1.5 py-0.5 rounded shrink-0">
                        {resource.file_size}
                      </span>
                      <span
                        className="px-2.5 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-bold text-white shadow-2xs truncate max-w-[140px]"
                        style={{ backgroundColor: subject?.color || '#6366f1' }}
                      >
                        {subject?.name || 'Materia'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-bold border ${theme.badgeBg}`}
                      >
                        <CategoryIcon className="w-3 h-3" />
                        <span className="truncate">{theme.label}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 truncate">
                      <p className="text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-300 font-medium truncate">
                        {resource.title}
                      </p>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        • {resource.author_name}
                      </span>
                      <span className="text-[11px] text-slate-400 shrink-0 hidden sm:inline">
                        • {resource.grade_level || '10° Grado'}
                      </span>
                    </div>

                    {/* Tags */}
                    {resource.tags && resource.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {resource.tags.slice(0, 4).map((tag, i) => (
                          <span
                            key={i}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-500 [html[data-theme=dark]_&]:text-slate-400"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Columna Acciones */}
                <div className="flex items-center justify-between lg:justify-end gap-2 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setActiveReadingResource(resource)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-all"
                      title="Abrir y leer directamente en la aplicación"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Abrir</span>
                    </button>

                    <button
                      onClick={() => downloadLibraryResource(resource)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-200 text-xs font-bold transition-all border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700"
                      title="Descargar archivo a tu dispositivo"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Bajar</span>
                    </button>

                    {canUpload && (
                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              `¿Estás seguro de eliminar "${resource.title}" de la Biblioteca Escolar?`
                            )
                          ) {
                            deleteLibraryResource(resource.id);
                          }
                        }}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 [html[data-theme=dark]_&]:hover:bg-rose-950/40 transition-colors"
                        title="Eliminar de biblioteca"
                        aria-label="Eliminar archivo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Cuadrados (Grid View) con separación notoria */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {filteredResources.map((resource) => {
            const subject = getSubjectById(resource.subject_id);
            const theme = getCategoryTheme(resource.category);
            const CategoryIcon = theme.icon;

            return (
              <article
                key={resource.id}
                className="group rounded-2xl sm:rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border-2 border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-all hover:border-indigo-400 [html[data-theme=dark]_&]:hover:border-indigo-500"
              >
                {/* Top badges: Category & Subject */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${theme.badgeBg}`}
                    >
                      <CategoryIcon className="w-3.5 h-3.5" />
                      <span>{theme.label}</span>
                    </span>

                    <span
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white shadow-2xs truncate max-w-[120px]"
                      style={{ backgroundColor: subject?.color || '#6366f1' }}
                    >
                      {subject?.name || 'Materia'}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit'] group-hover:text-indigo-600 [html[data-theme=dark]_&]:group-hover:text-indigo-400 transition-colors line-clamp-2">
                      {resource.title}
                    </h3>
                    <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-1.5 line-clamp-3 leading-relaxed">
                      {resource.description}
                    </p>
                  </div>

                  {/* Tags */}
                  {resource.tags && resource.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {resource.tags.slice(0, 3).map((tag, i) => (
                        <span
                          key={i}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-300"
                        >
                          #{tag}
                        </span>
                      ))}
                      {resource.tags.length > 3 && (
                        <span className="text-[10px] text-slate-400 self-center">
                          +{resource.tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Bottom Meta & Action Buttons */}
                <div className="mt-5 pt-4 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80 space-y-3">
                  {/* File meta row */}
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <div className="flex items-center gap-1.5 truncate max-w-[180px]">
                      <FileText className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                      <span className="truncate" title={resource.file_name}>
                        {resource.file_name}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 px-1.5 py-0.5 rounded">
                      {resource.file_size}
                    </span>
                  </div>

                  {/* Author & Date */}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                    <span className="font-medium text-slate-700 [html[data-theme=dark]_&]:text-slate-300 truncate max-w-[150px]">
                      {resource.author_name}
                    </span>
                    <span className="text-[10px]">
                      {new Date(resource.created_at).toLocaleDateString('es-CO', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>

                  {/* Dual Action Buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => setActiveReadingResource(resource)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-all"
                      title="Abrir y leer directamente en la aplicación"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Abrir en App</span>
                    </button>

                    <button
                      onClick={() => downloadLibraryResource(resource)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-200 text-xs font-bold transition-all border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700"
                      title="Descargar archivo a tu dispositivo"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Bajar</span>
                    </button>
                  </div>

                  {/* Teacher / Admin Delete Control */}
                  {canUpload && (
                    <div className="flex justify-end pt-1">
                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              `¿Estás seguro de eliminar "${resource.title}" de la Biblioteca Escolar?`
                            )
                          ) {
                            deleteLibraryResource(resource.id);
                          }
                        }}
                        className="text-[11px] text-rose-500 hover:text-rose-600 hover:underline flex items-center gap-1 p-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Eliminar archivo</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Reader Modal */}
      <LibraryReaderModal
        resource={activeReadingResource}
        isOpen={!!activeReadingResource}
        onClose={() => setActiveReadingResource(null)}
      />

      {/* Upload Modal */}
      <UploadResourceModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
      />
    </section>
  );
};
