import React, { useState, useMemo } from 'react';
import {
  Newspaper,
  Search,
  Pin,
  Sparkles,
  Filter,
  ShieldCheck,
  Calendar,
  Layers,
  GraduationCap,
  MessageSquareQuote,
  Megaphone,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { CreateNewsCard } from './CreateNewsCard';
import { NewsPostCard } from './NewsPostCard';
import { NewsCategory } from '../../types';

export const NewsView: React.FC = () => {
  const { newsList, role, currentUser } = useSchool();
  const [selectedCategory, setSelectedCategory] = useState<NewsCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const isStaff = role === 'admin' || role === 'teacher' || currentUser?.role === 'admin' || currentUser?.role === 'teacher';

  const categories: { id: NewsCategory; label: string; icon: string }[] = [
    { id: 'all', label: 'Todas las Novedades', icon: '✨' },
    { id: 'institutional', label: 'Actividades Institucionales', icon: '🏛️' },
    { id: 'classes', label: 'Clases y Horarios', icon: '📐' },
    { id: 'circular', label: 'Circulares Oficiales', icon: '📋' },
    { id: 'events', label: 'Eventos y Cultura', icon: '🎭' },
    { id: 'sports', label: 'Deportes', icon: '⚽' },
  ];

  // Filtering & Sorting (pinned posts first, then chronological descending)
  const filteredNews = useMemo(() => {
    return newsList
      .filter((post) => {
        if (selectedCategory !== 'all' && post.category !== selectedCategory) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = post.title?.toLowerCase().includes(q);
          const matchContent = post.content.toLowerCase().includes(q);
          const matchAuthor = post.author_name.toLowerCase().includes(q);
          const matchFiles = post.attachments?.some((a) => a.name.toLowerCase().includes(q));
          return matchTitle || matchContent || matchAuthor || matchFiles;
        }
        return true;
      })
      .sort((a, b) => {
        // Pinned posts first
        if (a.is_pinned && !b.is_pinned) return -1;
        if (!a.is_pinned && b.is_pinned) return 1;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [newsList, selectedCategory, searchQuery]);

  const pinnedCount = newsList.filter((n) => n.is_pinned).length;

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fadeIn pb-12">
      {/* Top Banner & Header */}
      <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-blue-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        {/* Subtle decorative background circles */}
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-64 h-64 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-bold backdrop-blur-xs border border-white/20">
              <Megaphone className="w-3.5 h-3.5 text-amber-300" />
              <span>Muro Oficial de la Institución</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-outfit">
              Novedades Institucionales
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100/90 max-w-xl leading-relaxed">
              Mantente al día con actividades escolares, circulares directivas, avisos de clases, eventos deportivos y culturales con adjuntos oficiales.
            </p>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
            <div className="px-4 py-2 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-center">
              <span className="block text-xl sm:text-2xl font-black">{newsList.length}</span>
              <span className="text-[10px] sm:text-xs text-indigo-200 font-medium uppercase tracking-wider">
                Publicaciones
              </span>
            </div>
            {pinnedCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 bg-amber-400/20 px-2.5 py-1 rounded-full border border-amber-300/30">
                <Pin className="w-3 h-3 fill-amber-300" /> {pinnedCount} comunicados fijados
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Notice banner for students */}
      {!isStaff && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-indigo-50/80 [html[data-theme=dark]_&]:bg-indigo-950/40 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800/80 text-xs text-indigo-900 [html[data-theme=dark]_&]:text-indigo-200">
          <ShieldCheck className="w-5 h-5 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 shrink-0" />
          <div className="flex-1">
            <span className="font-bold">Muro verificado de la institución: </span>
            <span>
              Solo los directivos y profesores tienen autorización para publicar novedades oficiales. Como estudiante, puedes interactuar dando me gusta, descargando documentos y comentando dudas.
            </span>
          </div>
        </div>
      )}

      {/* Facebook-style Publication Creator (Admins & Teachers only) */}
      {isStaff && <CreateNewsCard />}

      {/* Filters, Search & Categories Bar */}
      <div className="space-y-3">
        {/* Search input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por palabra clave, título, docente o circular adjunta..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#11192e] border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 text-slate-900 [html[data-theme=dark]_&]:text-white placeholder-slate-400 text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500 shadow-2xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-600 [html[data-theme=dark]_&]:hover:text-slate-200 cursor-pointer"
            >
              Limpiar
            </button>
          )}
        </div>

        {/* Category Filter Pills (Horizontal scrollable) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                selectedCategory === cat.id
                  ? 'bg-indigo-600 text-white shadow-sm scale-102'
                  : 'bg-white [html[data-theme=dark]_&]:bg-[#11192e] text-slate-700 [html[data-theme=dark]_&]:text-slate-300 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 hover:bg-slate-50 [html[data-theme=dark]_&]:hover:bg-slate-800'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
              {cat.id !== 'all' && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    selectedCategory === cat.id
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-500'
                  }`}
                >
                  {newsList.filter((n) => n.category === cat.id).length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Feed List of News Posts */}
      {filteredNews.length > 0 ? (
        <div className="space-y-5">
          {filteredNews.map((post) => (
            <NewsPostCard key={post.id} post={post} />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="p-8 sm:p-12 text-center rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#11192e] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 space-y-3 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/60 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 mx-auto flex items-center justify-center">
            <Newspaper className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
            No se encontraron novedades institucionales
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 [html[data-theme=dark]_&]:text-slate-400 max-w-md mx-auto">
            {searchQuery
              ? `No hay publicaciones que coincidan con "${searchQuery}". Prueba ajustando los términos de búsqueda o seleccionando otra categoría.`
              : 'Aún no hay publicaciones en esta categoría. Directivos y profesores las publicarán pronto.'}
          </p>
          {(searchQuery || selectedCategory !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Restablecer filtros
            </button>
          )}
        </div>
      )}
    </div>
  );
};
