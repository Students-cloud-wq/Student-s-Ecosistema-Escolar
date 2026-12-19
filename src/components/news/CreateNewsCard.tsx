import React, { useState, useRef } from 'react';
import {
  Image as ImageIcon,
  Paperclip,
  Pin,
  Send,
  X,
  Sparkles,
  UploadCloud,
  FileText,
  FileSpreadsheet,
  Presentation,
  Archive,
  File,
  Shield,
  GraduationCap,
  Globe,
  Smile,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { NewsAttachment } from '../../types';

interface CreateNewsCardProps {
  onPublished?: () => void;
}

const PRESET_IMAGES = [
  {
    name: 'Feria de Ciencias & Robótica',
    url: 'https://images.unsplash.com/photo-1581093458791-9f3c3900df4b?w=800&auto=format&fit=crop&q=80',
  },
  {
    name: 'Laboratorio de Química',
    url: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=800&auto=format&fit=crop&q=80',
  },
  {
    name: 'Acto Cultural & Auditorio',
    url: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&auto=format&fit=crop&q=80',
  },
  {
    name: 'Torneo Deportivo Escolar',
    url: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80',
  },
  {
    name: 'Aula de Matemáticas y Tecnología',
    url: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&auto=format&fit=crop&q=80',
  },
];

const PRESET_ATTACHMENTS = [
  {
    name: 'Circular_Oficial_Directiva_Escolar.pdf',
    size: '1.2 MB',
    type: 'application/pdf',
  },
  {
    name: 'Guia_Horarios_y_Clases_Apoyo.pdf',
    size: '840 KB',
    type: 'application/pdf',
  },
  {
    name: 'Formato_Inscripcion_Actividades.docx',
    size: '620 KB',
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  },
];

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const getAttachmentIcon = (name: string, type: string) => {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf' || type.includes('pdf')) {
    return <FileText className="w-4 h-4 text-rose-500 shrink-0" />;
  }
  if (['doc', 'docx'].includes(ext) || type.includes('word') || type.includes('officedocument')) {
    return <FileText className="w-4 h-4 text-blue-500 shrink-0" />;
  }
  if (['xls', 'xlsx', 'csv'].includes(ext) || type.includes('excel') || type.includes('spreadsheet')) {
    return <FileSpreadsheet className="w-4 h-4 text-emerald-500 shrink-0" />;
  }
  if (['ppt', 'pptx'].includes(ext) || type.includes('presentation') || type.includes('powerpoint')) {
    return <Presentation className="w-4 h-4 text-amber-500 shrink-0" />;
  }
  if (['zip', 'rar', '7z', 'tar'].includes(ext) || type.includes('zip') || type.includes('compressed')) {
    return <Archive className="w-4 h-4 text-purple-500 shrink-0" />;
  }
  return <File className="w-4 h-4 text-slate-500 shrink-0" />;
};

export const CreateNewsCard: React.FC<CreateNewsCardProps> = ({ onPublished }) => {
  const { currentUser, role, createNews } = useSchool();

  // Permiso estricto: Solo profesores y administradores pueden publicar
  const canPublish = role === 'admin' || role === 'teacher' || currentUser?.role === 'admin' || currentUser?.role === 'teacher';

  const [isExpanded, setIsExpanded] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<'institutional' | 'classes' | 'events' | 'circular' | 'sports'>('institutional');
  const [isPinned, setIsPinned] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<NewsAttachment[]>([]);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [showPresets, setShowPresets] = useState(false);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!canPublish) {
    return null;
  }

  const handleImageFiles = (files: FileList | File[]) => {
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) {
          setImages((prev) => [...prev, result]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDocFiles = (files: FileList | File[]) => {
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setAttachments((prev) => [
          ...prev,
          {
            name: file.name,
            size: formatFileSize(file.size),
            type: file.type || 'application/octet-stream',
            url: result,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && images.length === 0 && attachments.length === 0) return;

    createNews({
      title: title.trim() || undefined,
      content: content.trim(),
      category,
      author_id: currentUser?.id || 'admin-1',
      author_name: currentUser?.name || (role === 'admin' ? 'Administrador General' : 'Profesor de Área'),
      author_role: role,
      author_avatar: currentUser?.avatar,
      author_title:
        currentUser?.specialty ||
        (role === 'admin' ? 'Dirección General & Rectoría' : 'Docente Titular'),
      is_pinned: isPinned,
      images: images.length > 0 ? images : undefined,
      attachments: attachments.length > 0 ? attachments : undefined,
    });

    // Reset form
    setTitle('');
    setContent('');
    setCategory('institutional');
    setIsPinned(false);
    setImages([]);
    setAttachments([]);
    setIsExpanded(false);
    setShowPresets(false);
    if (onPublished) onPublished();
  };

  return (
    <div className="bg-white [html[data-theme=dark]_&]:bg-[#11192e] rounded-2xl border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 shadow-sm transition-all overflow-hidden mb-6">
      {/* Facebook-style Top Composer Trigger or Header */}
      {!isExpanded ? (
        <div className="p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <img
              src={
                currentUser?.avatar ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
              }
              alt={currentUser?.name || 'Usuario'}
              className="w-10 h-10 rounded-full object-cover ring-2 ring-indigo-500/20 shrink-0"
            />
            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              className="flex-1 text-left px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200/70 [html[data-theme=dark]_&]:bg-slate-800/80 [html[data-theme=dark]_&]:hover:bg-slate-800 text-slate-500 [html[data-theme=dark]_&]:text-slate-400 text-xs sm:text-sm font-medium transition-all cursor-pointer truncate"
            >
              ¿Qué novedad institucional deseas compartir hoy, {currentUser?.name?.split(' ')[0] || 'Profesor'}?
            </button>
          </div>

          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/60">
            <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setIsExpanded(true);
                  setTimeout(() => imageInputRef.current?.click(), 100);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                <ImageIcon className="w-4 h-4 text-emerald-500" />
                <span>Foto / Imagen</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsExpanded(true);
                  setTimeout(() => fileInputRef.current?.click(), 100);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Paperclip className="w-4 h-4 text-indigo-500" />
                <span>Documento / Circular</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsExpanded(true);
                  setIsPinned(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Pin className="w-4 h-4 text-amber-500" />
                <span>Comunicado Fijado</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              Crear Novedad
            </button>
          </div>
        </div>
      ) : (
        /* Full Facebook-style Publication Creator */
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {/* Header of Post Creator */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80">
            <div className="flex items-center gap-3">
              <img
                src={
                  currentUser?.avatar ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
                }
                alt={currentUser?.name || 'Usuario'}
                className="w-10 h-10 rounded-full object-cover ring-2 ring-indigo-500/20 shrink-0"
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                    {currentUser?.name || 'Directivo Docente'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      role === 'admin'
                        ? 'bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/80 text-rose-700 [html[data-theme=dark]_&]:text-rose-300 border border-rose-200 [html[data-theme=dark]_&]:border-rose-800'
                        : 'bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800'
                    }`}
                  >
                    {role === 'admin' ? <Shield className="w-3 h-3" /> : <GraduationCap className="w-3 h-3" />}
                    {role === 'admin' ? 'Administrador' : 'Profesor'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-0.5">
                  <Globe className="w-3 h-3 text-indigo-500" />
                  <span>Visible para toda la comunidad escolar</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 [html[data-theme=dark]_&]:hover:text-slate-200 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Cerrar publicación"
              aria-label="Cerrar creación de novedad"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Category Selector Chips */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mb-1.5">
              Tipo de Novedad Institucional:
            </label>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'institutional', label: '🏛️ Actividad Institucional' },
                { id: 'classes', label: '📐 Clases y Horarios' },
                { id: 'circular', label: '📋 Circular Oficial' },
                { id: 'events', label: '🎭 Eventos y Cultura' },
                { id: 'sports', label: '⚽ Deportes' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    category === cat.id
                      ? 'bg-indigo-600 text-white shadow-xs scale-102'
                      : 'bg-slate-100 hover:bg-slate-200/80 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-300'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Title */}
          <div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título o asunto del comunicado (opcional)..."
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-800/80 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white placeholder-slate-400 text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Main Content Textarea */}
          <div>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="¿Qué novedad o actividad institucional deseas comunicar? Escribe los detalles, fecha, lugar, requisitos o instrucciones..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-800/80 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white placeholder-slate-400 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500 resize-y"
              required={images.length === 0 && attachments.length === 0}
            />
          </div>

          {/* Images preview gallery */}
          {images.length > 0 && (
            <div className="p-3 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-800/50 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-emerald-500" />
                  Imágenes adjuntas ({images.length})
                </span>
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="text-xs text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 font-semibold hover:underline cursor-pointer"
                >
                  + Agregar más fotos
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {images.map((img, idx) => (
                  <div key={idx} className="relative group rounded-xl overflow-hidden aspect-video bg-slate-200 [html[data-theme=dark]_&]:bg-slate-900">
                    <img src={img} alt={`Adjunto ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/60 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                      title="Eliminar imagen"
                      aria-label={`Eliminar imagen ${idx + 1}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Attachments preview list */}
          {attachments.length > 0 && (
            <div className="p-3 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-800/50 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 flex items-center gap-1.5">
                  <Paperclip className="w-4 h-4 text-indigo-500" />
                  Documentos adjuntos ({attachments.length})
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 font-semibold hover:underline cursor-pointer"
                >
                  + Agregar más archivos
                </button>
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {attachments.map((att, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {getAttachmentIcon(att.name, att.type)}
                      <span className="font-semibold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 truncate">
                        {att.name}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">({att.size})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttachment(idx)}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 [html[data-theme=dark]_&]:hover:bg-rose-950/50 transition-colors shrink-0 cursor-pointer"
                      title="Eliminar archivo"
                      aria-label={`Eliminar archivo ${att.name}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick preset selector toggle */}
          <div>
            <button
              type="button"
              onClick={() => setShowPresets((prev) => !prev)}
              className="text-xs font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 flex items-center gap-1 hover:underline cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>{showPresets ? 'Ocultar sugerencias rápidas' : 'Ver fotos y plantillas de apoyo institucional'}</span>
            </button>

            {showPresets && (
              <div className="mt-2.5 p-3 rounded-2xl bg-indigo-50/50 [html[data-theme=dark]_&]:bg-indigo-950/30 border border-indigo-100 [html[data-theme=dark]_&]:border-indigo-900/60 space-y-3">
                <div>
                  <p className="text-[11px] font-bold text-slate-600 [html[data-theme=dark]_&]:text-slate-300 mb-1.5">
                    Fotos temáticas disponibles (1 clic para agregar):
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {PRESET_IMAGES.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (!images.includes(preset.url)) {
                            setImages((prev) => [...prev, preset.url]);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white [html[data-theme=dark]_&]:bg-slate-800 text-slate-700 [html[data-theme=dark]_&]:text-slate-200 hover:text-indigo-600 text-xs font-medium border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 shadow-2xs cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-500" />
                        <span>{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-bold text-slate-600 [html[data-theme=dark]_&]:text-slate-300 mb-1.5">
                    Plantillas de documentos oficiales:
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {PRESET_ATTACHMENTS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (!attachments.some((a) => a.name === preset.name)) {
                            setAttachments((prev) => [...prev, preset]);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white [html[data-theme=dark]_&]:bg-slate-800 text-slate-700 [html[data-theme=dark]_&]:text-slate-200 hover:text-indigo-600 text-xs font-medium border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 shadow-2xs cursor-pointer"
                      >
                        {getAttachmentIcon(preset.name, preset.type)}
                        <span>{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Pin Post Checkbox */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-800/40 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded-sm focus:ring-indigo-500 cursor-pointer"
              />
              <div className="flex items-center gap-1.5">
                <Pin className={`w-4 h-4 ${isPinned ? 'text-amber-500 fill-amber-500' : 'text-slate-400'}`} />
                <span className="text-xs font-semibold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                  Fijar en la parte superior del muro escolar (destacado)
                </span>
              </div>
            </label>
            {isPinned && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 [html[data-theme=dark]_&]:bg-amber-950 [html[data-theme=dark]_&]:text-amber-300">
                Prioridad Alta
              </span>
            )}
          </div>

          {/* Hidden inputs for File Picking */}
          <input
            ref={imageInputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files) handleImageFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.txt"
            className="hidden"
            onChange={(e) => {
              if (e.target.files) handleDocFiles(e.target.files);
              e.target.value = '';
            }}
          />

          {/* Action Toolbar & Submit */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80 flex-wrap gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 hidden sm:inline mr-1">
                Agregar a tu publicación:
              </span>
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="p-2 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-600 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-emerald-950/50 [html[data-theme=dark]_&]:hover:text-emerald-400 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 transition-colors cursor-pointer"
                title="Subir imágenes desde tu equipo"
              >
                <ImageIcon className="w-5 h-5 text-emerald-500" />
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-indigo-950/50 [html[data-theme=dark]_&]:hover:text-indigo-400 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 transition-colors cursor-pointer"
                title="Adjuntar documento o circular"
              >
                <Paperclip className="w-5 h-5 text-indigo-500" />
              </button>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={!content.trim() && images.length === 0 && attachments.length === 0}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:pointer-events-none text-white text-xs font-bold transition-all shadow-md cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Publicar Novedad</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
