import React, { useState, useEffect } from 'react';
import {
  X,
  Award,
  CheckCircle2,
  FileText,
  FileArchive,
  FileCode,
  Calendar,
  Clock,
  MessageSquare,
  Sparkles,
  User,
  AlertCircle,
  ExternalLink,
  Download,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { Activity, Submission } from '../../types';
import { ModalPortal } from '../common/ModalPortal';

interface GradeModalProps {
  submission: Submission | null;
  activity: Activity | null;
  isOpen: boolean;
  onClose: () => void;
}

export const GradeModal: React.FC<GradeModalProps> = ({
  submission,
  activity,
  isOpen,
  onClose,
}) => {
  const { gradeSubmission, getGradeBySubmissionId, getSubjectById, showToast } = useSchool();

  const [score, setScore] = useState<number | string>('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (submission) {
      const existing = getGradeBySubmissionId(submission.id);
      if (existing) {
        setScore(existing.score);
        setFeedback(existing.feedback || '');
      } else {
        setScore('');
        setFeedback('');
      }
    }
  }, [submission, isOpen]);

  if (!isOpen || !submission || !activity) return null;

  const maxScore = activity.max_score || 5.0;
  const numericScore = parseFloat(String(score));
  const isValidScore = !isNaN(numericScore) && numericScore >= 0 && numericScore <= maxScore;
  const percentage = isValidScore ? (numericScore / maxScore) * 100 : 0;

  const getPerformanceBadge = () => {
    if (!isValidScore) return null;
    if (percentage >= 90) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-300 [html[data-theme=dark]_&]:border-emerald-800">
          🌟 Sobresaliente ({percentage.toFixed(0)}%)
        </span>
      );
    }
    if (percentage >= 75) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300 [html[data-theme=dark]_&]:border-indigo-800">
          👍 Nivel Alto ({percentage.toFixed(0)}%)
        </span>
      );
    }
    if (percentage >= 60) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-300 [html[data-theme=dark]_&]:border-amber-800">
          ⚠️ Nivel Básico ({percentage.toFixed(0)}%)
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 [html[data-theme=dark]_&]:bg-rose-950/80 [html[data-theme=dark]_&]:text-rose-300 [html[data-theme=dark]_&]:border-rose-800">
        ❌ Nivel Bajo ({percentage.toFixed(0)}%)
      </span>
    );
  };

  const quickFeedbackChips = [
    '¡Excelente rigor conceptual y análisis crítico!',
    'Buen desarrollo en los ejercicios, presentación clara.',
    'Procedimiento adecuado, pero se recomienda profundizar en las conclusiones.',
    'Se sugiere revisar la citación bibliográfica y normas APA.',
    'Trabajo entregado fuera del plazo límite establecido.',
    'Muy creativa la solución propuesta en el código.',
  ];

  const handleAppendFeedback = (text: string) => {
    setFeedback((prev) => (prev ? `${prev} ${text}` : text));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidScore) {
      showToast(`La nota debe estar entre 0 y ${maxScore}`, 'error');
      return;
    }

    gradeSubmission(
      submission.id,
      numericScore,
      feedback.trim() || 'Sin comentarios adicionales.',
      activity.teacher_name
    );
    onClose();
  };

  const getFileIcon = (filename: string) => {
    if (filename.endsWith('.zip') || filename.endsWith('.rar')) {
      return <FileArchive className="w-5 h-5 text-amber-500" />;
    }
    if (filename.endsWith('.py') || filename.endsWith('.js') || filename.endsWith('.ts')) {
      return <FileCode className="w-5 h-5 text-purple-500" />;
    }
    return <FileText className="w-5 h-5 text-indigo-500" />;
  };

  return (
    <ModalPortal
      isOpen={isOpen && !!submission && !!activity}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      ariaLabel="Calificar y Retroalimentar"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between bg-slate-50/80 [html[data-theme=dark]_&]:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-400 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                Calificar y Retroalimentar
              </h2>
              <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                Actividad: <span className="font-semibold text-slate-800 [html[data-theme=dark]_&]:text-white">{activity.title}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 [html[data-theme=dark]_&]:hover:text-white hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          {/* Student Info & Submission Details Card */}
          <div className="p-4 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={
                    submission.student_avatar ||
                    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
                  }
                  alt={submission.student_name}
                  className="w-10 h-10 rounded-xl object-cover ring-2 ring-indigo-500/20"
                />
                <div>
                  <h4 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                    {submission.student_name}
                  </h4>
                  <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                    {submission.student_identification ? `ID: ${submission.student_identification}` : submission.student_email}
                  </p>
                </div>
              </div>

              {/* Status pill */}
              <div className="flex flex-col items-end gap-1">
                {submission.status === 'late' ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-300 [html[data-theme=dark]_&]:border-amber-800">
                    Entrega con Retraso
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-300 [html[data-theme=dark]_&]:border-emerald-800">
                    Entregada a Tiempo
                  </span>
                )}
                <span className="text-[10px] text-slate-400">
                  {new Date(submission.submitted_at).toLocaleDateString('es-CO', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>

            {/* Student's text explanation */}
            {submission.text_content && (
              <div className="p-3 rounded-lg bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700">
                <span className="text-[11px] uppercase font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 block mb-1">
                  Nota del estudiante:
                </span>
                <p className="text-xs sm:text-sm text-slate-700 [html[data-theme=dark]_&]:text-slate-300 whitespace-pre-line leading-relaxed">
                  "{submission.text_content}"
                </p>
              </div>
            )}

            {/* Attached file card */}
            {submission.file_name && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700">
                <div className="flex items-center gap-2.5 min-w-0">
                  {getFileIcon(submission.file_name)}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate">
                      {submission.file_name}
                    </p>
                    <span className="text-[10px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                      {submission.file_size || '3.2 MB'} • Documento de entrega
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => showToast(`Descargando ${submission.file_name}...`, 'info')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 hover:bg-slate-100 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Ver / Descargar</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Scoring Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
                Asignar Nota Numérica (Escala 0 a {maxScore}) *
              </label>
              {getPerformanceBadge()}
            </div>

            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max={maxScore}
                  required
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  placeholder={`Ej.: ${maxScore === 5 ? '4.5' : '90'}`}
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-lg font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                  / {maxScore} pts
                </span>
              </div>

              {/* Quick Score preset buttons for 5.0 scale */}
              {maxScore === 5.0 && (
                <div className="flex items-center gap-1">
                  {[5.0, 4.5, 4.0, 3.5, 3.0].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setScore(val)}
                      className={`px-2.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        parseFloat(String(score)) === val
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-700 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700'
                      }`}
                    >
                      {val.toFixed(1)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Feedback section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
                Retroalimentación Pedagógica (Feedback) *
              </label>
              <span className="text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                Visible inmediatamente para el estudiante
              </span>
            </div>

            {/* Quick comment suggestion chips */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 flex items-center gap-1 font-semibold">
                <Sparkles className="w-3 h-3" /> Sugerencias:
              </span>
              {quickFeedbackChips.map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleAppendFeedback(chip)}
                  className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-700 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 transition-colors text-left"
                >
                  + {chip.slice(0, 30)}...
                </button>
              ))}
            </div>

            <textarea
              rows={4}
              required
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Escribe comentarios formativos detallados sobre fortalezas y aspectos a mejorar del trabajo del estudiante..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
            />
          </div>

          {/* Footer buttons */}
          <div className="pt-4 border-t border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!isValidScore}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="w-4 h-4" />
              Guardar Nota y Enviar Retroalimentación
            </button>
          </div>
        </form>
    </ModalPortal>
  );
};
