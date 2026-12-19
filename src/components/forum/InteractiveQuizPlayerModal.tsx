import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  HelpCircle,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Award,
  Timer,
  BookOpen,
  Lightbulb,
  Lock,
} from 'lucide-react';
import { ForumQuiz, QuizAttemptResult } from '../../types';
import { useSchool } from '../../context/SchoolContext';
import { ModalPortal } from '../common/ModalPortal';

interface InteractiveQuizPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  quiz: ForumQuiz | null;
}

export const InteractiveQuizPlayerModal: React.FC<InteractiveQuizPlayerModalProps> = ({
  isOpen,
  onClose,
  quiz,
}) => {
  const { currentStudent, recordQuizAttempt, role, quizAttempts } = useSchool();

  // Verificar si el estudiante ya realizó previamente este quiz (Regla: Los quizes no se pueden repetir)
  const existingAttempt = quiz
    ? quizAttempts.find((att) => att.quiz_id === quiz.id && att.student_id === currentStudent.id)
    : null;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [userAnswers, setUserAnswers] = useState<Record<string, number>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [finalResult, setFinalResult] = useState<QuizAttemptResult | null>(null);

  // Sincronizar estado cuando se abre el modal
  useEffect(() => {
    if (existingAttempt) {
      setIsFinished(true);
      setFinalResult(existingAttempt);
      setUserAnswers(existingAttempt.user_answers || {});
    } else {
      setIsFinished(false);
      setFinalResult(null);
      setUserAnswers({});
      setCurrentIndex(0);
      setSelectedOption(null);
      setIsAnswerSubmitted(false);
      setShowHint(false);
    }
  }, [quiz?.id, existingAttempt]);

  if (!isOpen || !quiz) return null;

  const totalQuestions = quiz.questions?.length || 0;
  if (totalQuestions === 0) {
    return (
      <ModalPortal isOpen={isOpen} onClose={onClose} maxWidthClass="max-w-md" ariaLabel="Quiz vacío">
        <div className="p-6 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 [html[data-theme=dark]_&]:bg-amber-950 text-amber-600 [html[data-theme=dark]_&]:text-amber-400 flex items-center justify-center">
            <HelpCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
            Quiz sin preguntas configuradas
          </h3>
          <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
            Este quiz interactivo aún no contiene preguntas cargadas en el sistema.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
          >
            Cerrar y Volver al Foro
          </button>
        </div>
      </ModalPortal>
    );
  }

  const currentQuestion = quiz.questions[currentIndex];
  const progressPercent = Math.round(((currentIndex + 1) / totalQuestions) * 100);

  const handleSelectOption = (idx: number) => {
    if (isAnswerSubmitted || existingAttempt) return;
    setSelectedOption(idx);
  };

  const handleCheckAnswer = () => {
    if (selectedOption === null || isAnswerSubmitted || existingAttempt) return;
    setIsAnswerSubmitted(true);
    setUserAnswers((prev) => ({ ...prev, [currentQuestion.id]: selectedOption }));
  };

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswerSubmitted(false);
      setShowHint(false);
    } else {
      // Calculate final score
      let correctCount = 0;
      quiz.questions.forEach((q) => {
        const studentAns = userAnswers[q.id] ?? (q.id === currentQuestion.id ? selectedOption : null);
        if (studentAns === q.correctOptionIndex) {
          correctCount++;
        }
      });

      // Scale to 1.0 - 5.0 (Colombian standard)
      const rawScore = totalQuestions > 0 ? (correctCount / totalQuestions) * 4.0 + 1.0 : 1.0;
      const finalScore = parseFloat(rawScore.toFixed(1));

      const result = recordQuizAttempt({
        quiz_id: quiz.id,
        student_id: currentStudent.id,
        student_name: currentStudent.name,
        score: finalScore,
        correct_count: correctCount,
        total_questions: totalQuestions,
        user_answers: { ...userAnswers, [currentQuestion.id]: selectedOption! },
      });

      setFinalResult(result);
      setIsFinished(true);
    }
  };

  const isCurrentCorrect = selectedOption === currentQuestion.correctOptionIndex;

  return (
    <ModalPortal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
      ariaLabel={`Quiz: ${quiz.title}`}
    >
      {/* Top Header */}
      <div className="px-5 py-4 border-b border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/60 [html[data-theme=dark]_&]:bg-slate-900/50">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-100/80 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/90 [html[data-theme=dark]_&]:text-indigo-300">
                Quiz Interactivo Canvas
              </span>
              <span className="text-xs text-slate-400 font-medium">
                {quiz.difficulty} • {quiz.estimated_minutes} min
              </span>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
              {quiz.title}
            </h2>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-xl hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-800 text-slate-400 hover:text-slate-600 [html[data-theme=dark]_&]:hover:text-white transition-colors cursor-pointer"
          aria-label="Cerrar Quiz"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="p-5 sm:p-6 space-y-5 overflow-y-auto max-h-[calc(85vh-8rem)]">
        {!isFinished ? (
          <>
            {/* Progress bar */}
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-1.5">
                <span>
                  Pregunta {currentIndex + 1} de {totalQuestions}
                </span>
                <span>{progressPercent}% completado</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-linear-to-r from-indigo-500 to-blue-600 transition-all duration-300 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Question Card */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs space-y-4">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 [html[data-theme=dark]_&]:text-white leading-snug">
                {currentQuestion.question}
              </h3>

              {/* Options List */}
              <div className="space-y-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const isSelected = selectedOption === idx;
                  const isCorrect = currentQuestion.correctOptionIndex === idx;

                  let borderClass = 'border-slate-200 [html[data-theme=dark]_&]:border-slate-700/80 hover:border-indigo-400';
                  let bgClass = 'bg-white [html[data-theme=dark]_&]:bg-slate-900/60';
                  let textClass = 'text-slate-800 [html[data-theme=dark]_&]:text-slate-200';

                  if (isAnswerSubmitted) {
                    if (isCorrect) {
                      borderClass = 'border-emerald-500 bg-emerald-50/80 [html[data-theme=dark]_&]:bg-emerald-950/40';
                      textClass = 'text-emerald-900 [html[data-theme=dark]_&]:text-emerald-200 font-bold';
                    } else if (isSelected && !isCorrect) {
                      borderClass = 'border-rose-500 bg-rose-50/80 [html[data-theme=dark]_&]:bg-rose-950/40';
                      textClass = 'text-rose-900 [html[data-theme=dark]_&]:text-rose-200 font-bold';
                    } else {
                      bgClass = 'opacity-50';
                    }
                  } else if (isSelected) {
                    borderClass = 'border-indigo-600 [html[data-theme=dark]_&]:border-indigo-500 ring-2 ring-indigo-500/20';
                    bgClass = 'bg-indigo-50/60 [html[data-theme=dark]_&]:bg-indigo-950/40';
                    textClass = 'text-indigo-900 [html[data-theme=dark]_&]:text-white font-bold';
                  }

                  const letterLabel = String.fromCharCode(65 + idx);

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isAnswerSubmitted}
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer active:scale-[0.99] ${borderClass} ${bgClass}`}
                    >
                      <span className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-300'
                      }`}>
                        {letterLabel}
                      </span>
                      <span className={`text-xs sm:text-sm leading-relaxed ${textClass}`}>
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Hint button & expanded hint */}
              {currentQuestion.hint && !isAnswerSubmitted && (
                <div className="pt-2">
                  {!showHint ? (
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 [html[data-theme=dark]_&]:text-amber-400 hover:text-amber-700 cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      <span>¿Necesitas una pista?</span>
                    </button>
                  ) : (
                    <div className="p-3 rounded-xl bg-amber-50 [html[data-theme=dark]_&]:bg-amber-950/40 border border-amber-200 [html[data-theme=dark]_&]:border-amber-800 text-xs text-amber-800 [html[data-theme=dark]_&]:text-amber-200 flex items-start gap-2">
                      <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <strong className="block font-bold">Pista interactiva:</strong>
                        <span>{currentQuestion.hint}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Explanation after answering */}
              {isAnswerSubmitted && (
                <div
                  className={`p-4 rounded-xl text-xs sm:text-sm border animate-fadeIn flex items-start gap-3 ${
                    isCurrentCorrect
                      ? 'bg-emerald-50 [html[data-theme=dark]_&]:bg-emerald-950/40 border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800 text-emerald-900 [html[data-theme=dark]_&]:text-emerald-200'
                      : 'bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/40 border-rose-200 [html[data-theme=dark]_&]:border-rose-800 text-rose-900 [html[data-theme=dark]_&]:text-rose-200'
                  }`}
                >
                  {isCurrentCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h4 className="font-black text-sm">
                      {isCurrentCorrect ? '¡Correcto! Excelente deducción.' : 'Respuesta Incorrecta'}
                    </h4>
                    <p className="mt-1 leading-relaxed text-xs">
                      {currentQuestion.explanation}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Finished summary view */
          <div className="text-center py-6 space-y-5 animate-fadeIn">
            <div className="w-16 h-16 mx-auto rounded-3xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 flex items-center justify-center shadow-inner">
              <Award className="w-8 h-8" />
            </div>

            <div>
              <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300">
                Quiz Finalizado con Éxito
              </span>
              <h3 className="text-2xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white mt-2 font-['Outfit']">
                Resultado de Aprendizaje
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {quiz.title} • Autor: {quiz.author_name}
              </p>
            </div>

            {/* Score Metric Card */}
            <div className="max-w-sm mx-auto p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
                <span className="text-xs font-bold text-slate-500">Nota Final Escolar:</span>
                <span className={`text-2xl font-extrabold font-mono ${
                  (finalResult?.score || 0) >= 4.0
                    ? 'text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400'
                    : (finalResult?.score || 0) >= 3.2
                    ? 'text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400'
                    : 'text-rose-600 [html[data-theme=dark]_&]:text-rose-400'
                }`}>
                  {finalResult?.score.toFixed(1)} / 5.0
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Aciertos:</span>
                <span className="font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                  {finalResult?.correct_count} de {finalResult?.total_questions} preguntas
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Desempeño:</span>
                <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                  (finalResult?.score || 0) >= 4.5
                    ? 'bg-emerald-100 text-emerald-800'
                    : (finalResult?.score || 0) >= 3.2
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-rose-100 text-rose-800'
                }`}>
                  {(finalResult?.score || 0) >= 4.5
                    ? 'SUPERIOR'
                    : (finalResult?.score || 0) >= 3.2
                    ? 'APROBADO'
                    : 'EN REFUERZO'}
                </span>
              </div>

              {/* Sincronización oficial con el boletín de notas */}
              <div className="pt-2 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800 space-y-2">
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 [html[data-theme=dark]_&]:bg-emerald-950/40 border border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800 text-left">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-[11px] text-emerald-800 [html[data-theme=dark]_&]:text-emerald-300 font-bold leading-tight">
                    ✓ Calificación de {finalResult?.score.toFixed(1)}/5.0 asentada oficialmente en el Boletín de Notas ({quiz.subject_name || 'Asignatura'}).
                  </span>
                </div>

                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50 [html[data-theme=dark]_&]:bg-amber-950/40 border border-amber-200 [html[data-theme=dark]_&]:border-amber-800 text-left">
                  <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="text-[11px] text-amber-800 [html[data-theme=dark]_&]:text-amber-300 font-bold leading-tight">
                    🔒 Regla académica: Los quizes no se pueden repetir. Tu evaluación quedó registrada permanentemente con este intento único.
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="px-5 py-3.5 border-t border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/60 [html[data-theme=dark]_&]:bg-slate-900/50">
        {!isFinished ? (
          <>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Salir
            </button>

            {!isAnswerSubmitted ? (
              <button
                type="button"
                disabled={selectedOption === null}
                onClick={handleCheckAnswer}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white shadow-xs transition-all cursor-pointer active:scale-95"
              >
                Comprobar Respuesta
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <span>{currentIndex < totalQuestions - 1 ? 'Siguiente Pregunta' : 'Finalizar y Registrar Calificación'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </>
        ) : (
          <div className="w-full flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-xs text-amber-700 [html[data-theme=dark]_&]:text-amber-400 font-bold">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Intento único • Quiz no repetible</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-all cursor-pointer"
            >
              Cerrar y Volver al Foro
            </button>
          </div>
        )}
      </div>
    </ModalPortal>
  );
};
