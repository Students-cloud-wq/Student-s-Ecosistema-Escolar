import React, { useState } from 'react';
import {
  Pin,
  MoreVertical,
  Trash2,
  Share2,
  MessageCircle,
  ThumbsUp,
  Heart,
  Sparkles,
  Download,
  FileText,
  FileSpreadsheet,
  Presentation,
  Archive,
  File,
  Shield,
  GraduationCap,
  Send,
  Calendar,
  Check,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { InstitutionalNews } from '../../types';
import { ImageViewerModal } from './ImageViewerModal';

interface NewsPostCardProps {
  post: InstitutionalNews;
}

const REACTION_EMOJIS: { id: string; label: string; emoji: string; color: string }[] = [
  { id: 'like', label: 'Me gusta', emoji: '👍', color: 'text-blue-500' },
  { id: 'love', label: 'Me encanta', emoji: '❤️', color: 'text-rose-500' },
  { id: 'celebrate', label: 'Celebrar', emoji: '🎉', color: 'text-amber-500' },
  { id: 'clap', label: 'Aplausos', emoji: '👏', color: 'text-emerald-500' },
];

const CATEGORY_LABELS: Record<string, { label: string; style: string }> = {
  institutional: {
    label: '🏛️ Actividad Institucional',
    style: 'bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300 border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800',
  },
  classes: {
    label: '📐 Clases y Horarios',
    style: 'bg-emerald-50 text-emerald-700 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-300 border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800',
  },
  circular: {
    label: '📋 Circular Oficial',
    style: 'bg-rose-50 text-rose-700 [html[data-theme=dark]_&]:bg-rose-950/80 [html[data-theme=dark]_&]:text-rose-300 border-rose-200 [html[data-theme=dark]_&]:border-rose-800',
  },
  events: {
    label: '🎭 Eventos y Cultura',
    style: 'bg-purple-50 text-purple-700 [html[data-theme=dark]_&]:bg-purple-950/80 [html[data-theme=dark]_&]:text-purple-300 border-purple-200 [html[data-theme=dark]_&]:border-purple-800',
  },
  sports: {
    label: '⚽ Deportes',
    style: 'bg-amber-50 text-amber-700 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-300 border-amber-200 [html[data-theme=dark]_&]:border-amber-800',
  },
};

const formatTimeAgo = (dateStr: string): string => {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) return 'Hace un momento';
  if (diffMinutes < 60) return `Hace ${diffMinutes} min`;
  if (diffHours < 24) return `Hace ${diffHours} h`;
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 7) return `Hace ${diffDays} días`;

  return new Date(dateStr).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const getAttachmentIcon = (name: string, type: string) => {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf' || type.includes('pdf')) {
    return <FileText className="w-5 h-5 text-rose-500 shrink-0" />;
  }
  if (['doc', 'docx'].includes(ext) || type.includes('word') || type.includes('officedocument')) {
    return <FileText className="w-5 h-5 text-blue-500 shrink-0" />;
  }
  if (['xls', 'xlsx', 'csv'].includes(ext) || type.includes('excel') || type.includes('spreadsheet')) {
    return <FileSpreadsheet className="w-5 h-5 text-emerald-500 shrink-0" />;
  }
  if (['ppt', 'pptx'].includes(ext) || type.includes('presentation') || type.includes('powerpoint')) {
    return <Presentation className="w-5 h-5 text-amber-500 shrink-0" />;
  }
  if (['zip', 'rar', '7z', 'tar'].includes(ext) || type.includes('zip') || type.includes('compressed')) {
    return <Archive className="w-5 h-5 text-purple-500 shrink-0" />;
  }
  return <File className="w-5 h-5 text-slate-500 shrink-0" />;
};

export const NewsPostCard: React.FC<NewsPostCardProps> = ({ post }) => {
  const {
    currentUser,
    role,
    currentStudent,
    deleteNews,
    togglePinNews,
    reactToNews,
    addNewsComment,
    deleteNewsComment,
    showToast,
  } = useSchool();

  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [imageViewerOpen, setImageViewerOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const userId = currentUser?.id || currentStudent.id;
  const userReactionKey = post.user_reactions?.[userId];
  const userReactionObj = REACTION_EMOJIS.find((r) => r.id === userReactionKey);

  // Permissions
  const canManage = role === 'admin' || role === 'teacher' || currentUser?.role === 'admin' || currentUser?.role === 'teacher';
  const canDelete = role === 'admin' || currentUser?.role === 'admin' || post.author_id === userId;

  // Total reactions calculation
  const totalReactions = (Object.values(post.reactions || {}) as number[]).reduce(
    (acc, val) => acc + (Number(val) || 0),
    0
  );

  const handleDownloadFile = (att: { name: string; url?: string }) => {
    if (att.url) {
      const link = document.createElement('a');
      link.href = att.url;
      link.download = att.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      // Simulate file download with dummy blob
      const dummyBlob = new Blob(
        [`Documento Oficial Institucional: ${att.name}\nPublicado en el portal de novedades escolares.\nFecha: ${new Date().toLocaleDateString()}`],
        { type: 'text/plain;charset=utf-8' }
      );
      const url = URL.createObjectURL(dummyBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = att.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
    showToast(`Descarga iniciada: ${att.name}`, 'info');
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    showToast('Enlace de la novedad copiado al portapapeles.', 'success');
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addNewsComment(post.id, commentText);
    setCommentText('');
    setShowComments(true);
  };

  const openImageViewer = (idx: number) => {
    setSelectedImageIndex(idx);
    setImageViewerOpen(true);
  };

  const categoryMeta = CATEGORY_LABELS[post.category] || CATEGORY_LABELS.institutional;

  return (
    <article
      id={`news-${post.id}`}
      className={`bg-white [html[data-theme=dark]_&]:bg-[#11192e] rounded-2xl border transition-all duration-200 overflow-hidden shadow-xs hover:shadow-md ${
        post.is_pinned
          ? 'border-amber-400/80 [html[data-theme=dark]_&]:border-amber-500/60 ring-1 ring-amber-400/30'
          : 'border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800'
      }`}
    >
      {/* Pinned banner if post is pinned */}
      {post.is_pinned && (
        <div className="bg-amber-50 [html[data-theme=dark]_&]:bg-amber-950/40 border-b border-amber-200/60 [html[data-theme=dark]_&]:border-amber-900/60 px-4 py-1.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 [html[data-theme=dark]_&]:text-amber-300">
            <Pin className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
            <span>COMUNICADO INSTITUCIONAL FIJADO EN EL MURO</span>
          </div>
          <span className="text-[10px] text-amber-700/80 [html[data-theme=dark]_&]:text-amber-400/80 font-medium">
            Prioridad Máxima
          </span>
        </div>
      )}

      {/* Card Header: Author info + Actions */}
      <div className="p-4 sm:p-5 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={
                post.author_avatar ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
              }
              alt={post.author_name}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover ring-2 ring-indigo-500/20 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate">
                  {post.author_name}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                    post.author_role === 'admin'
                      ? 'bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/80 text-rose-700 [html[data-theme=dark]_&]:text-rose-300 border border-rose-200 [html[data-theme=dark]_&]:border-rose-800'
                      : 'bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800'
                  }`}
                >
                  {post.author_role === 'admin' ? <Shield className="w-3 h-3" /> : <GraduationCap className="w-3 h-3" />}
                  {post.author_role === 'admin' ? 'Directivo' : 'Profesor'}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-0.5 flex-wrap">
                {post.author_title && (
                  <>
                    <span className="font-medium text-slate-600 [html[data-theme=dark]_&]:text-slate-300">
                      {post.author_title}
                    </span>
                    <span>•</span>
                  </>
                )}
                <span>{formatTimeAgo(post.created_at)}</span>
                <span>•</span>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${categoryMeta.style}`}>
                  {categoryMeta.label}
                </span>
              </div>
            </div>
          </div>

          {/* Options Dropdown Menu for authorized users */}
          {canManage && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowOptions((prev) => !prev)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 [html[data-theme=dark]_&]:hover:text-slate-200 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Opciones de publicación"
                aria-label="Opciones de publicación"
              >
                <MoreVertical className="w-5 h-5" />
              </button>

              {showOptions && (
                <div className="absolute right-0 top-8 z-20 w-48 bg-white [html[data-theme=dark]_&]:bg-slate-800 rounded-xl shadow-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 py-1.5 animate-fadeIn">
                  <button
                    type="button"
                    onClick={() => {
                      togglePinNews(post.id);
                      setShowOptions(false);
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 [html[data-theme=dark]_&]:text-slate-200 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-700/60 flex items-center gap-2 cursor-pointer"
                  >
                    <Pin className="w-3.5 h-3.5 text-amber-500" />
                    <span>{post.is_pinned ? 'Desfijar del muro' : 'Fijar en el muro'}</span>
                  </button>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        deleteNews(post.id);
                        setShowOptions(false);
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 [html[data-theme=dark]_&]:hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>Eliminar publicación</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Card Content */}
      <div className="px-4 sm:p-5 pt-0 space-y-3">
        {/* Optional Headline */}
        {post.title && (
          <h2 className="text-base sm:text-lg font-bold text-slate-900 [html[data-theme=dark]_&]:text-white leading-snug">
            {post.title}
          </h2>
        )}

        {/* Text Body */}
        {post.content && (
          <div className="text-slate-700 [html[data-theme=dark]_&]:text-slate-200 text-xs sm:text-sm leading-relaxed whitespace-pre-line">
            {post.content}
          </div>
        )}

        {/* Attached Images Grid (Facebook layout) */}
        {post.images && post.images.length > 0 && (
          <div className="pt-2">
            {post.images.length === 1 ? (
              <div
                onClick={() => openImageViewer(0)}
                className="rounded-2xl overflow-hidden cursor-pointer group relative bg-slate-900 aspect-video sm:aspect-21/9 max-h-96"
              >
                <img
                  src={post.images[0]}
                  alt="Novedad institucional"
                  className="w-full h-full object-cover group-hover:scale-101 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
              </div>
            ) : post.images.length === 2 ? (
              <div className="grid grid-cols-2 gap-2 rounded-2xl overflow-hidden">
                {post.images.map((img, idx) => (
                  <div
                    key={idx}
                    onClick={() => openImageViewer(idx)}
                    className="relative aspect-4/3 overflow-hidden cursor-pointer group bg-slate-900"
                  >
                    <img
                      src={img}
                      alt={`Foto ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                    />
                  </div>
                ))}
              </div>
            ) : post.images.length === 3 ? (
              <div className="grid grid-cols-2 gap-2 rounded-2xl overflow-hidden aspect-16/10">
                <div
                  onClick={() => openImageViewer(0)}
                  className="h-full overflow-hidden cursor-pointer group bg-slate-900"
                >
                  <img
                    src={post.images[0]}
                    alt="Foto 1"
                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                  />
                </div>
                <div className="grid grid-rows-2 gap-2 h-full">
                  {post.images.slice(1, 3).map((img, idx) => (
                    <div
                      key={idx}
                      onClick={() => openImageViewer(idx + 1)}
                      className="h-full overflow-hidden cursor-pointer group bg-slate-900"
                    >
                      <img
                        src={img}
                        alt={`Foto ${idx + 2}`}
                        className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* 4 or more images */
              <div className="grid grid-cols-2 gap-2 rounded-2xl overflow-hidden aspect-16/10">
                {post.images.slice(0, 4).map((img, idx) => (
                  <div
                    key={idx}
                    onClick={() => openImageViewer(idx)}
                    className="relative overflow-hidden cursor-pointer group bg-slate-900 aspect-video"
                  >
                    <img
                      src={img}
                      alt={`Foto ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                    />
                    {idx === 3 && post.images!.length > 4 && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-lg font-bold">
                        +{post.images!.length - 3} más
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Attached Files & Documents */}
        {post.attachments && post.attachments.length > 0 && (
          <div className="pt-2 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
              Archivos y Circulares Adjuntas:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {post.attachments.map((att, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-800/80 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700/80 hover:border-indigo-300 [html[data-theme=dark]_&]:hover:border-indigo-600 transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {getAttachmentIcon(att.name, att.type)}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate" title={att.name}>
                        {att.name}
                      </p>
                      <span className="text-[10px] text-slate-400 [html[data-theme=dark]_&]:text-slate-500">
                        {att.size}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownloadFile(att)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950 [html[data-theme=dark]_&]:hover:bg-indigo-900 [html[data-theme=dark]_&]:text-indigo-300 text-xs font-bold transition-colors shrink-0 cursor-pointer"
                    title="Descargar archivo"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Descargar</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Metrics & Reactions Summary Bar */}
      <div className="px-4 sm:px-5 py-2.5 mt-2 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/70 flex items-center justify-between text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
        <div className="flex items-center gap-1.5">
          {totalReactions > 0 ? (
            <>
              <div className="flex -space-x-1 items-center">
                {post.reactions?.like ? <span className="text-sm">👍</span> : null}
                {post.reactions?.love ? <span className="text-sm">❤️</span> : null}
                {post.reactions?.celebrate ? <span className="text-sm">🎉</span> : null}
                {post.reactions?.clap ? <span className="text-sm">👏</span> : null}
              </div>
              <span className="font-semibold text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
                {totalReactions} {totalReactions === 1 ? 'reacción' : 'reacciones'}
              </span>
            </>
          ) : (
            <span className="text-slate-400">Sé el primero en reaccionar</span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setShowComments((prev) => !prev)}
            className="hover:underline cursor-pointer font-medium"
          >
            {post.comments.length} {post.comments.length === 1 ? 'comentario' : 'comentarios'}
          </button>
        </div>
      </div>

      {/* Action Buttons Bar: Facebook-style (Me gusta, Comentar, Compartir) */}
      <div className="px-3 sm:px-4 py-1.5 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/70 grid grid-cols-3 gap-1 relative">
        {/* Floating Reaction Picker */}
        {showReactionPicker && (
          <div
            onMouseLeave={() => setShowReactionPicker(false)}
            className="absolute -top-12 left-4 z-30 bg-white [html[data-theme=dark]_&]:bg-slate-800 shadow-2xl rounded-full border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 px-3 py-1.5 flex items-center gap-2.5 animate-fadeIn"
          >
            {REACTION_EMOJIS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  reactToNews(post.id, r.id);
                  setShowReactionPicker(false);
                }}
                className="text-xl hover:scale-130 transition-transform cursor-pointer"
                title={r.label}
              >
                {r.emoji}
              </button>
            ))}
          </div>
        )}

        {/* Reaction button with long-press or hover trigger */}
        <button
          type="button"
          onMouseEnter={() => setShowReactionPicker(true)}
          onClick={() => {
            if (userReactionKey) {
              reactToNews(post.id, userReactionKey);
            } else {
              reactToNews(post.id, 'like');
            }
          }}
          className={`flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            userReactionObj
              ? 'text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 bg-indigo-50/70 [html[data-theme=dark]_&]:bg-indigo-950/40'
              : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800'
          }`}
        >
          {userReactionObj ? (
            <span className="text-base">{userReactionObj.emoji}</span>
          ) : (
            <ThumbsUp className="w-4 h-4" />
          )}
          <span>{userReactionObj ? userReactionObj.label : 'Me gusta'}</span>
        </button>

        {/* Comment toggle button */}
        <button
          type="button"
          onClick={() => setShowComments((prev) => !prev)}
          className="flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Comentar</span>
        </button>

        {/* Share button */}
        <button
          type="button"
          onClick={handleShare}
          className="flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span>Compartir</span>
        </button>
      </div>

      {/* Facebook-style Comments Section */}
      {showComments && (
        <div className="p-4 sm:p-5 bg-slate-50/60 [html[data-theme=dark]_&]:bg-slate-900/40 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/70 space-y-3.5">
          {/* Comment composer */}
          <form onSubmit={handleAddComment} className="flex items-start gap-2.5">
            <img
              src={
                currentUser?.avatar ||
                currentStudent?.avatar ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
              }
              alt="Tu avatar"
              className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-300 shrink-0 mt-0.5"
            />
            <div className="flex-1 flex items-center gap-2 bg-white [html[data-theme=dark]_&]:bg-slate-800 rounded-2xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 px-3 py-1.5 focus-within:ring-2 focus-within:ring-indigo-500">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Escribe un comentario o consulta para la comunidad..."
                className="flex-1 bg-transparent border-none text-xs sm:text-sm text-slate-900 [html[data-theme=dark]_&]:text-white focus:outline-hidden placeholder-slate-400"
              />
              <button
                type="submit"
                disabled={!commentText.trim()}
                className="p-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer shrink-0"
                title="Publicar comentario"
                aria-label="Publicar comentario"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>

          {/* Existing comments list */}
          {post.comments.length > 0 ? (
            <div className="space-y-3 pt-1">
              {post.comments.map((comm) => (
                <div key={comm.id} className="flex items-start gap-2.5 text-xs group">
                  <img
                    src={
                      comm.author_avatar ||
                      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
                    }
                    alt={comm.author_name}
                    className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-300 shrink-0 mt-0.5"
                  />
                  <div className="flex-1">
                    <div className="p-3 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 inline-block max-w-full">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                          {comm.author_name}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded-sm uppercase ${
                            comm.author_role === 'admin'
                              ? 'bg-rose-50 text-rose-700 [html[data-theme=dark]_&]:bg-rose-950 [html[data-theme=dark]_&]:text-rose-300'
                              : comm.author_role === 'teacher'
                              ? 'bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950 [html[data-theme=dark]_&]:text-indigo-300'
                              : 'bg-slate-100 text-slate-600 [html[data-theme=dark]_&]:bg-slate-700 [html[data-theme=dark]_&]:text-slate-300'
                          }`}
                        >
                          {comm.author_role === 'admin'
                            ? 'Directivo'
                            : comm.author_role === 'teacher'
                            ? 'Profesor'
                            : 'Estudiante'}
                        </span>
                      </div>
                      <p className="text-slate-700 [html[data-theme=dark]_&]:text-slate-200 whitespace-pre-wrap leading-relaxed">
                        {comm.text}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-1 px-1">
                      <span>{formatTimeAgo(comm.created_at)}</span>
                      {(role === 'admin' || comm.author_id === userId) && (
                        <button
                          type="button"
                          onClick={() => deleteNewsComment(post.id, comm.id)}
                          className="text-rose-500 hover:underline cursor-pointer"
                        >
                          Eliminar
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-xs text-slate-400 py-2">
              No hay comentarios aún. ¡Escribe la primera consulta o felicitación!
            </p>
          )}
        </div>
      )}

      {/* Fullscreen Photo Lightbox Modal */}
      {post.images && (
        <ImageViewerModal
          isOpen={imageViewerOpen}
          images={post.images}
          currentIndex={selectedImageIndex}
          onClose={() => setImageViewerOpen(false)}
          onNavigate={(newIdx) => setSelectedImageIndex(newIdx)}
        />
      )}
    </article>
  );
};
