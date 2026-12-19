import React, { useState } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { ModalPortal } from '../common/ModalPortal';
import { AppNotification, NotificationTarget, TabView } from '../../types';
import {
  BellRing,
  Check,
  Megaphone,
  Sparkles,
  Users,
  X,
  AlertTriangle,
  Info,
} from 'lucide-react';

interface CreateNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateNotificationModal: React.FC<CreateNotificationModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { currentUser, createAdminNotification } = useSchool();

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState<NotificationTarget>('all');
  const [priority, setPriority] = useState<'normal' | 'highlight' | 'urgent'>('normal');
  const [linkTab, setLinkTab] = useState<TabView>('news');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Por favor indica un título para la notificación.');
      return;
    }
    if (!message.trim()) {
      setError('Por favor redacta el mensaje o circular institucional.');
      return;
    }

    createAdminNotification({
      type: 'admin_broadcast',
      title: title.trim(),
      message: message.trim(),
      target,
      priority,
      author_name: currentUser?.name || 'Dirección Académica',
      author_role: 'admin',
      link_tab: linkTab,
    });

    onClose();
    setTitle('');
    setMessage('');
    setTarget('all');
    setPriority('normal');
    setError(null);
  };

  return (
    <ModalPortal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-xl"
      ariaLabel="Crear Notificación Institucional"
    >
      {/* Header */}
      <div className="px-6 py-5 border-b border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 bg-linear-to-r from-indigo-600 via-indigo-700 to-purple-700 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-white/20 backdrop-blur-md shadow-inner text-white">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold text-white tracking-wide uppercase">
              <Sparkles className="w-3 h-3" />
              Panel de Administrador
            </div>
            <h2 className="text-lg sm:text-xl font-bold font-['Outfit'] text-white mt-0.5">
              Emitir Notificación Institucional
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg bg-black/20 hover:bg-black/30 text-white transition-colors"
          title="Cerrar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body Form */}
      <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto max-h-[calc(85vh-120px)] smooth-scroll custom-scrollbar scroll-smooth overscroll-contain">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/40 border border-rose-200 [html[data-theme=dark]_&]:border-rose-900/60 text-rose-700 [html[data-theme=dark]_&]:text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Title */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider">
            Título de la Notificación / Novedad <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej: 📢 Jornada Pedagógica y Evaluación de Cierre"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-800 [html[data-theme=dark]_&]:text-slate-100 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
          />
        </div>

        {/* Message */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider">
            Mensaje o Circular Oficial <span className="text-rose-500">*</span>
          </label>
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Detalla las instrucciones, fechas relevantes o pautas para la comunidad escolar..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-800 [html[data-theme=dark]_&]:text-slate-100 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-hidden resize-none"
          />
        </div>

        {/* Target Audience */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider">
            Destinatarios de la Notificación
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'all', label: 'Toda la Comunidad', desc: 'Estudiantes y Docentes' },
              { id: 'students', label: 'Solo Estudiantes', desc: 'Matriculados' },
              { id: 'teachers', label: 'Solo Profesores', desc: 'Cuerpo Docente' },
            ].map((tgt) => (
              <button
                key={tgt.id}
                type="button"
                onClick={() => setTarget(tgt.id as NotificationTarget)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  target === tgt.id
                    ? 'border-indigo-600 bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/60 text-indigo-900 [html[data-theme=dark]_&]:text-indigo-200 shadow-xs'
                    : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:border-slate-300'
                }`}
              >
                <div className="text-xs font-bold">{tgt.label}</div>
                <div className="text-[10px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-0.5">
                  {tgt.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Priority & Redirect Tab */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider">
              Nivel de Prioridad
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as any)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-800 [html[data-theme=dark]_&]:text-slate-100 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            >
              <option value="normal">Informativa (Normal)</option>
              <option value="highlight">Destacada (Académica)</option>
              <option value="urgent">Urgente (Alerta Máxima)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider">
              Módulo de Redirección (Acción)
            </label>
            <select
              value={linkTab}
              onChange={(e) => setLinkTab(e.target.value as TabView)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-800 [html[data-theme=dark]_&]:text-slate-100 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            >
              <option value="news">Tablón de Noticias</option>
              <option value="activities">Actividades y Tareas</option>
              <option value="grades">Calificaciones y Notas</option>
              <option value="forum">Foro Académico</option>
              <option value="meetings">Clases y Reuniones</option>
            </select>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-300 [html[data-theme=dark]_&]:border-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 font-semibold text-xs sm:text-sm hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            id="btn-broadcast-notification"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm shadow-md transition-all flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Emitir Notificación</span>
          </button>
        </div>
      </form>
    </ModalPortal>
  );
};
