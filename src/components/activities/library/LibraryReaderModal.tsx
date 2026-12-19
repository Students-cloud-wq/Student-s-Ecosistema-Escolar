import React, { useState } from 'react';
import {
  X,
  Download,
  BookOpen,
  ZoomIn,
  ZoomOut,
  Sun,
  Moon,
  Coffee,
  Search,
  CheckCircle2,
  Share2,
  FileText,
  Printer,
  Sparkles,
  SlidersHorizontal,
  ExternalLink,
  Info,
  Maximize2,
} from 'lucide-react';
import { LibraryResource } from '../../../types';
import { useSchool } from '../../../context/SchoolContext';
import { ModalPortal } from '../../common/ModalPortal';

interface LibraryReaderModalProps {
  resource: LibraryResource | null;
  isOpen: boolean;
  onClose: () => void;
}

export const LibraryReaderModal: React.FC<LibraryReaderModalProps> = ({
  resource,
  isOpen,
  onClose,
}) => {
  const { getSubjectById, downloadLibraryResource, showToast } = useSchool();
  const [fontSize, setFontSize] = useState<number>(16);
  const [readingTheme, setReadingTheme] = useState<'day' | 'sepia' | 'night'>('day');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showSidebar, setShowSidebar] = useState<boolean>(false);
  const [showMobileTools, setShowMobileTools] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'reader' | 'document'>('reader');

  if (!isOpen || !resource) return null;

  const subject = getSubjectById(resource.subject_id);

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case 'reading':
        return {
          label: 'Lectura Crítica',
          badgeClass:
            'bg-blue-50 text-blue-700 border-blue-200 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-300',
        };
      case 'feedback':
        return {
          label: 'Retroalimentación',
          badgeClass:
            'bg-emerald-50 text-emerald-700 border-emerald-200 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-300',
        };
      case 'long_term_project':
        return {
          label: 'Trabajo a Largo Plazo',
          badgeClass:
            'bg-purple-50 text-purple-700 border-purple-200 [html[data-theme=dark]_&]:bg-purple-950/80 [html[data-theme=dark]_&]:text-purple-300',
        };
      default:
        return {
          label: 'Guía de Estudio',
          badgeClass:
            'bg-amber-50 text-amber-700 border-amber-200 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-300',
        };
    }
  };

  const catInfo = getCategoryBadge(resource.category);

  // Theme styling for the reading canvas
  const getThemeClasses = () => {
    switch (readingTheme) {
      case 'sepia':
        return 'bg-[#fbf0d9] text-[#433422] border-[#e8d7be] selection:bg-[#dfc8a5]';
      case 'night':
        return 'bg-[#0b1120] text-[#e2e8f0] border-[#1e293b] selection:bg-[#3b82f6]';
      default:
        return 'bg-white text-slate-800 border-slate-200 [html[data-theme=dark]_&]:bg-slate-900 [html[data-theme=dark]_&]:text-slate-100 selection:bg-indigo-200';
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyCitation = () => {
    const citation = `"${resource.title}". Autor: ${resource.author_name}. Asignatura: ${subject?.name || 'General'}. Biblioteca Escolar Digital (2026).`;
    navigator.clipboard?.writeText(citation);
    showToast('Cita bibliográfica copiada al portapapeles.', 'success');
  };

  const isImageFile =
    resource.file_type?.startsWith('image/') ||
    resource.file_name?.match(/\.(png|jpe?g|svg|webp|gif)$/i);
  const isPdfFile =
    resource.file_type === 'application/pdf' || resource.file_name?.endsWith('.pdf');

  // Simple clean markdown-like parser for the text content
  const renderFormattedContent = (content: string) => {
    const lines = content.split('\n');

    return lines.map((line, idx) => {
      // Search term highlight
      const displayLine = line;

      // Heading 1
      if (line.startsWith('# ')) {
        return (
          <h1
            key={idx}
            className="text-xl sm:text-3xl font-extrabold tracking-tight mt-4 sm:mt-6 mb-3 sm:mb-4 font-['Outfit'] border-b pb-2 opacity-95"
            style={{
              borderColor:
                readingTheme === 'night'
                  ? '#1e293b'
                  : readingTheme === 'sepia'
                  ? '#e2cca8'
                  : '#e2e8f0',
            }}
          >
            {line.replace('# ', '')}
          </h1>
        );
      }
      // Heading 2
      if (line.startsWith('## ')) {
        return (
          <h2
            key={idx}
            className="text-lg sm:text-2xl font-bold tracking-tight mt-3 sm:mt-5 mb-2 sm:mb-3 font-['Outfit'] opacity-90"
          >
            {line.replace('## ', '')}
          </h2>
        );
      }
      // Heading 3
      if (line.startsWith('### ')) {
        return (
          <h3 key={idx} className="text-base sm:text-xl font-bold mt-3 sm:mt-4 mb-1.5 opacity-90">
            {line.replace('### ', '')}
          </h3>
        );
      }
      // Blockquote
      if (line.startsWith('> ')) {
        return (
          <blockquote
            key={idx}
            className="p-3 sm:p-4 my-3 sm:my-4 rounded-xl border-l-4 font-serif italic text-xs sm:text-base leading-relaxed"
            style={{
              borderColor: readingTheme === 'sepia' ? '#b08953' : '#6366f1',
              backgroundColor:
                readingTheme === 'night'
                  ? '#131d31'
                  : readingTheme === 'sepia'
                  ? '#f3e4c4'
                  : '#f8fafc',
            }}
          >
            {line.replace('> ', '')}
          </blockquote>
        );
      }
      // Horizontal rule
      if (line.trim() === '---') {
        return (
          <hr
            key={idx}
            className="my-4 sm:my-6"
            style={{
              borderColor:
                readingTheme === 'night'
                  ? '#1e293b'
                  : readingTheme === 'sepia'
                  ? '#e2cca8'
                  : '#e2e8f0',
            }}
          />
        );
      }
      // Bullet list item
      if (line.startsWith('* ') || line.startsWith('- ')) {
        const text = line.replace(/^[\*\-]\s+/, '');
        return (
          <li key={idx} className="ml-4 sm:ml-5 list-disc my-1 leading-relaxed text-xs sm:text-base">
            {text}
          </li>
        );
      }
      // Empty line
      if (!line.trim()) {
        return <div key={idx} className="h-2 sm:h-3" />;
      }
      // Normal paragraph
      return (
        <p key={idx} className="leading-relaxed my-1.5 sm:my-2 text-xs sm:text-base opacity-95">
          {displayLine}
        </p>
      );
    });
  };

  return (
    <ModalPortal
      isOpen={isOpen && !!resource}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
      cardClassName="sm:rounded-3xl rounded-none h-full sm:h-[94vh] sm:max-h-[94vh] my-auto"
      overlayClassName="p-0 sm:p-3 sm:p-4"
      ariaLabel={`Lector de Biblioteca: ${resource.title}`}
    >
      {/* Streamlined Single-Line Header (Zero mobile vertical waste) */}
      <header className="px-3 sm:px-4 py-2 sm:py-3 border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50 [html[data-theme=dark]_&]:bg-[#0b1322] flex items-center justify-between gap-2 shrink-0 print:hidden h-14">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-500 hover:text-slate-800 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors shrink-0"
              aria-label="Cerrar lector"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className={`px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold border shrink-0 ${catInfo.badgeClass}`}>
                  {catInfo.label}
                </span>
                <span
                  className="hidden md:inline-block px-2 py-0.5 rounded-md text-[10px] font-bold text-white shadow-2xs shrink-0"
                  style={{ backgroundColor: subject?.color || '#4f46e5' }}
                >
                  {subject?.name || 'Materia'}
                </span>
              </div>
              <h2 className="text-xs sm:text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate max-w-[170px] sm:max-w-xs md:max-w-md">
                {resource.title}
              </h2>
            </div>
          </div>

          {/* Mode Switcher + Quick Actions */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* View Mode Switcher: Lectura Adaptada vs Archivo Original */}
            {resource.file_url && (
              <div className="flex items-center bg-slate-200/80 [html[data-theme=dark]_&]:bg-slate-800 p-0.5 rounded-xl text-[11px] font-bold">
                <button
                  onClick={() => setViewMode('reader')}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    viewMode === 'reader'
                      ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-indigo-700 [html[data-theme=dark]_&]:text-white shadow-xs'
                      : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-300'
                  }`}
                >
                  <span className="hidden sm:inline">Modo</span> Lectura
                </button>
                <button
                  onClick={() => setViewMode('document')}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    viewMode === 'document'
                      ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-indigo-700 [html[data-theme=dark]_&]:text-white shadow-xs'
                      : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-300'
                  }`}
                >
                  <span className="hidden sm:inline">Visor</span> {isPdfFile ? 'PDF' : 'Archivo'}
                </button>
              </div>
            )}

            {/* Mobile Settings Toggle */}
            <button
              onClick={() => setShowMobileTools((prev) => !prev)}
              className={`sm:hidden p-2 rounded-xl transition-colors ${
                showMobileTools
                  ? 'bg-indigo-100 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950 [html[data-theme=dark]_&]:text-indigo-300'
                  : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800'
              }`}
              title="Ajustes de Lectura"
              aria-label="Ajustes de Lectura"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {/* Desktop Font Size Adjusters */}
            <div className="hidden sm:flex items-center bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 rounded-xl p-0.5">
              <button
                onClick={() => setFontSize((s) => Math.max(12, s - 2))}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-700 transition-colors"
                title="Reducir fuente"
                aria-label="Reducir fuente"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 text-[11px] font-mono text-slate-500 [html[data-theme=dark]_&]:text-slate-400 select-none">
                {fontSize}px
              </span>
              <button
                onClick={() => setFontSize((s) => Math.min(24, s + 2))}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-700 transition-colors"
                title="Aumentar fuente"
                aria-label="Aumentar fuente"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Desktop Themes (Day / Sepia / Night) */}
            <div className="hidden sm:flex items-center bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 rounded-xl p-0.5">
              <button
                onClick={() => setReadingTheme('day')}
                className={`p-1.5 rounded-lg transition-colors ${
                  readingTheme === 'day'
                    ? 'bg-slate-100 [html[data-theme=dark]_&]:bg-slate-700 text-amber-500'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
                title="Modo Claro"
                aria-label="Modo Claro"
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setReadingTheme('sepia')}
                className={`p-1.5 rounded-lg transition-colors ${
                  readingTheme === 'sepia'
                    ? 'bg-amber-100 text-amber-800'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
                title="Modo Sepia"
                aria-label="Modo Sepia"
              >
                <Coffee className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setReadingTheme('night')}
                className={`p-1.5 rounded-lg transition-colors ${
                  readingTheme === 'night'
                    ? 'bg-slate-900 text-indigo-400'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
                title="Modo Nocturno"
                aria-label="Modo Nocturno"
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Download Button */}
            <button
              onClick={() => downloadLibraryResource(resource)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-all shadow-xs"
              title="Descargar archivo completo a tu dispositivo"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Descargar</span>
            </button>

            {/* Sidebar toggle */}
            <button
              onClick={() => setShowSidebar((s) => !s)}
              className={`p-1.5 rounded-xl transition-colors ${
                showSidebar
                  ? 'bg-slate-200 text-indigo-600 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-indigo-400'
                  : 'text-slate-400 hover:text-slate-700 [html[data-theme=dark]_&]:hover:text-slate-200'
              }`}
              title="Ficha técnica y orientación"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile Tools Drawer (Slide-down bar when toggled) */}
        {showMobileTools && (
          <div className="sm:hidden px-3 py-2 bg-slate-100 [html[data-theme=dark]_&]:bg-slate-900 border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between gap-3 text-xs animate-fadeIn shrink-0">
            {/* Font sizing */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500 font-medium">Tamaño:</span>
              <div className="flex items-center bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 rounded-lg p-0.5">
                <button
                  onClick={() => setFontSize((s) => Math.max(12, s - 2))}
                  className="p-1 rounded-sm text-slate-600 [html[data-theme=dark]_&]:text-slate-300"
                  aria-label="Reducir fuente"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-1.5 text-[11px] font-mono">{fontSize}px</span>
                <button
                  onClick={() => setFontSize((s) => Math.min(24, s + 2))}
                  className="p-1 rounded-sm text-slate-600 [html[data-theme=dark]_&]:text-slate-300"
                  aria-label="Aumentar fuente"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Themes */}
            <div className="flex items-center gap-1 bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 rounded-lg p-0.5">
              <button
                onClick={() => setReadingTheme('day')}
                className={`p-1 rounded-sm ${readingTheme === 'day' ? 'bg-amber-100 text-amber-800' : 'text-slate-400'}`}
                aria-label="Modo Claro"
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setReadingTheme('sepia')}
                className={`p-1 rounded-sm ${readingTheme === 'sepia' ? 'bg-amber-200 text-amber-900' : 'text-slate-400'}`}
                aria-label="Modo Sepia"
              >
                <Coffee className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setReadingTheme('night')}
                className={`p-1 rounded-sm ${readingTheme === 'night' ? 'bg-indigo-950 text-indigo-300' : 'text-slate-400'}`}
                aria-label="Modo Noche"
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Reader Body: Direct Document Viewer OR Adapted Text Canvas */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          {viewMode === 'document' && resource.file_url ? (
            /* Direct In-App File / PDF Viewer */
            <div className="flex-1 flex flex-col bg-slate-900 overflow-hidden relative">
              {isPdfFile ? (
                <iframe
                  src={resource.file_url}
                  className="w-full flex-1 border-0 bg-slate-900"
                  title={resource.title}
                />
              ) : isImageFile ? (
                <div className="flex-1 flex items-center justify-center p-4 overflow-auto">
                  <img
                    src={resource.file_url}
                    alt={resource.title}
                    className="max-w-full max-h-full object-contain rounded-xl shadow-lg"
                  />
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-white space-y-4">
                  <FileText className="w-16 h-16 text-indigo-400 opacity-80" />
                  <div>
                    <h3 className="text-lg font-bold">{resource.file_name}</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {resource.file_size} • {resource.file_type}
                    </p>
                  </div>
                  <button
                    onClick={() => downloadLibraryResource(resource)}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-lg"
                  >
                    <Download className="w-4 h-4" />
                    <span>Descargar archivo original</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Adapted Text Reader Canvas */
            <main
              className={`flex-1 overflow-y-auto p-4 sm:p-8 md:p-10 transition-colors ${getThemeClasses()} custom-scrollbar`}
              style={{ fontSize: `${fontSize}px` }}
            >
              <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6">
                {/* Document Header Metadata Card */}
                <div
                  className="p-4 sm:p-6 rounded-2xl border transition-all"
                  style={{
                    backgroundColor:
                      readingTheme === 'night'
                        ? '#111a2e'
                        : readingTheme === 'sepia'
                        ? '#f4e5c8'
                        : '#f8fafc',
                    borderColor:
                      readingTheme === 'night'
                        ? '#1e293b'
                        : readingTheme === 'sepia'
                        ? '#e2cca8'
                        : '#e2e8f0',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2 sm:mb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{resource.author_name}</span>
                      <span className="opacity-50">•</span>
                      <span className="opacity-75">{resource.created_at}</span>
                    </div>
                    <span className="font-mono text-[11px] opacity-75">
                      {resource.file_name} ({resource.file_size})
                    </span>
                  </div>

                  <h1 className="text-lg sm:text-2xl font-black font-['Outfit'] tracking-tight mb-2">
                    {resource.title}
                  </h1>

                  <p className="text-xs sm:text-sm leading-relaxed opacity-90 italic">
                    {resource.description}
                  </p>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-black/5 dark:border-white/5">
                    {resource.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md text-[10px] sm:text-xs font-medium bg-black/5 dark:bg-white/5"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Primary Content Stream */}
                <div className="reading-content leading-relaxed font-sans space-y-2">
                  {resource.content ? (
                    renderFormattedContent(resource.content)
                  ) : (
                    <div className="p-8 text-center space-y-3 opacity-80">
                      <FileText className="w-12 h-12 mx-auto text-indigo-500 opacity-60" />
                      <p className="text-sm">
                        Este archivo digital está listo para lectura directa o descarga en tu dispositivo.
                      </p>
                      <button
                        onClick={() => downloadLibraryResource(resource)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs"
                      >
                        <Download className="w-4 h-4" />
                        <span>Bajar {resource.file_name}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Footer Notice */}
                <div
                  className="mt-8 p-4 rounded-2xl border text-xs space-y-1.5 opacity-80"
                  style={{
                    backgroundColor:
                      readingTheme === 'night'
                        ? '#111a2e'
                        : readingTheme === 'sepia'
                        ? '#f4e5c8'
                        : '#f8fafc',
                    borderColor:
                      readingTheme === 'night'
                        ? '#1e293b'
                        : readingTheme === 'sepia'
                        ? '#e2cca8'
                        : '#e2e8f0',
                  }}
                >
                  <div className="flex items-center gap-2 font-bold text-indigo-500">
                    <Sparkles className="w-4 h-4" />
                    <span>Student's Ecosistema — Biblioteca Escolar Activa</span>
                  </div>
                  <p>
                    Recurso pedagógico verificado. Recuerda que puedes complementar esta lectura con tus profesores o formular dudas en el foro escolar.
                  </p>
                </div>
              </div>
            </main>
          )}

          {/* Collapsible Info / Metadata Sidebar */}
          {showSidebar && (
            <aside className="w-full md:w-72 border-t md:border-t-0 md:border-l border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50 [html[data-theme=dark]_&]:bg-[#0c1424] p-4 overflow-y-auto shrink-0 flex flex-col justify-between print:hidden">
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Ficha Técnica
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between p-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800/80 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80">
                      <span className="text-slate-500">Materia</span>
                      <span className="font-semibold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 truncate max-w-[120px]">
                        {subject?.name || 'General'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800/80 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80">
                      <span className="text-slate-500">Docente</span>
                      <span className="font-semibold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                        {resource.author_name}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800/80 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80">
                      <span className="text-slate-500">Nivel</span>
                      <span className="font-semibold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                        {resource.grade_level || '10° Grado'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800/80 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80">
                      <span className="text-slate-500">Descargas</span>
                      <span className="font-semibold text-emerald-600">
                        {resource.downloads_count || 0} veces
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Orientaciones de Estudio
                  </h3>
                  <div className="p-3 rounded-xl bg-indigo-50/70 [html[data-theme=dark]_&]:bg-indigo-950/40 border border-indigo-100 [html[data-theme=dark]_&]:border-indigo-900/60 text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-300 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Aprovechamiento Escolar</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      {resource.category === 'feedback'
                        ? 'Compara tus talleres anteriores con las explicaciones paso a paso de este solucionario para corregir tus procedimientos.'
                        : resource.category === 'long_term_project'
                        ? 'Descarga esta pauta y agenda las fechas clave en tu calendario escolar.'
                        : 'Realiza una lectura atenta destacando ideas clave y tesis de los autores.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2">
                  <button
                    onClick={handleCopyCitation}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-100 text-xs font-semibold transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Copiar Cita APA</span>
                  </button>
                  <button
                    onClick={handlePrint}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-100 text-xs font-semibold transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir / Guardar PDF</span>
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
                <button
                  onClick={() => downloadLibraryResource(resource)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Bajar Archivo ({resource.file_size})</span>
                </button>
              </div>
            </aside>
          )}
        </div>
    </ModalPortal>
  );
};
