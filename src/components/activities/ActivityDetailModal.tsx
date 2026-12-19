import React from 'react';
import {
  X,
  BookOpen,
  Calendar,
  Clock,
  Award,
  FileText,
  Download,
  UploadCloud,
  CheckCircle,
  MessageSquare,
  AlertCircle,
  ExternalLink,
  Users,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { Activity } from '../../types';
import { ModalPortal } from '../common/ModalPortal';

interface ActivityDetailModalProps {
  activity: Activity | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenSubmit: () => void;
  onOpenGradeList: () => void;
  onOpenForum: () => void;
}

export const ActivityDetailModal: React.FC<ActivityDetailModalProps> = ({
  activity,
  isOpen,
  onClose,
  onOpenSubmit,
  onOpenGradeList,
  onOpenForum,
}) => {
  const {
    role,
    currentStudent,
    getSubjectById,
    getSubmissionForStudentAndActivity,
    getGradeBySubmissionId,
    submissions,
    showToast,
  } = useSchool();

  if (!isOpen || !activity) return null;

  const subject = getSubjectById(activity.subject_id);
  const studentSubmission = getSubmissionForStudentAndActivity(currentStudent.id, activity.id);
  const grade = studentSubmission ? getGradeBySubmissionId(studentSubmission.id) : null;
  const isPastDue = new Date() > new Date(activity.due_date);

  // Teacher statistics for this activity
  const totalSubmissionsForAct = submissions.filter((s) => s.activity_id === activity.id);
  const gradedCount = totalSubmissionsForAct.filter((s) => s.status === 'graded').length;

  return (
    <ModalPortal
      isOpen={isOpen && !!activity}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      ariaLabel={`Detalle de la actividad: ${activity.title}`}
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between bg-slate-50/80 [html[data-theme=dark]_&]:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-3">
            <span
              className="px-2.5 py-1 rounded-full text-xs font-bold text-white shadow-2xs"
              style={{ backgroundColor: subject?.color || '#4f46e5' }}
            >
              {subject?.name || 'Materia'}
            </span>
            <span className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
              {activity.teacher_name}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 [html[data-theme=dark]_&]:hover:text-white hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800"
            aria-label="Cerrar detalles"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          {/* Main Title & Due Banner */}
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 [html[data-theme=dark]_&]:text-white leading-snug">
              {activity.title}
            </h2>
            <div className="flex items-center gap-4 mt-2 text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-300 flex-wrap">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                Fecha límite:{' '}
                <strong className="text-slate-900 [html[data-theme=dark]_&]:text-white">
                  {new Date(activity.due_date).toLocaleDateString('es-CO', {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </strong>
              </span>
              <span className="flex items-center gap-1 font-bold text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400">
                <Award className="w-3.5 h-3.5" />
                Puntaje Máximo: {activity.max_score} pts
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="p-4 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
            <h4 className="text-xs uppercase font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 mb-1.5">
              Descripción y Objetivos
            </h4>
            <p className="text-xs sm:text-sm text-slate-700 [html[data-theme=dark]_&]:text-slate-300 leading-relaxed whitespace-pre-line">
              {activity.description}
            </p>
          </div>

          {/* Detailed Instructions if available */}
          {activity.instructions && (
            <div className="p-4 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
              <h4 className="text-xs uppercase font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 mb-1.5">
                Paso a Paso e Instrucciones
              </h4>
              <p className="text-xs sm:text-sm text-slate-700 [html[data-theme=dark]_&]:text-slate-300 leading-relaxed whitespace-pre-line">
                {activity.instructions}
              </p>
            </div>
          )}

          {/* Attached teacher resources */}
          {activity.attachments && activity.attachments.length > 0 && (
            <div>
              <h4 className="text-xs uppercase font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-2">
                Material de Apoyo Adjunto
              </h4>
              <div className="space-y-2">
                {activity.attachments.map((att, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-xl bg-indigo-50/70 [html[data-theme=dark]_&]:bg-indigo-950/40 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-5 h-5 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate">
                          {att.name}
                        </p>
                        <span className="text-[10px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                          {att.size} • Guía de estudio
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => showToast(`Descargando archivo ${att.name}...`, 'info')}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white [html[data-theme=dark]_&]:bg-slate-800 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-300 hover:bg-indigo-50 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-700 shadow-2xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descargar</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Evaluation Rubric */}
          {activity.rubric && activity.rubric.length > 0 && (
            <div>
              <h4 className="text-xs uppercase font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-2">
                Criterios de Evaluación (Rúbrica)
              </h4>
              <div className="grid gap-2">
                {activity.rubric.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 text-xs"
                  >
                    <span className="text-slate-700 [html[data-theme=dark]_&]:text-slate-300 font-medium">
                      {item.title}
                    </span>
                    <span className="font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 px-2 py-0.5 rounded-full bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800">
                      {item.maxPoints} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Student current submission status card */}
          {role === 'student' && (
            <div className="p-4 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
              <h4 className="text-xs uppercase font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-2 flex items-center justify-between">
                <span>Estado de tu Entrega</span>
                {studentSubmission?.status === 'graded' ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-300 [html[data-theme=dark]_&]:border-emerald-800">
                    Calificada: {grade?.score} / {activity.max_score}
                  </span>
                ) : studentSubmission ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300 [html[data-theme=dark]_&]:border-indigo-800">
                    Entregada
                  </span>
                ) : isPastDue ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 [html[data-theme=dark]_&]:bg-rose-950/80 [html[data-theme=dark]_&]:text-rose-300 [html[data-theme=dark]_&]:border-rose-800">
                    Vencida
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-300 [html[data-theme=dark]_&]:border-amber-800">
                    Pendiente por Entregar
                  </span>
                )}
              </h4>

              {studentSubmission && (
                <div className="space-y-2 text-xs">
                  <p className="text-slate-600 [html[data-theme=dark]_&]:text-slate-400">
                    <strong>Fecha de entrega:</strong>{' '}
                    {new Date(studentSubmission.submitted_at).toLocaleDateString('es-CO', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                  {studentSubmission.file_name && (
                    <p className="text-slate-600 [html[data-theme=dark]_&]:text-slate-400 truncate">
                      <strong>Archivo:</strong> {studentSubmission.file_name} ({studentSubmission.file_size})
                    </p>
                  )}
                  {grade && grade.feedback && (
                    <div className="mt-2 p-3 rounded-lg bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700">
                      <span className="text-[10px] uppercase font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 block mb-1">
                        Feedback de {grade.teacher_name}:
                      </span>
                      <p className="italic text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
                        "{grade.feedback}"
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Teacher overview stats */}
          {role === 'teacher' && (
            <div className="p-4 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs uppercase font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 block">
                  Seguimiento del Grupo
                </span>
                <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-0.5">
                  {totalSubmissionsForAct.length} estudiantes han entregado • {gradedCount} calificadas
                </p>
              </div>
              <button
                onClick={() => {
                  onClose();
                  onOpenGradeList();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 shadow-xs"
              >
                <Users className="w-3.5 h-3.5" />
                Ver Entregas
              </button>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/80 [html[data-theme=dark]_&]:bg-slate-900/50">
          <button
            onClick={() => {
              onClose();
              onOpenForum();
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 [html[data-theme=dark]_&]:text-indigo-400"
          >
            <MessageSquare className="w-4 h-4" />
            Consultar en el Foro
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800"
            >
              Cerrar
            </button>
            {role === 'student' && (
              <button
                onClick={() => {
                  onClose();
                  onOpenSubmit();
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs flex items-center gap-1.5"
              >
                <UploadCloud className="w-4 h-4" />
                {studentSubmission ? 'Modificar Entrega' : 'Realizar Entrega'}
              </button>
            )}
          </div>
        </div>
    </ModalPortal>
  );
};
