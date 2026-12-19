import React, { useState } from 'react';
import {
  Video,
  Plus,
  Calendar,
  Clock,
  ExternalLink,
  Trash2,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ModalPortal } from '../common/ModalPortal';

export const MeetingsView: React.FC = () => {
  const { role, meetings, subjects, createMeeting, deleteMeeting, getSubjectById } =
    useSchool();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    d.setHours(15, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [duration, setDuration] = useState(60);
  const [link, setLink] = useState('https://meet.google.com/edu-class-live');

  const handleCreateMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;

    const sub = getSubjectById(subjectId);
    createMeeting({
      subject_id: subjectId,
      title: title.trim(),
      date,
      duration_mins: duration,
      link: link.trim() || 'https://meet.google.com/edu-class-live',
      teacher_name: sub?.teacherName || 'Profesor Titular',
    });

    setTitle('');
    setIsModalOpen(false);
  };

  const getMeetingStatus = (meetingDate: string, durationMins: number) => {
    const now = new Date().getTime();
    const start = new Date(meetingDate).getTime();
    const end = start + durationMins * 60 * 1000;

    if (now >= start && now <= end) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-300 flex items-center gap-1 animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          En Vivo
        </span>
      );
    }
    if (now < start) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300 flex items-center gap-1">
          <Clock className="w-2.5 h-2.5" /> Próxima
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-400">
        Finalizada
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-fadeIn max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
            Clases en Vivo
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {role === 'teacher'
              ? 'Organiza sesiones sincrónicas y debates virtuales.'
              : 'Accede a tus clases virtuales programadas.'}
          </p>
        </div>

        {role === 'teacher' && (
          <button
            id="btn-schedule-meeting"
            onClick={() => setIsModalOpen(true)}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm shadow-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Agendar Clase</span>
          </button>
        )}
      </div>

      {/* Grid */}
      {meetings.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-dashed border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
          <Video className="w-10 h-10 text-slate-300 [html[data-theme=dark]_&]:text-slate-600 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
            No hay clases programadas
          </h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {meetings.map((m) => {
            const subject = getSubjectById(m.subject_id);

            return (
              <article
                key={m.id}
                id={`meeting-card-${m.id}`}
                className="p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white"
                      style={{ backgroundColor: subject?.color || '#4f46e5' }}
                    >
                      {subject?.name || 'Materia'}
                    </span>
                    {getMeetingStatus(m.date, m.duration_mins)}
                  </div>

                  <h3 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white leading-snug">
                    {m.title}
                  </h3>

                  <p className="text-xs text-slate-400 mt-1">
                    Docente: {m.teacher_name}
                  </p>

                  <div className="mt-3.5 pt-2.5 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                      {new Date(m.date).toLocaleDateString('es-CO', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span>{m.duration_mins} min</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80 flex items-center justify-between gap-2">
                  <a
                    href={m.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-all shadow-2xs"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Unirse</span>
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>

                  {role === 'teacher' && (
                    <button
                      onClick={() => deleteMeeting(m.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 [html[data-theme=dark]_&]:hover:bg-rose-950/40 transition-colors"
                      title="Eliminar reunión"
                      aria-label="Eliminar reunión"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Schedule Meeting Modal */}
      <ModalPortal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        maxWidthClass="max-w-md"
        ariaLabel="Programar Clase Virtual"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-400">
              <Video className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
              Programar Clase Virtual
            </h2>
          </div>
          <button
            onClick={() => setIsModalOpen(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 [html[data-theme=dark]_&]:hover:text-white"
            aria-label="Cerrar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleCreateMeeting} className="p-5 space-y-3.5 overflow-y-auto flex-1 custom-scrollbar">
          <div>
            <label className="block text-xs font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-300 mb-1">
              Título *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej.: Asesoría de Biología"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-300 mb-1">
              Asignatura *
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-300 mb-1">
                Fecha y Hora *
              </label>
              <input
                type="datetime-local"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-300 mb-1">
                Duración (min)
              </label>
              <input
                type="number"
                min="15"
                step="15"
                value={duration}
                onChange={(e) => setDuration(parseInt(e.target.value) || 60)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-300 mb-1">
              Enlace (Google Meet / Zoom)
            </label>
            <input
              type="url"
              required
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://meet.google.com/..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs"
            >
              Guardar
            </button>
          </div>
        </form>
      </ModalPortal>
    </div>
  );
};
