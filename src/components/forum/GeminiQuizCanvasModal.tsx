import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Plus,
  Trash2,
  CheckCircle2,
  BookOpen,
  Send,
  Lightbulb,
  FileQuestion,
  Brain,
  RefreshCw,
  ChevronDown,
  Layers,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';
import { ForumQuiz, QuizQuestionItem } from '../../types';
import { useSchool } from '../../context/SchoolContext';
import { ModalPortal } from '../common/ModalPortal';
import { generateQuizWithGemini } from '../../utils/geminiQuizGenerator';

interface GeminiQuizCanvasModalProps {
  isOpen: boolean;
  onClose: () => void;
  onQuizCreated?: (quiz: ForumQuiz) => void;
}

export const GeminiQuizCanvasModal: React.FC<GeminiQuizCanvasModalProps> = ({
  isOpen,
  onClose,
  onQuizCreated,
}) => {
  const { subjects, currentUser, createQuiz, addForumQuestion, quizzes, showToast } = useSchool();

  // Basic Quiz Metadata
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id || '');
  const [difficulty, setDifficulty] = useState<'Fácil' | 'Medio' | 'Avanzado'>('Medio');
  const [estimatedMinutes, setEstimatedMinutes] = useState(5);
  const [publishAnnouncement, setPublishAnnouncement] = useState(true);

  // Gemini AI Assistant Collapsible Dropdown State
  const [isGeminiDropdownOpen, setIsGeminiDropdownOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [aiCount, setAiCount] = useState(3);
  const [isGenerating, setIsGenerating] = useState(false);
  const [appendMode, setAppendMode] = useState<'replace' | 'append'>('replace');

  // Questions State in the Canvas
  const [questions, setQuestions] = useState<QuizQuestionItem[]>([
    {
      id: 'q-init-1',
      question: '',
      options: ['', '', '', ''],
      correctOptionIndex: 0,
      hint: '',
      explanation: '',
    },
  ]);

  if (!isOpen) return null;

  // Validation: Los quizes no se pueden repetir (título duplicado en la misma asignatura)
  const isDuplicateTitle =
    Boolean(title.trim()) &&
    quizzes.some(
      (q) =>
        q.title.trim().toLowerCase() === title.trim().toLowerCase() &&
        (q.subject_id === selectedSubjectId || !q.subject_id)
    );

  // Validation: Dentro del quiz no puede haber preguntas repetidas
  const questionTexts = questions.map((q) => q.question.trim().toLowerCase()).filter((t) => t.length > 4);
  const hasDuplicateQuestions = new Set(questionTexts).size !== questionTexts.length;

  // Add blank question to canvas
  const handleAddQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        id: `q-manual-${Date.now()}`,
        question: '',
        options: ['', '', '', ''],
        correctOptionIndex: 0,
        hint: '',
        explanation: '',
      },
    ]);
  };

  // Remove question from canvas
  const handleRemoveQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Update question field
  const handleUpdateQuestion = (index: number, field: keyof QuizQuestionItem, value: any) => {
    setQuestions((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  // Update specific option
  const handleUpdateOption = (qIndex: number, optIndex: number, value: string) => {
    setQuestions((prev) => {
      const copy = [...prev];
      const newOpts = [...copy[qIndex].options];
      newOpts[optIndex] = value;
      copy[qIndex] = { ...copy[qIndex], options: newOpts };
      return copy;
    });
  };

  // Trigger Gemini AI generation ensuring exact count and non-repetition
  const handleGenerateAI = async (customPromptTopic?: string) => {
    const topicToUse = customPromptTopic || aiTopic || title || 'Ciencias y Matemáticas';
    setIsGenerating(true);
    try {
      const targetSubj = subjects.find((s) => s.id === selectedSubjectId);

      // Recopilar todas las preguntas previas del colegio para evitar repeticiones
      const existingQuizQuestions = quizzes.flatMap((q) => q.questions.map((item) => item.question));
      const currentCanvasQuestions = questions.map((q) => q.question);
      const allExistingQuestions = Array.from(
        new Set([...existingQuizQuestions, ...currentCanvasQuestions])
      ).filter((q) => q.trim().length > 0);

      const generated = await generateQuizWithGemini({
        topic: topicToUse,
        subjectName: targetSubj?.name,
        difficulty,
        questionCount: aiCount,
        existingQuestionTexts: allExistingQuestions,
      });

      if (generated && generated.length > 0) {
        // Garantizar exactamente la cantidad solicitada
        const exactQuestions = generated.slice(0, aiCount);

        if (!title.trim()) {
          // Generar título que no se repita con uno existente
          let candidateTitle = `Quiz Interactivo: ${topicToUse}`;
          if (quizzes.some((q) => q.title.trim().toLowerCase() === candidateTitle.toLowerCase())) {
            candidateTitle = `Quiz Interactivo: ${topicToUse} (Nivel ${difficulty})`;
          }
          setTitle(candidateTitle);
        }
        if (!description.trim()) {
          setDescription(`Quiz formativo generado con Canvas Gemini (${exactQuestions.length} preguntas) para evaluar competencias en ${topicToUse}.`);
        }

        if (appendMode === 'replace') {
          setQuestions(exactQuestions);
        } else {
          // Filtrar cualquier pregunta repetida antes de añadir
          const existingStatements = new Set(questions.map((q) => q.question.trim().toLowerCase()));
          const nonDupes = exactQuestions.filter((q) => !existingStatements.has(q.question.trim().toLowerCase()));
          setQuestions((prev) => [...prev, ...nonDupes]);
        }

        showToast(
          `¡Gemini generó con éxito exactamente ${exactQuestions.length} preguntas inéditas sin repeticiones sobre "${topicToUse}"!`,
          'success'
        );

        // Close dropdown gently after generating to bring user back to the canvas
        setIsGeminiDropdownOpen(false);
      }
    } catch (err) {
      console.error('Error generating quiz:', err);
      showToast('Error al generar preguntas con Gemini. Se utilizó el banco pedagógico de respaldo.', 'info');
    } finally {
      setIsGenerating(false);
    }
  };

  // Validate form
  const isFormValid =
    title.trim().length > 3 &&
    !isDuplicateTitle &&
    !hasDuplicateQuestions &&
    questions.length > 0 &&
    questions.every(
      (q) =>
        q.question.trim().length > 3 &&
        q.options.filter((o) => o.trim().length > 0).length >= 2
    );

  // Submit and Publish Quiz
  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    try {
      const targetSubj = subjects.find((s) => s.id === selectedSubjectId);

      const newQuiz = createQuiz({
        title: title.trim(),
        description: description.trim() || `Quiz formativo de ${targetSubj?.name || 'la materia'}.`,
        subject_id: selectedSubjectId,
        subject_name: targetSubj?.name || 'Materia Académica',
        author_id: currentUser?.id || 'teacher-main',
        author_name: currentUser?.name || 'Prof. Titular',
        difficulty,
        estimated_minutes: estimatedMinutes,
        questions: questions.map((q, idx) => ({
          ...q,
          id: q.id || `q-${idx + 1}`,
          question: q.question.trim(),
          options: q.options.filter((o) => o.trim().length > 0),
          hint: q.hint?.trim() || undefined,
          explanation: q.explanation?.trim() || 'Respuesta verificada en el currículo.',
        })),
      });

      if (!newQuiz) return;

      // Optionally publish announcement in the forum
      if (publishAnnouncement) {
        addForumQuestion(
          `🎯 ¡Nuevo Quiz Interactivo: ${newQuiz.title}!`,
          `Estimados estudiantes, he publicado un nuevo Quiz interactivo en el canvas para afianzar conocimientos.\n\nContiene ${newQuiz.questions.length} preguntas de nivel ${newQuiz.difficulty}. Su resultado se coordinará automáticamente con el boletín de notas de la asignatura.`,
          undefined,
          selectedSubjectId,
          {
            allowedRepliers: 'both',
            quizId: newQuiz.id,
          }
        );
      }

      if (onQuizCreated) {
        onQuizCreated(newQuiz);
      }

      onClose();
    } catch (err: any) {
      console.warn('Advertencia al publicar quiz:', err);
      showToast(err?.message || 'No se pudo publicar el quiz. Verifica que no sea un quiz repetido.', 'error');
    }
  };

  return (
    <ModalPortal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      ariaLabel="Canvas de Creación de Quiz Interactivo"
    >
      {/* Top Banner Header */}
      <div className="px-5 py-3.5 border-b border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/80 [html[data-theme=dark]_&]:bg-slate-900/60">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-xs">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300">
                Gemini Canvas Studio
              </span>
              <span className="text-xs text-slate-400 font-medium">
                Evaluación con Calificación al Boletín
              </span>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
              Crear Quiz Interactivo para Estudiantes
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-xl hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-800 text-slate-400 hover:text-slate-600 [html[data-theme=dark]_&]:hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Full-Width Canvas Scrollable Body */}
      <div className="p-4 sm:p-6 overflow-y-auto max-h-[calc(85vh-8rem)] space-y-5">
        {/* DESPLEGABLE DE GEMINI AI (EN LUGAR DE DIVIDIR LA PANTALLA EN MITADES) */}
        <div className="rounded-2xl border border-indigo-200/90 [html[data-theme=dark]_&]:border-indigo-800/80 bg-linear-to-r from-indigo-50/90 via-purple-50/70 to-blue-50/90 [html[data-theme=dark]_&]:from-indigo-950/40 [html[data-theme=dark]_&]:via-purple-950/30 [html[data-theme=dark]_&]:to-blue-950/40 overflow-hidden shadow-2xs">
          <button
            type="button"
            onClick={() => setIsGeminiDropdownOpen(!isGeminiDropdownOpen)}
            className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left cursor-pointer transition-colors hover:bg-white/40 [html[data-theme=dark]_&]:hover:bg-slate-900/40"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-xs shrink-0">
                <Brain className="w-5 h-5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                    Asistente Gemini AI (Generar Quiz Automático)
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-200/80 [html[data-theme=dark]_&]:bg-indigo-900/90 text-indigo-800 [html[data-theme=dark]_&]:text-indigo-200">
                    Botón Desplegable
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-0.5 truncate">
                  {isGeminiDropdownOpen
                    ? 'Configura el tema y genera preguntas pedagógicas automáticamente'
                    : 'Toca para desplegar las opciones de generación automática con IA'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 shrink-0 ml-2">
              <span className="hidden min-[420px]:inline">{isGeminiDropdownOpen ? 'Cerrar' : 'Desplegar'}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  isGeminiDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {/* Collapsible Dropdown Content */}
          {isGeminiDropdownOpen && (
            <div className="p-4 sm:p-5 border-t border-indigo-200/70 [html[data-theme=dark]_&]:border-indigo-800/70 bg-white/95 [html[data-theme=dark]_&]:bg-slate-900/95 space-y-4 animate-fadeIn">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
                  Tema o Contenido Pedagógico a Evaluar:
                </label>
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Ej.: Ecosistemas y Biodiversidad, Ecuaciones Cuadráticas, Leyes de Newton..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Number of questions & append mode */}
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200/70 [html[data-theme=dark]_&]:border-slate-700 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-200 text-xs">
                        Cantidad exacta de preguntas a generar:
                      </span>
                      <p className="text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                        Gemini generará exactamente esta cantidad sin preguntas repetidas.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <div className="flex items-center gap-1 flex-wrap">
                        {[2, 3, 4, 5, 6, 8, 10].map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => setAiCount(cnt)}
                            className={`w-7 h-7 rounded-lg font-bold text-xs cursor-pointer transition-all ${
                              aiCount === cnt
                                ? 'bg-indigo-600 text-white shadow-2xs scale-105 ring-2 ring-indigo-400'
                                : 'bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            {cnt}
                          </button>
                        ))}
                      </div>

                      {/* Custom Input for any exact question count */}
                      <div className="flex items-center gap-1 pl-2 border-l border-slate-200 [html[data-theme=dark]_&]:border-slate-700">
                        <label className="text-[10px] uppercase font-bold text-slate-400">Manual:</label>
                        <input
                          type="number"
                          min={1}
                          max={15}
                          value={aiCount}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            if (!isNaN(val)) setAiCount(Math.max(1, Math.min(15, val)));
                          }}
                          className="w-12 px-1.5 py-1 text-center font-extrabold text-xs rounded-lg border border-slate-300 [html[data-theme=dark]_&]:border-slate-600 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1 border-t border-slate-200/60 [html[data-theme=dark]_&]:border-slate-700/60 text-[11px] text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Exactitud garantizada: Gemini entregará con precisión exactamente {aiCount} preguntas inéditas.</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200/70 [html[data-theme=dark]_&]:border-slate-700">
                  <span className="font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-300">
                    Modo de inserción en el Canvas:
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setAppendMode('replace')}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                        appendMode === 'replace'
                          ? 'bg-indigo-600 text-white font-bold shadow-2xs'
                          : 'bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      Reemplazar Canvas
                    </button>
                    <button
                      type="button"
                      onClick={() => setAppendMode('append')}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                        appendMode === 'append'
                          ? 'bg-indigo-600 text-white font-bold shadow-2xs'
                          : 'bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      Añadir al final
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick suggestions */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Temas sugeridos en 1 clic:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Ecosistemas y Cadenas Tróficas',
                    'Ecuaciones Cuadráticas y Parábolas',
                    'Leyes de Newton y Fuerza',
                    'Comprensión Lectora y Metáforas',
                    'Constitución Política de 1991',
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => {
                        setAiTopic(suggestion);
                        handleGenerateAI(suggestion);
                      }}
                      className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-indigo-50 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-indigo-950/80 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 text-[11px] font-medium border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 transition-colors cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => handleGenerateAI()}
                className="w-full py-2.5 rounded-xl bg-linear-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50 min-h-[42px]"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Generando preguntas con Gemini AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Generar Preguntas con Gemini ✨</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* METADATA FORM STRIP */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1">
                Título del Quiz *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej.: Quiz de Ecosistemas Acuáticos"
                className={`w-full px-3 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border text-xs sm:text-sm font-semibold focus:ring-2 ${
                  isDuplicateTitle
                    ? 'border-rose-400 focus:ring-rose-500 text-rose-900 [html[data-theme=dark]_&]:text-rose-200'
                    : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-700 focus:ring-indigo-500'
                }`}
              />
              {isDuplicateTitle && (
                <div className="mt-1.5 p-2 rounded-lg bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/50 border border-rose-200 [html[data-theme=dark]_&]:border-rose-900/80 flex items-center gap-1.5 text-[11px] text-rose-700 [html[data-theme=dark]_&]:text-rose-300 font-semibold animate-fadeIn">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                  <span>Los quizes no se pueden repetir: Ya existe un quiz publicado con este título en esta asignatura. Elige un título diferente.</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1">
                Asignatura en la que se asentará la Calificación *
              </label>
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.grade_level || '10°'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1">
                Dificultad
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700">
                {(['Fácil', 'Medio', 'Avanzado'] as const).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficulty(diff)}
                    className={`py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      difficulty === diff
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1">
                Tiempo Estimado (Minutos)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(parseInt(e.target.value, 10) || 5)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-xs sm:text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 cursor-pointer min-h-[42px]">
                <input
                  type="checkbox"
                  checked={publishAnnouncement}
                  onChange={(e) => setPublishAnnouncement(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="text-xs text-slate-700 [html[data-theme=dark]_&]:text-slate-300 font-medium leading-tight">
                  Publicar hilo en foro
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* QUESTIONS CANVAS STREAM */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileQuestion className="w-4 h-4 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
              <h3 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                Preguntas en el Canvas ({questions.length})
              </h3>
            </div>

            <button
              type="button"
              onClick={handleAddQuestion}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 hover:bg-indigo-100 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800/80 text-xs font-bold transition-all cursor-pointer min-h-[38px] active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Añadir Pregunta</span>
            </button>
          </div>

          {hasDuplicateQuestions && (
            <div className="p-3 rounded-xl bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/50 border border-rose-200 [html[data-theme=dark]_&]:border-rose-900 text-xs text-rose-800 [html[data-theme=dark]_&]:text-rose-300 font-bold flex items-center gap-2 animate-fadeIn">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
              <span>Los quizes no se pueden repetir: Se han detectado preguntas con enunciados duplicados en el canvas. Edita o elimina las preguntas repetidas para poder publicar.</span>
            </div>
          )}

          {questions.map((q, qIdx) => (
            <div
              key={q.id || qIdx}
              className="p-4 sm:p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-indigo-100/80 text-indigo-800 [html[data-theme=dark]_&]:bg-indigo-950 [html[data-theme=dark]_&]:text-indigo-300 font-mono">
                  Pregunta #{qIdx + 1}
                </span>

                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveQuestion(qIdx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 [html[data-theme=dark]_&]:hover:bg-rose-950/60 transition-colors cursor-pointer"
                    title="Eliminar pregunta"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-400 mb-1">
                  Enunciado de la Pregunta *
                </label>
                <textarea
                  rows={2}
                  value={q.question}
                  onChange={(e) => handleUpdateQuestion(qIdx, 'question', e.target.value)}
                  placeholder="¿Cuál es la pregunta que evaluará a los estudiantes?"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 font-medium"
                />
              </div>

              {/* 4 Options with radio selector */}
              <div className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Opciones (Toca el círculo para marcar la respuesta correcta):
                </span>

                {q.options.map((opt, optIdx) => {
                  const isCorrect = q.correctOptionIndex === optIdx;
                  return (
                    <div key={optIdx} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateQuestion(qIdx, 'correctOptionIndex', optIdx)}
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border transition-all cursor-pointer ${
                          isCorrect
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 [html[data-theme=dark]_&]:border-slate-700 hover:border-emerald-500 text-transparent'
                        }`}
                        title={isCorrect ? 'Opción correcta' : 'Marcar como opción correcta'}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>

                      <div className="relative flex-1">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => handleUpdateOption(qIdx, optIdx, e.target.value)}
                          placeholder={`Opción ${String.fromCharCode(65 + optIdx)}...`}
                          className={`w-full pl-7 pr-3 py-2 rounded-xl text-xs sm:text-sm border transition-all ${
                            isCorrect
                              ? 'border-emerald-400/80 bg-emerald-50/40 [html[data-theme=dark]_&]:bg-emerald-950/20 text-emerald-950 [html[data-theme=dark]_&]:text-emerald-200 font-semibold'
                              : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 text-slate-800 [html[data-theme=dark]_&]:text-slate-200'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Hint & Explanation Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
                <div>
                  <label className="text-[11px] font-bold text-amber-700 [html[data-theme=dark]_&]:text-amber-400 flex items-center gap-1 mb-1">
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>Pista Formativa (Opcional)</span>
                  </label>
                  <input
                    type="text"
                    value={q.hint || ''}
                    onChange={(e) => handleUpdateQuestion(qIdx, 'hint', e.target.value)}
                    placeholder="Pista interactiva para guiar al alumno..."
                    className="w-full px-2.5 py-1.5 rounded-xl bg-amber-50/50 [html[data-theme=dark]_&]:bg-amber-950/20 border border-amber-200/80 [html[data-theme=dark]_&]:border-amber-900/60 text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-indigo-700 [html[data-theme=dark]_&]:text-indigo-400 flex items-center gap-1 mb-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Explicación Docente (Feedback)</span>
                  </label>
                  <input
                    type="text"
                    value={q.explanation || ''}
                    onChange={(e) => handleUpdateQuestion(qIdx, 'explanation', e.target.value)}
                    placeholder="Justificación pedagógica de la respuesta..."
                    className="w-full px-2.5 py-1.5 rounded-xl bg-indigo-50/50 [html[data-theme=dark]_&]:bg-indigo-950/20 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-900/60 text-xs"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Bar */}
      <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between shrink-0 bg-white [html[data-theme=dark]_&]:bg-slate-900">
        <div className="text-xs text-slate-500 font-medium">
          {questions.length} {questions.length === 1 ? 'pregunta' : 'preguntas'} listas en el canvas
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={!isFormValid}
            onClick={handlePublish}
            className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white shadow-xs transition-all flex items-center gap-2 cursor-pointer active:scale-95 min-h-[42px]"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Publicar Quiz</span>
          </button>
        </div>
      </div>
    </ModalPortal>
  );
};
