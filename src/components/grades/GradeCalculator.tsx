import React, { useState, useMemo } from 'react';
import {
  Calculator,
  Target,
  Sparkles,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Plus,
  Trash2,
  RotateCcw,
  Sliders,
  ChevronRight,
  BookOpen,
  Award,
  ArrowRight,
  Percent,
  UploadCloud,
  FileSpreadsheet,
  Edit3,
  X,
  FileText,
  Check,
  RefreshCw,
  HelpCircle,
  Layers,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { MINIMUM_PASSING_GPA, getAcademicPerformanceStatus } from '../../utils/academicLifecycle';

interface GradeCalculatorProps {
  onBackToGrades?: () => void;
  initialSubjectId?: string;
  initialMode?: 'what_if' | 'target_needed' | 'custom' | 'gpa';
  initialTargetScore?: number;
}

interface CustomEvaluation {
  id: string;
  name: string;
  score: number;
  weight: number;
  isTarget: boolean; // if true, this is the pending exam we are solving for
}

export const GradeCalculator: React.FC<GradeCalculatorProps> = ({
  onBackToGrades,
  initialSubjectId,
  initialMode = 'what_if',
  initialTargetScore = 4.5,
}) => {
  const {
    role,
    currentStudent,
    setCurrentStudentId,
    students,
    subjects,
    activities,
    submissions,
    grades,
    passingThreshold,
    loadStudentGrade,
    batchLoadStudentGrades,
    deleteStudentGrade,
    showToast,
  } = useSchool();

  // Active calculator mode - Default to the user's explicit request: "¿Si saco esto, en cuánto me queda la materia?"
  const [activeMode, setActiveMode] = useState<'what_if' | 'target_needed' | 'custom' | 'gpa'>(initialMode);

  // Selected subject for simulation
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    initialSubjectId || subjects[0]?.id || ''
  );

  // -------------------------------------------------------------
  // SIMULATION STATE: "¿SI SACO ESTO, EN CUÁNTO ME QUEDA LA MATERIA?"
  // -------------------------------------------------------------
  // Projected score that the student expects or wants to test (e.g. 3.5, 4.0, 2.8)
  const [projectedScore, setProjectedScore] = useState<number>(3.8);

  // Weight of this upcoming/pending evaluation (percentage, default 25%)
  const [projectedWeight, setProjectedWeight] = useState<number>(25);
  const [projectedTitle, setProjectedTitle] = useState<string>('Examen Final / Próxima Evaluación');

  // Reverse solver target (for "¿Cuánto necesito para pasar con X nota?")
  const [targetScore, setTargetScore] = useState<number>(initialTargetScore || 4.5);

  // -------------------------------------------------------------
  // MODAL DE CARGAR NOTAS
  // -------------------------------------------------------------
  const [isLoadModalOpen, setIsLoadModalOpen] = useState<boolean>(false);
  const [loadModalTab, setLoadModalTab] = useState<'single' | 'batch' | 'sync'>('single');

  // Single grade load form
  const [singleTitle, setSingleTitle] = useState<string>('Taller de Ejercicios');
  const [singleScore, setSingleScore] = useState<number>(4.0);
  const [singleType, setSingleType] = useState<'assignment' | 'exam' | 'quiz' | 'project'>('assignment');
  const [singleFeedback, setSingleFeedback] = useState<string>('Nota cargada desde la calculadora');

  // Batch grade load form
  const [batchRows, setBatchRows] = useState<Array<{ title: string; score: number }>>([
    { title: 'Taller 1: Análisis y Conceptos', score: 4.2 },
    { title: 'Quiz 1: Control de Lectura', score: 3.8 },
    { title: 'Examen Parcial 1', score: 3.5 },
  ]);

  // -------------------------------------------------------------
  // SUBJECT SIMULATION DATA & CALCULATIONS
  // -------------------------------------------------------------
  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === selectedSubjectId) || subjects[0],
    [subjects, selectedSubjectId]
  );

  // Activities and student grades for the active subject
  const subjectActivitiesWithGrades = useMemo(() => {
    if (!activeSubject) return [];

    const subjectActs = activities.filter((a) => a.subject_id === activeSubject.id);

    return subjectActs.map((act) => {
      const studentSub = submissions.find(
        (s) => s.activity_id === act.id && s.student_id === currentStudent.id
      );
      const grade = studentSub
        ? grades.find((g) => g.submission_id === studentSub.id)
        : null;

      return {
        activity: act,
        submission: studentSub,
        grade,
        hasGrade: !!grade,
        score: grade ? grade.score : null,
      };
    });
  }, [activeSubject, activities, submissions, grades, currentStudent.id]);

  // Graded activities only
  const existingGradedItems = useMemo(
    () => subjectActivitiesWithGrades.filter((item) => item.hasGrade && item.score !== null),
    [subjectActivitiesWithGrades]
  );

  // Current partial average (promedio acumulado de lo evaluado)
  const currentPartialAverage = useMemo(() => {
    if (existingGradedItems.length === 0) return null;
    const sum = existingGradedItems.reduce((acc, curr) => acc + (curr.score || 0), 0);
    return parseFloat((sum / existingGradedItems.length).toFixed(2));
  }, [existingGradedItems]);

  // -------------------------------------------------------------
  // CALCULATIONS: "¿SI SACO ESTO, EN CUÁNTO ME QUEDA LA MATERIA?"
  // -------------------------------------------------------------
  const whatIfCalculation = useMemo(() => {
    const totalRemainingWeight = projectedWeight;
    const completedWeight = 100 - totalRemainingWeight;
    const validProjected = Math.min(Math.max(projectedScore, 1.0), 5.0);

    if (existingGradedItems.length === 0) {
      // Sin notas previas: la materia se basa 100% en la nota simulada
      const finalScore = validProjected;
      return {
        completedWeight: 0,
        remainingWeight: 100,
        completedAverage: null,
        completedContribution: 0,
        projectedContribution: validProjected,
        finalScore: parseFloat(finalScore.toFixed(2)),
        status:
          finalScore >= 4.6
            ? 'superior'
            : finalScore >= 4.0
            ? 'alto'
            : finalScore >= MINIMUM_PASSING_GPA
            ? 'basico'
            : 'bajo',
        passed: finalScore >= MINIMUM_PASSING_GPA,
      };
    }

    const weightPerExisting = completedWeight / existingGradedItems.length;
    const completedContribution = existingGradedItems.reduce(
      (sum, item) => sum + (item.score || 0) * (weightPerExisting / 100),
      0
    );

    const projectedContribution = validProjected * (totalRemainingWeight / 100);
    const finalScore = completedContribution + projectedContribution;
    const roundedFinal = parseFloat(finalScore.toFixed(2));

    const status: 'superior' | 'alto' | 'basico' | 'bajo' =
      roundedFinal >= 4.6
        ? 'superior'
        : roundedFinal >= 4.0
        ? 'alto'
        : roundedFinal >= MINIMUM_PASSING_GPA
        ? 'basico'
        : 'bajo';

    return {
      completedWeight,
      remainingWeight: totalRemainingWeight,
      completedAverage: currentPartialAverage,
      completedContribution: parseFloat(completedContribution.toFixed(2)),
      projectedContribution: parseFloat(projectedContribution.toFixed(2)),
      finalScore: roundedFinal,
      status,
      passed: roundedFinal >= MINIMUM_PASSING_GPA,
      weightPerExisting: parseFloat(weightPerExisting.toFixed(1)),
    };
  }, [existingGradedItems, projectedWeight, projectedScore, currentPartialAverage]);

  // Matrix of quick what-if scenarios (¿En cuánto me queda si saco 2.0, 3.0, 3.5, 4.0, 4.5, 5.0?)
  const quickScenarios = useMemo(() => {
    const scoresToTest = [2.0, 3.0, 3.2, 3.5, 3.8, 4.0, 4.5, 5.0];
    const totalRemainingWeight = projectedWeight;
    const completedWeight = 100 - totalRemainingWeight;

    return scoresToTest.map((testScore) => {
      let finalVal: number;
      if (existingGradedItems.length === 0) {
        finalVal = testScore;
      } else {
        const weightPerExisting = completedWeight / existingGradedItems.length;
        const compPart = existingGradedItems.reduce(
          (sum, item) => sum + (item.score || 0) * (weightPerExisting / 100),
          0
        );
        const projPart = testScore * (totalRemainingWeight / 100);
        finalVal = compPart + projPart;
      }
      const rounded = parseFloat(finalVal.toFixed(2));
      return {
        testScore,
        finalScore: rounded,
        passed: rounded >= MINIMUM_PASSING_GPA,
        isTargetOrHigher: rounded >= targetScore,
      };
    });
  }, [projectedWeight, existingGradedItems, targetScore]);

  // -------------------------------------------------------------
  // REVERSE SOLVER: "¿CUÁNTO NECESITO PARA PASAR CON X NOTA?"
  // -------------------------------------------------------------
  const neededScoreCalculation = useMemo(() => {
    const totalRemainingWeight = projectedWeight;
    const completedWeight = 100 - totalRemainingWeight;

    if (existingGradedItems.length === 0) {
      return {
        neededScore: targetScore,
        maxPossibleAverage: 5.0,
        minPossibleAverage: 1.0,
        status: 'achievable' as const,
      };
    }

    const weightPerExisting = completedWeight / existingGradedItems.length;
    const existingSumWeighted = existingGradedItems.reduce(
      (sum, item) => sum + (item.score || 0) * weightPerExisting,
      0
    );

    const needed = (targetScore * 100 - existingSumWeighted) / totalRemainingWeight;
    const roundedNeeded = parseFloat(needed.toFixed(2));

    const maxPossible = parseFloat(
      ((existingSumWeighted + 5.0 * totalRemainingWeight) / 100).toFixed(2)
    );
    const minPossible = parseFloat(
      ((existingSumWeighted + 1.0 * totalRemainingWeight) / 100).toFixed(2)
    );

    let status: 'already_secured' | 'achievable' | 'impossible';
    if (roundedNeeded <= 1.0) {
      status = 'already_secured';
    } else if (roundedNeeded > 5.0) {
      status = 'impossible';
    } else {
      status = 'achievable';
    }

    return {
      neededScore: roundedNeeded,
      maxPossibleAverage: maxPossible,
      minPossibleAverage: minPossible,
      status,
    };
  }, [existingGradedItems, targetScore, projectedWeight]);

  // -------------------------------------------------------------
  // HANDLERS FOR CARGAR NOTAS
  // -------------------------------------------------------------
  const handleLoadSingleGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject) return;

    if (role === 'student') {
      showToast('Función bloqueada: Los estudiantes no tienen permisos para cargar actividades o notas.', 'error');
      return;
    }

    loadStudentGrade({
      studentId: currentStudent.id,
      subjectId: activeSubject.id,
      activityTitle: singleTitle.trim() || 'Evaluación Cargada',
      score: singleScore,
      feedback: singleFeedback,
    });

    setIsLoadModalOpen(false);
    // Reset form
    setSingleTitle('Taller de Refuerzo');
    setSingleScore(4.0);
  };

  const handleLoadBatchGrades = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject) return;

    if (role === 'student') {
      showToast('Función bloqueada: Los estudiantes no tienen permisos para cargar actividades o notas.', 'error');
      return;
    }

    const validItems = batchRows.filter((r) => r.title.trim().length > 0);
    if (validItems.length === 0) return;

    batchLoadStudentGrades(activeSubject.id, validItems, currentStudent.id);
    setIsLoadModalOpen(false);
  };

  const handleAddBatchRow = () => {
    setBatchRows((prev) => [
      ...prev,
      { title: `Evaluación ${prev.length + 1}`, score: 4.0 },
    ]);
  };

  const handleRemoveBatchRow = (index: number) => {
    setBatchRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleDeleteLoadedGrade = (gradeId: string) => {
    if (confirm('¿Deseas eliminar esta calificación cargada en la materia?')) {
      deleteStudentGrade(gradeId);
    }
  };

  // -------------------------------------------------------------
  // CUSTOM EVALUATIONS SANDBOX (Free mode)
  // -------------------------------------------------------------
  const [customEvaluations, setCustomEvaluations] = useState<CustomEvaluation[]>([
    { id: '1', name: 'Taller 1: Análisis y Ejercicios', score: 3.8, weight: 25, isTarget: false },
    { id: '2', name: 'Quiz Teórico / Laboratorio', score: 4.2, weight: 25, isTarget: false },
    { id: '3', name: 'Examen Parcial 1', score: 3.5, weight: 25, isTarget: false },
    { id: '4', name: 'Examen Final / Próximo Examen', score: 4.0, weight: 25, isTarget: true },
  ]);

  const [customTarget, setCustomTarget] = useState<number>(4.0);

  const customTotalWeight = useMemo(
    () => customEvaluations.reduce((sum, item) => sum + item.weight, 0),
    [customEvaluations]
  );

  const customTargetItem = useMemo(
    () => customEvaluations.find((e) => e.isTarget) || customEvaluations[customEvaluations.length - 1],
    [customEvaluations]
  );

  const customCalculation = useMemo(() => {
    if (!customTargetItem) return null;

    const otherItems = customEvaluations.filter((e) => e.id !== customTargetItem.id);
    const otherWeightedSum = otherItems.reduce((sum, e) => sum + e.score * e.weight, 0);
    const targetWeight = customTargetItem.weight;

    if (targetWeight <= 0) return null;

    const needed = (customTarget * 100 - otherWeightedSum) / targetWeight;
    const roundedNeeded = parseFloat(needed.toFixed(2));
    const maxAvg = parseFloat(((otherWeightedSum + 5.0 * targetWeight) / 100).toFixed(2));
    const minAvg = parseFloat(((otherWeightedSum + 1.0 * targetWeight) / 100).toFixed(2));

    return {
      neededScore: roundedNeeded,
      maxPossibleAverage: maxAvg,
      minPossibleAverage: minAvg,
      status: roundedNeeded <= 1.0 ? 'already_secured' : roundedNeeded > 5.0 ? 'impossible' : 'achievable',
    };
  }, [customEvaluations, customTargetItem, customTarget]);

  // -------------------------------------------------------------
  // ANNUAL GPA SIMULATION DATA
  // -------------------------------------------------------------
  const [simulatedSubjectAverages, setSimulatedSubjectAverages] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    subjects.forEach((subj) => {
      const subjActs = activities.filter((a) => a.subject_id === subj.id);
      const studentSubs = submissions.filter(
        (s) => s.student_id === currentStudent.id && subjActs.some((a) => a.id === s.activity_id)
      );
      const subjGrades = grades.filter((g) => studentSubs.some((s) => s.id === g.submission_id));
      if (subjGrades.length > 0) {
        const avg = subjGrades.reduce((sum, g) => sum + g.score, 0) / subjGrades.length;
        initial[subj.id] = parseFloat(avg.toFixed(1));
      } else {
        initial[subj.id] = 3.5;
      }
    });
    return initial;
  });

  const simulatedAnnualGpa = useMemo(() => {
    const scores = Object.values(simulatedSubjectAverages) as number[];
    if (scores.length === 0) return 0;
    const sum = scores.reduce((a: number, b: number) => a + b, 0);
    return parseFloat((sum / scores.length).toFixed(2));
  }, [simulatedSubjectAverages]);

  const simulatedStatusInfo = useMemo(
    () => getAcademicPerformanceStatus(simulatedAnnualGpa),
    [simulatedAnnualGpa]
  );

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* ------------------------------------------------------------- */}
      {/* HEADER & CONTEXT BAR                                          */}
      {/* ------------------------------------------------------------- */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
            <span className="font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 flex items-center gap-1.5">
              <Calculator className="w-4 h-4" />
              <span>Simulador Académico de Calificaciones</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Escala Nacional 1.0 - 5.0</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400">
              Aprobatorio: {MINIMUM_PASSING_GPA.toFixed(1)}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
            Calculadora de Notas & Promedios
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-1 max-w-2xl">
            Responde de inmediato a la pregunta estudiantil: <strong className="text-slate-700 [html[data-theme=dark]_&]:text-slate-200">"¿Si saco esto, en cuánto me queda la materia?"</strong> y carga tus notas directamente por asignatura.
          </p>
        </div>

        {/* Action Controls & Student Switcher */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Prominent Cargar Notas CTA button in top bar */}
          <button
            type="button"
            onClick={() => setIsLoadModalOpen(true)}
            className="px-4 py-2.5 rounded-2xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 transition-all cursor-pointer flex items-center gap-2"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Cargar Notas</span>
          </button>

          {students.length > 1 && (
            <div className="flex items-center gap-1.5 bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/80 p-1 rounded-2xl border border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 px-2">Estudiante:</span>
              <select
                aria-label="Seleccionar estudiante para simulación"
                value={currentStudent.id}
                onChange={(e) => setCurrentStudentId(e.target.value)}
                className="text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-200 bg-white [html[data-theme=dark]_&]:bg-slate-800 px-2.5 py-1 rounded-xl border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700 focus:outline-hidden cursor-pointer"
              >
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} {st.identification_number ? `(${st.identification_number})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {onBackToGrades && (
            <button
              type="button"
              onClick={onBackToGrades}
              className="px-3.5 py-2.5 rounded-2xl text-xs font-bold bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span>Ver Boletín</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* NAVIGATION TABS                                               */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 p-1.5 rounded-2xl bg-slate-100 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveMode('what_if')}
          className={`w-full px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 min-h-[44px] text-center ${
            activeMode === 'what_if'
              ? 'bg-white [html[data-theme=dark]_&]:bg-slate-800 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 shadow-xs ring-1 ring-black/5 [html[data-theme=dark]_&]:ring-white/10 font-extrabold'
              : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0 text-amber-500" />
          <span className="truncate">¿Si saco esto, en cuánto queda?</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMode('target_needed')}
          className={`w-full px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 min-h-[44px] text-center ${
            activeMode === 'target_needed'
              ? 'bg-white [html[data-theme=dark]_&]:bg-slate-800 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 shadow-xs ring-1 ring-black/5 [html[data-theme=dark]_&]:ring-white/10 font-extrabold'
              : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
          }`}
        >
          <Target className="w-4 h-4 shrink-0" />
          <span className="truncate">¿Cuánto necesito para pasar?</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMode('custom')}
          className={`w-full px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 min-h-[44px] text-center ${
            activeMode === 'custom'
              ? 'bg-white [html[data-theme=dark]_&]:bg-slate-800 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 shadow-xs ring-1 ring-black/5 [html[data-theme=dark]_&]:ring-white/10 font-extrabold'
              : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
          }`}
        >
          <Sliders className="w-4 h-4 shrink-0" />
          <span className="truncate">Ponderaciones Libres</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMode('gpa')}
          className={`w-full px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 min-h-[44px] text-center ${
            activeMode === 'gpa'
              ? 'bg-white [html[data-theme=dark]_&]:bg-slate-800 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 shadow-xs ring-1 ring-black/5 [html[data-theme=dark]_&]:ring-white/10 font-extrabold'
              : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
          }`}
        >
          <TrendingUp className="w-4 h-4 shrink-0" />
          <span className="truncate">Promedio Anual (GPA)</span>
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* SUBJECT SELECTOR STRIP (Common for modes 1 & 2)                */}
      {/* ------------------------------------------------------------- */}
      {(activeMode === 'what_if' || activeMode === 'target_needed') && (
        <div className="p-4 sm:p-5 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400">
                <BookOpen className="w-4 h-4" />
              </span>
              <span className="text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
                Selecciona la Asignatura a Simular:
              </span>
            </div>

            {(role === 'teacher' || role === 'admin') && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsLoadModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:hover:bg-indigo-900 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Cargar Nota en {activeSubject?.name}</span>
                </button>
              </div>
            )}
          </div>

          {/* Subject Selector Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {subjects.map((subj) => {
              const isSelected = subj.id === selectedSubjectId;
              const subjActs = activities.filter((a) => a.subject_id === subj.id);
              const subjSubs = submissions.filter(
                (s) => s.student_id === currentStudent.id && subjActs.some((a) => a.id === s.activity_id)
              );
              const subjGradesList = grades.filter((g) => subjSubs.some((s) => s.id === g.submission_id));
              const gradedCount = subjGradesList.length;
              const avg =
                gradedCount > 0
                  ? (subjGradesList.reduce((acc, g) => acc + g.score, 0) / gradedCount).toFixed(1)
                  : null;

              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(subj.id)}
                  className={`p-3 rounded-2xl text-left border transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/50 [html[data-theme=dark]_&]:bg-indigo-950/40 [html[data-theme=dark]_&]:border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                      : 'border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 hover:border-slate-300 [html[data-theme=dark]_&]:hover:border-slate-700 bg-slate-50/50 [html[data-theme=dark]_&]:bg-slate-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: subj.color || '#6366f1' }}
                    />
                    <span className="text-[10px] font-bold text-slate-400">
                      {gradedCount > 0 ? `${avg} (${gradedCount})` : 'Sin notas'}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-bold truncate block ${
                      isSelected
                        ? 'text-indigo-950 [html[data-theme=dark]_&]:text-white font-["Outfit"]'
                        : 'text-slate-700 [html[data-theme=dark]_&]:text-slate-300'
                    }`}
                  >
                    {subj.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODE 1 (STAR FEATURE): "¿SI SACO ESTO, EN CUÁNTO ME QUEDA LA MATERIA?" */}
      {/* ============================================================= */}
      {activeMode === 'what_if' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column (7 cols): Configuration & Current Loaded Grades */}
            <div className="lg:col-span-7 space-y-6">
              {/* PRIMARY QUESTION CARD: ¿SI SACO ESTA NOTA...? */}
              <div className="p-5 sm:p-6 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-2xl bg-amber-500/10 text-amber-600 [html[data-theme=dark]_&]:text-amber-400">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                        "¿Si saco esto en la próxima evaluación?"
                      </h3>
                      <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                        Proyectando para la materia: <strong className="text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400">{activeSubject?.name}</strong>
                      </p>
                    </div>
                  </div>

                  {/* Big Number Input for Simulated Grade */}
                  <div className="flex items-center gap-2 bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 px-3 py-1.5 rounded-2xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700">
                    <span className="text-[11px] font-bold text-slate-400">Si saco:</span>
                    <input
                      type="number"
                      min="1.0"
                      max="5.0"
                      step="0.1"
                      value={projectedScore}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (!isNaN(val)) setProjectedScore(Math.min(Math.max(val, 1.0), 5.0));
                      }}
                      className="w-16 text-center text-xl font-black font-['Outfit'] text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 bg-transparent focus:outline-hidden"
                    />
                    <span className="text-xs font-semibold text-slate-400">/ 5.0</span>
                  </div>
                </div>

                {/* Quick Grade Tap Buttons */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 block">
                    Toca una nota para simular al instante:
                  </span>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                    {[
                      { val: 1.0, label: '1.0' },
                      { val: 2.0, label: '2.0' },
                      { val: 3.0, label: '3.0' },
                      { val: 3.2, label: '3.2 (Mín)' },
                      { val: 3.5, label: '3.5' },
                      { val: 3.8, label: '3.8' },
                      { val: 4.0, label: '4.0 (Meta)' },
                      { val: 5.0, label: '5.0 (Max)' },
                    ].map((item) => (
                      <button
                        key={item.val}
                        type="button"
                        onClick={() => setProjectedScore(item.val)}
                        className={`py-2 px-1 rounded-xl text-xs font-black transition-all cursor-pointer text-center ${
                          projectedScore === item.val
                            ? 'bg-indigo-600 text-white shadow-xs scale-102'
                            : 'bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 text-slate-700 [html[data-theme=dark]_&]:text-slate-300'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Slider for projected score */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Ajuste con deslizador:</span>
                    <span className="font-mono font-black text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400">
                      {projectedScore.toFixed(1)} / 5.0
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1.0"
                    max="5.0"
                    step="0.1"
                    value={projectedScore}
                    onChange={(e) => setProjectedScore(parseFloat(e.target.value))}
                    className="w-full h-2.5 bg-slate-200 [html[data-theme=dark]_&]:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                    <span>1.0 (Mínimo)</span>
                    <span className="text-amber-500 font-bold">3.2 (Aprobado)</span>
                    <span className="text-indigo-500 font-bold">4.0 (Alto)</span>
                    <span className="text-emerald-500 font-bold">5.0 (Máximo)</span>
                  </div>
                </div>

                {/* Evaluation Details & Weight */}
                <div className="p-4 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60 border border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 block mb-1">
                        Nombre de la Evaluación Proyectada:
                      </label>
                      <input
                        type="text"
                        value={projectedTitle}
                        onChange={(e) => setProjectedTitle(e.target.value)}
                        placeholder="Ej. Examen Final / Parcial 2"
                        className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-slate-800 [html[data-theme=dark]_&]:text-slate-200 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                          Ponderación de esta evaluación:
                        </label>
                        <span className="text-xs font-bold text-amber-600 [html[data-theme=dark]_&]:text-amber-400">
                          {projectedWeight}% del periodo
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {[15, 20, 25, 30, 40, 50].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setProjectedWeight(w)}
                            className={`flex-1 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                              projectedWeight === w
                                ? 'bg-amber-600 text-white'
                                : 'bg-white [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-200'
                            }`}
                          >
                            {w}%
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* CURRENT LOADED GRADES IN THIS SUBJECT */}
              <div className="p-5 sm:p-6 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-500" />
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                        Notas Cargadas en {activeSubject?.name}
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        {existingGradedItems.length} evaluaciones registradas en el sistema
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsLoadModalOpen(true)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 [html[data-theme=dark]_&]:bg-indigo-950/80 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Cargar Otra Nota</span>
                    </button>
                  </div>
                </div>

                {existingGradedItems.length === 0 ? (
                  <div className="py-8 text-center space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/50 flex items-center justify-center text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400">
                      <FileSpreadsheet className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
                        No hay notas cargadas todavía en {activeSubject?.name}
                      </p>
                      <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                        Puedes cargar tus notas de talleres, quices y parciales para simular tu promedio exacto.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsLoadModalOpen(true)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer transition-all inline-flex items-center gap-1.5 shadow-sm"
                    >
                      <UploadCloud className="w-4 h-4" />
                      <span>Cargar Notas en {activeSubject?.name}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {existingGradedItems.map((item, idx) => {
                      const weightText = whatIfCalculation.weightPerExisting
                        ? `${whatIfCalculation.weightPerExisting}%`
                        : `${(100 - projectedWeight) / existingGradedItems.length}%`;

                      return (
                        <div
                          key={item.activity.id}
                          className="p-3 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60 border border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 truncate block">
                              {idx + 1}. {item.activity.title}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Ponderación estimada: {weightText} del periodo
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="text-right shrink-0">
                              <span
                                className={`text-sm font-black font-['Outfit'] ${
                                  (item.score || 0) >= 4.0
                                    ? 'text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400'
                                    : (item.score || 0) >= 3.2
                                    ? 'text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400'
                                    : 'text-rose-600 [html[data-theme=dark]_&]:text-rose-400'
                                }`}
                              >
                                {item.score?.toFixed(1)}
                              </span>
                              <span className="text-[10px] text-slate-400"> / 5.0</span>
                            </div>

                            {/* Delete loaded grade button */}
                            {item.grade && (
                              <button
                                type="button"
                                title="Eliminar nota"
                                onClick={() => handleDeleteLoadedGrade(item.grade!.id)}
                                className="p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 [html[data-theme=dark]_&]:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {/* Pending Projected Item */}
                    <div className="p-3 rounded-2xl border border-dashed border-indigo-300 [html[data-theme=dark]_&]:border-indigo-800/80 bg-indigo-50/40 [html[data-theme=dark]_&]:bg-indigo-950/20 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
                        <div>
                          <span className="font-bold text-indigo-900 [html[data-theme=dark]_&]:text-indigo-200 block">
                            {projectedTitle} (Simulación)
                          </span>
                          <span className="text-[10px] text-indigo-700/80 [html[data-theme=dark]_&]:text-indigo-400">
                            Ponderación: {projectedWeight}% restante
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-sm font-black text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 font-['Outfit']">
                          {projectedScore.toFixed(1)}
                        </span>
                        <span className="text-[10px] text-slate-400"> / 5.0</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column (5 cols): THE BIG DEFINITE ANSWER CARD */}
            <div className="lg:col-span-5 space-y-6">
              {/* THE DEFINITE RESULT CARD: "EN CUÁNTO TE QUEDA LA MATERIA" */}
              <div
                className={`p-6 sm:p-7 rounded-3xl border shadow-lg relative overflow-hidden transition-all ${
                  whatIfCalculation.passed
                    ? 'bg-gradient-to-br from-emerald-500/10 via-white to-indigo-500/10 border-emerald-200 [html[data-theme=dark]_&]:from-emerald-950/40 [html[data-theme=dark]_&]:via-slate-900 [html[data-theme=dark]_&]:to-indigo-950/30 [html[data-theme=dark]_&]:border-emerald-800'
                    : 'bg-gradient-to-br from-rose-500/10 via-white to-amber-500/10 border-rose-200 [html[data-theme=dark]_&]:from-rose-950/40 [html[data-theme=dark]_&]:via-slate-900 [html[data-theme=dark]_&]:to-amber-950/30 [html[data-theme=dark]_&]:border-rose-800'
                }`}
              >
                {/* Kicker header */}
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="font-bold tracking-wider uppercase text-[10px] flex items-center gap-1.5 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300">
                    <Calculator className="w-3.5 h-3.5" />
                    <span>Respuesta al Estudiante</span>
                  </span>
                  <span className="font-semibold text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                    {activeSubject?.name}
                  </span>
                </div>

                <div className="space-y-4">
                  <div>
                    <span className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 block font-medium">
                      Si sacas <strong className="text-slate-800 [html[data-theme=dark]_&]:text-white font-bold">{projectedScore.toFixed(1)}</strong> en tu próxima evaluación ({projectedWeight}%):
                    </span>
                    <h4 className="text-sm font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mt-1">
                      Tu materia te queda definitiva en:
                    </h4>
                  </div>

                  {/* Giant Score Display */}
                  <div className="flex items-baseline gap-3 py-1">
                    <span
                      className={`text-5xl sm:text-6xl font-black tracking-tight font-['Outfit'] ${
                        whatIfCalculation.status === 'superior'
                          ? 'text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400'
                          : whatIfCalculation.status === 'alto'
                          ? 'text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400'
                          : whatIfCalculation.status === 'basico'
                          ? 'text-blue-600 [html[data-theme=dark]_&]:text-blue-400'
                          : 'text-rose-600 [html[data-theme=dark]_&]:text-rose-400'
                      }`}
                    >
                      {whatIfCalculation.finalScore.toFixed(2)}
                    </span>
                    <span className="text-base font-bold text-slate-400">/ 5.0</span>
                  </div>

                  {/* Colombian Academic Badge */}
                  <div
                    className={`p-3 rounded-2xl flex items-center gap-2.5 text-xs font-bold ${
                      whatIfCalculation.status === 'superior'
                        ? 'bg-emerald-100 text-emerald-800 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-300'
                        : whatIfCalculation.status === 'alto'
                        ? 'bg-indigo-100 text-indigo-800 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300'
                        : whatIfCalculation.status === 'basico'
                        ? 'bg-blue-100 text-blue-800 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-300'
                        : 'bg-rose-100 text-rose-800 [html[data-theme=dark]_&]:bg-rose-950/80 [html[data-theme=dark]_&]:text-rose-300'
                    }`}
                  >
                    {whatIfCalculation.passed ? (
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-5 h-5 shrink-0" />
                    )}
                    <div>
                      <span className="block">
                        {whatIfCalculation.status === 'superior'
                          ? '🌟 DESEMPEÑO SUPERIOR (¡Sobresaliente!)'
                          : whatIfCalculation.status === 'alto'
                          ? '🎯 DESEMPEÑO ALTO (Materia Aprobada con Honores)'
                          : whatIfCalculation.status === 'basico'
                          ? '✅ DESEMPEÑO BÁSICO (Materia Aprobada)'
                          : '⚠️ DESEMPEÑO BAJO (Materia Reprobada - En Riesgo)'}
                      </span>
                      <span className="text-[10px] font-normal opacity-90 block">
                        {whatIfCalculation.passed
                          ? `Superas el límite aprobatorio institucional de ${MINIMUM_PASSING_GPA.toFixed(1)}.`
                          : `Quedas por debajo de ${MINIMUM_PASSING_GPA.toFixed(1)}. Requieres sacar una nota más alta.`}
                      </span>
                    </div>
                  </div>

                  {/* Detailed Math Breakdown */}
                  <div className="p-3.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-slate-800/80 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 space-y-2 text-xs">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Desglose Matemático Ponderado:
                    </span>
                    <div className="flex items-center justify-between text-slate-600 [html[data-theme=dark]_&]:text-slate-300">
                      <span>Notas previas ({whatIfCalculation.completedWeight}%):</span>
                      <strong className="font-mono">
                        {whatIfCalculation.completedContribution.toFixed(2)} pts
                      </strong>
                    </div>
                    <div className="flex items-center justify-between text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400">
                      <span>Próxima nota ({whatIfCalculation.remainingWeight}% con {projectedScore.toFixed(1)}):</span>
                      <strong className="font-mono">
                        +{whatIfCalculation.projectedContribution.toFixed(2)} pts
                      </strong>
                    </div>
                    <div className="pt-2 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-700 flex items-center justify-between font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                      <span>Total Definitivo:</span>
                      <strong className="text-base font-black font-['Outfit']">
                        {whatIfCalculation.finalScore.toFixed(2)} / 5.0
                      </strong>
                    </div>
                  </div>

                  {/* Quick Toggle to Reverse solver */}
                  <button
                    type="button"
                    onClick={() => setActiveMode('target_needed')}
                    className="w-full py-2.5 px-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span>¿Quieres saber cuánto necesitas sacar para pasar con 4.0?</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* MATRIX OF SCENARIOS: "¿Y SI SACO OTRA NOTA?" */}
              <div className="p-5 sm:p-6 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-indigo-500" />
                    <span>Tabla de Escenarios: "¿Y si saco otra nota?"</span>
                  </h4>
                  <span className="text-[10px] text-slate-400">Toca para probar</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {quickScenarios.map((sc) => (
                    <button
                      key={sc.testScore}
                      type="button"
                      onClick={() => setProjectedScore(sc.testScore)}
                      className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                        projectedScore === sc.testScore
                          ? 'border-indigo-600 bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/60 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60 hover:border-slate-300'
                      }`}
                    >
                      <span className="text-[10px] text-slate-400 block">Si sacas</span>
                      <strong className="text-xs font-black text-slate-800 [html[data-theme=dark]_&]:text-slate-100">
                        {sc.testScore.toFixed(1)}
                      </strong>
                      <span className="text-[10px] text-slate-400 block mt-1">Te queda en:</span>
                      <span
                        className={`text-xs font-black font-['Outfit'] block ${
                          sc.passed
                            ? 'text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400'
                            : 'text-rose-600 [html[data-theme=dark]_&]:text-rose-400'
                        }`}
                      >
                        {sc.finalScore.toFixed(2)}
                      </span>
                      <span
                        className={`text-[9px] font-bold block ${
                          sc.passed ? 'text-emerald-500' : 'text-rose-500'
                        }`}
                      >
                        {sc.passed ? '✓ Pasa' : '✗ Reprueba'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODE 2: ¿CUÁNTO NECESITO PARA PASAR CON X NOTA? (TARGET)       */}
      {/* ============================================================= */}
      {activeMode === 'target_needed' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column (7 cols): Target Configuration */}
            <div className="lg:col-span-7 space-y-6">
              <div className="p-5 sm:p-6 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400">
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                        ¿Con qué nota deseas pasar {activeSubject?.name}?
                      </h3>
                      <p className="text-xs text-slate-400">
                        Selecciona o ajusta tu promedio final objetivo
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-2xl font-black text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 font-['Outfit']">
                      {targetScore.toFixed(1)}
                    </span>
                    <span className="text-xs text-slate-400 font-normal"> / 5.0</span>
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { val: 3.2, label: '3.2 Mínimo', desc: 'Aprobatorio' },
                    { val: 3.5, label: '3.5 Seguro', desc: 'Básico' },
                    { val: 4.0, label: '4.0 Meta', desc: 'Destacado ⭐' },
                    { val: 4.5, label: '4.5 Superior', desc: 'Sobresaliente' },
                    { val: 5.0, label: '5.0 Máximo', desc: 'Excelencia' },
                  ].map((preset) => (
                    <button
                      key={preset.val}
                      type="button"
                      onClick={() => setTargetScore(preset.val)}
                      className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        targetScore === preset.val
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                          : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 hover:border-slate-300'
                      }`}
                    >
                      <span className="block text-xs font-extrabold">{preset.label}</span>
                      <span
                        className={`text-[10px] block truncate ${
                          targetScore === preset.val ? 'text-indigo-100' : 'text-slate-400'
                        }`}
                      >
                        {preset.desc}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Fine tuning slider */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Ajuste fino de nota meta:</span>
                    <span className="font-mono font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-200">
                      {targetScore.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1.0"
                    max="5.0"
                    step="0.1"
                    value={targetScore}
                    onChange={(e) => setTargetScore(parseFloat(e.target.value))}
                    className="w-full h-2 bg-slate-200 [html[data-theme=dark]_&]:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>
              </div>

              {/* Ponderación del Examen Pendiente */}
              <div className="p-5 sm:p-6 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs space-y-4">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-amber-50 [html[data-theme=dark]_&]:bg-amber-950/80 text-amber-600 [html[data-theme=dark]_&]:text-amber-400">
                    <Percent className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                      Ponderación de la Evaluación Pendiente
                    </h3>
                    <p className="text-xs text-slate-400">
                      ¿Qué porcentaje del periodo representa el examen?
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="10"
                    max="60"
                    step="5"
                    value={projectedWeight}
                    onChange={(e) => setProjectedWeight(parseInt(e.target.value, 10))}
                    className="flex-1 h-2 bg-slate-200 [html[data-theme=dark]_&]:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-600"
                  />
                  <span className="text-xs font-mono font-bold text-slate-600 [html[data-theme=dark]_&]:text-slate-300 w-9 text-right">
                    {projectedWeight}%
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column (5 cols): Reverse Solver Result */}
            <div className="lg:col-span-5 space-y-6">
              <div
                className={`p-6 sm:p-7 rounded-3xl border shadow-md relative overflow-hidden transition-all ${
                  neededScoreCalculation.status === 'already_secured'
                    ? 'bg-emerald-50/80 border-emerald-200 [html[data-theme=dark]_&]:bg-emerald-950/30 [html[data-theme=dark]_&]:border-emerald-800'
                    : neededScoreCalculation.status === 'impossible'
                    ? 'bg-rose-50/80 border-rose-200 [html[data-theme=dark]_&]:bg-rose-950/30 [html[data-theme=dark]_&]:border-rose-800'
                    : 'bg-indigo-50/80 border-indigo-200 [html[data-theme=dark]_&]:bg-indigo-950/30 [html[data-theme=dark]_&]:border-indigo-800'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                  <span className="font-bold tracking-wide uppercase text-[10px] text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300">
                    Cálculo Inverso de Calificación
                  </span>
                  <span>Meta: {targetScore.toFixed(1)}</span>
                </div>

                {neededScoreCalculation.status === 'already_secured' ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-emerald-700 [html[data-theme=dark]_&]:text-emerald-400">
                      <CheckCircle2 className="w-6 h-6 shrink-0" />
                      <h4 className="text-lg font-black font-['Outfit']">¡Meta ya Asegurada!</h4>
                    </div>
                    <p className="text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-300">
                      Con tus notas previas ya has asegurado esta nota. Incluso con 1.0 en el examen tu promedio garantizado será de:
                    </p>
                    <div className="p-3 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-slate-800/80 border border-emerald-200 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">Mínimo Garantizado:</span>
                      <span className="text-xl font-black text-emerald-600 font-['Outfit']">
                        {neededScoreCalculation.minPossibleAverage.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ) : neededScoreCalculation.status === 'impossible' ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-rose-700 [html[data-theme=dark]_&]:text-rose-400">
                      <AlertCircle className="w-6 h-6 shrink-0" />
                      <h4 className="text-lg font-black font-['Outfit']">Inalcanzable con este peso</h4>
                    </div>
                    <p className="text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-300">
                      Requerirías sacar un <strong>{neededScoreCalculation.neededScore.toFixed(1)}</strong> (superior al máximo de 5.0).
                    </p>
                    <div className="p-3 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-slate-800/80 border border-rose-200 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">Máximo Posible con un 5.0:</span>
                      <span className="text-xl font-black text-rose-600 font-['Outfit']">
                        {neededScoreCalculation.maxPossibleAverage.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <span className="text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-300 block font-medium">
                      Para pasar {activeSubject?.name} con <strong>{targetScore.toFixed(1)}</strong>, necesitas sacarte:
                    </span>
                    <div className="flex items-baseline gap-2 py-1">
                      <span className="text-5xl font-black text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 tracking-tight font-['Outfit']">
                        {neededScoreCalculation.neededScore.toFixed(1)}
                      </span>
                      <span className="text-sm font-semibold text-slate-400">/ 5.0</span>
                    </div>

                    <div className="p-3 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-slate-800/80 border border-indigo-200 flex items-center justify-between text-xs">
                      <span className="text-slate-500">Exigencia del examen:</span>
                      <span
                        className={`font-black ${
                          neededScoreCalculation.neededScore <= 3.2
                            ? 'text-emerald-600'
                            : neededScoreCalculation.neededScore <= 4.0
                            ? 'text-indigo-600'
                            : 'text-amber-600'
                        }`}
                      >
                        {neededScoreCalculation.neededScore <= 3.2
                          ? 'Accesible (¡Muy alcanzable!)'
                          : neededScoreCalculation.neededScore <= 4.0
                          ? 'Moderada (Requiere preparación)'
                          : 'Exigente (Requiere estudio dedicado)'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODE 3: PONDERACIONES LIBRES (SANDBOX)                         */}
      {/* ============================================================= */}
      {activeMode === 'custom' && (
        <div className="space-y-6">
          <div className="p-5 sm:p-6 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                  Tabla de Evaluaciones Personalizadas
                </h3>
                <p className="text-xs text-slate-400">
                  Agrega y edita notas y porcentajes libremente para calcular tu promedio o simular el próximo examen.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = Date.now().toString();
                    setCustomEvaluations((prev) => [
                      ...prev,
                      { id, name: `Evaluación ${prev.length + 1}`, score: 3.5, weight: 20, isTarget: false },
                    ]);
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 [html[data-theme=dark]_&]:bg-indigo-950/80 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Evaluación</span>
                </button>
              </div>
            </div>

            {/* Custom rows list */}
            <div className="space-y-2.5">
              {customEvaluations.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    item.isTarget
                      ? 'bg-amber-50/60 [html[data-theme=dark]_&]:bg-amber-950/30 border-amber-300 [html[data-theme=dark]_&]:border-amber-800'
                      : 'bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/40 border-slate-200 [html[data-theme=dark]_&]:border-slate-800'
                  }`}
                >
                  <div className="flex-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCustomEvaluations((prev) =>
                          prev.map((e) => ({ ...e, isTarget: e.id === item.id }))
                        );
                      }}
                      className={`px-2.5 py-1 rounded-xl text-[10px] font-black cursor-pointer shrink-0 transition-colors ${
                        item.isTarget
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-400'
                      }`}
                    >
                      {item.isTarget ? '★ PRÓXIMO EXAMEN' : 'Nota Asentada'}
                    </button>

                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomEvaluations((prev) =>
                          prev.map((ev) => (ev.id === item.id ? { ...ev, name: val } : ev))
                        );
                      }}
                      className="text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-slate-800 [html[data-theme=dark]_&]:text-slate-200 w-full max-w-xs focus:outline-hidden"
                    />
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-400">Peso:</span>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={item.weight}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10) || 0;
                          setCustomEvaluations((prev) =>
                            prev.map((ev) => (ev.id === item.id ? { ...ev, weight: val } : ev))
                          );
                        }}
                        className="w-14 text-xs font-mono font-bold px-2 py-1 rounded-lg border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-center"
                      />
                      <span className="text-xs font-semibold text-slate-400">%</span>
                    </div>

                    <div className="flex items-center gap-1.5 min-w-[120px] justify-end">
                      {item.isTarget ? (
                        <div className="text-right">
                          <span className="text-[10px] text-amber-600 font-bold block">Necesitas:</span>
                          <span className="text-base font-black text-amber-600 font-['Outfit']">
                            {customCalculation?.neededScore.toFixed(1) || '—'}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-slate-400">Nota:</span>
                          <input
                            type="number"
                            min="1.0"
                            max="5.0"
                            step="0.1"
                            value={item.score}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 1.0;
                              setCustomEvaluations((prev) =>
                                prev.map((ev) => (ev.id === item.id ? { ...ev, score: val } : ev))
                              );
                            }}
                            className="w-16 text-xs font-mono font-bold px-2 py-1 rounded-lg border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-center text-indigo-600"
                          />
                        </div>
                      )}
                    </div>

                    {customEvaluations.length > 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomEvaluations((prev) => prev.filter((ev) => ev.id !== item.id));
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODE 4: SIMULADOR DE PROMEDIO GENERAL ANUAL (GPA)             */}
      {/* ============================================================= */}
      {activeMode === 'gpa' && (
        <div className="space-y-6">
          <div className="p-5 sm:p-6 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Proyección de Vida Académica
              </span>
              <h3 className="text-lg font-black text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                Simulación del Promedio General Anual (GPA)
              </h3>
              <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 max-w-xl">
                Ajusta las notas proyectadas de fin de año en cada materia para ver cómo impactará tu promedio global y tu promoción al siguiente grado.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/80 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 flex items-center gap-4 text-center shrink-0">
              <div>
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                  GPA Simulado
                </span>
                <span
                  className={`text-3xl font-black font-['Outfit'] ${
                    simulatedAnnualGpa >= 3.8
                      ? 'text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400'
                      : simulatedAnnualGpa >= MINIMUM_PASSING_GPA
                      ? 'text-amber-600 [html[data-theme=dark]_&]:text-amber-400'
                      : 'text-rose-600 [html[data-theme=dark]_&]:text-rose-400'
                  }`}
                >
                  {simulatedAnnualGpa.toFixed(2)}
                </span>
                <span className="text-xs text-slate-400"> / 5.0</span>
              </div>

              <div className="w-px h-10 bg-slate-200 [html[data-theme=dark]_&]:border-slate-700" />

              <div className="text-left">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Estado Institucional
                </span>
                <span className="text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 block">
                  {simulatedStatusInfo.headline}
                </span>
                <span
                  className={`text-[10px] font-semibold block ${
                    simulatedAnnualGpa >= MINIMUM_PASSING_GPA
                      ? 'text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400'
                      : 'text-rose-600 [html[data-theme=dark]_&]:text-rose-400'
                  }`}
                >
                  {simulatedAnnualGpa >= MINIMUM_PASSING_GPA ? 'Promovido al siguiente grado' : 'En riesgo de repitencia'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjects.map((subj) => {
              const score = simulatedSubjectAverages[subj.id] || 3.5;

              return (
                <div
                  key={subj.id}
                  className="p-4 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: subj.color || '#6366f1' }}
                      />
                      <span className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                        {subj.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-sm font-black font-['Outfit'] ${
                          score >= 4.0
                            ? 'text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400'
                            : score >= 3.2
                            ? 'text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400'
                            : 'text-rose-600 [html[data-theme=dark]_&]:text-rose-400'
                        }`}
                      >
                        {score.toFixed(1)}
                      </span>
                      <span className="text-xs text-slate-400">/ 5.0</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min="1.0"
                    max="5.0"
                    step="0.1"
                    value={score}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setSimulatedSubjectAverages((prev) => ({ ...prev, [subj.id]: val }));
                    }}
                    className="w-full h-2 bg-slate-200 [html[data-theme=dark]_&]:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODAL: CARGAR NOTAS NATIVAMENTE POR ASIGNATURA                 */}
      {/* ============================================================= */}
      {isLoadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-3xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 shadow-2xl max-w-lg w-full overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 pb-4 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-2xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                    Cargar Notas en Asignatura
                  </h3>
                  <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                    Estudiante: {currentStudent.name} {currentStudent.identification_number ? `· ID: ${currentStudent.identification_number}` : ''}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsLoadModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Subject Indicator & Selector */}
            <div className="p-5 sm:p-6 pb-2 space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 block mb-1">
                  Asignatura destino:
                </label>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="w-full text-xs font-bold px-3.5 py-2.5 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 text-slate-800 [html[data-theme=dark]_&]:text-slate-100 focus:outline-hidden"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.teacher_name})
                    </option>
                  ))}
                </select>
              </div>

              {/* Modal Tabs */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800">
                <button
                  type="button"
                  onClick={() => setLoadModalTab('single')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    loadModalTab === 'single'
                      ? 'bg-white [html[data-theme=dark]_&]:bg-slate-800 text-indigo-600 shadow-xs'
                      : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400'
                  }`}
                >
                  Registrar Nota Individual
                </button>
                <button
                  type="button"
                  onClick={() => setLoadModalTab('batch')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    loadModalTab === 'batch'
                      ? 'bg-white [html[data-theme=dark]_&]:bg-slate-800 text-indigo-600 shadow-xs'
                      : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400'
                  }`}
                >
                  Carga Rápida (Múltiples)
                </button>
              </div>
            </div>

            {/* TAB 1: SINGLE GRADE FORM */}
            {loadModalTab === 'single' && (
              <form onSubmit={handleLoadSingleGrade} className="p-5 sm:p-6 pt-2 space-y-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 block mb-1">
                    Nombre de la evaluación:
                  </label>
                  <input
                    type="text"
                    required
                    value={singleTitle}
                    onChange={(e) => setSingleTitle(e.target.value)}
                    placeholder="Ej. Taller 2: Trigonometría, Quiz 1, Examen Parcial"
                    className="w-full text-xs font-semibold px-3.5 py-2.5 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-slate-800 [html[data-theme=dark]_&]:text-slate-200 focus:outline-hidden"
                  />
                  {/* Quick suggestions */}
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {['Taller 1', 'Quiz 1', 'Examen Parcial', 'Participación', 'Laboratorio'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSingleTitle(tag)}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-400 cursor-pointer"
                      >
                        +{tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 block mb-1">
                      Calificación (1.0 - 5.0):
                    </label>
                    <input
                      type="number"
                      required
                      min="1.0"
                      max="5.0"
                      step="0.1"
                      value={singleScore}
                      onChange={(e) => setSingleScore(parseFloat(e.target.value))}
                      className="w-full text-sm font-black font-mono px-3.5 py-2 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 block mb-1">
                      Tipo de evaluación:
                    </label>
                    <select
                      value={singleType}
                      onChange={(e) => setSingleType(e.target.value as any)}
                      className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-slate-800 [html[data-theme=dark]_&]:text-slate-200"
                    >
                      <option value="assignment">Taller / Tarea</option>
                      <option value="quiz">Quiz / Control</option>
                      <option value="exam">Examen / Parcial</option>
                      <option value="project">Proyecto / Ensayo</option>
                    </select>
                  </div>
                </div>

                {/* Score Quick Presets */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-400">Atajos de nota:</span>
                  {[3.0, 3.2, 3.5, 4.0, 4.5, 5.0].map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setSingleScore(sc)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                        singleScore === sc
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-400'
                      }`}
                    >
                      {sc.toFixed(1)}
                    </button>
                  ))}
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsLoadModalOpen(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 rounded-xl cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md shadow-indigo-600/20 cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Guardar y Cargar Nota</span>
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: BATCH LOAD FORM */}
            {loadModalTab === 'batch' && (
              <form onSubmit={handleLoadBatchGrades} className="p-5 sm:p-6 pt-2 space-y-4">
                <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                  Ingresa varias calificaciones a la vez para cargarlas en {activeSubject?.name}:
                </p>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {batchRows.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-400 w-4">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        required
                        value={row.title}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBatchRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, title: val } : r))
                          );
                        }}
                        placeholder="Nombre de evaluación"
                        className="flex-1 text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-slate-800 [html[data-theme=dark]_&]:text-slate-200"
                      />
                      <input
                        type="number"
                        min="1.0"
                        max="5.0"
                        step="0.1"
                        value={row.score}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 1.0;
                          setBatchRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, score: val } : r))
                          );
                        }}
                        className="w-16 text-xs font-black font-mono text-center px-2 py-1.5 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-indigo-600"
                      />
                      {batchRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveBatchRow(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={handleAddBatchRow}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar otra fila</span>
                  </button>

                  <span className="text-[11px] text-slate-400">
                    {batchRows.length} notas listas para cargar
                  </span>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsLoadModalOpen(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 rounded-xl cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md shadow-indigo-600/20 cursor-pointer flex items-center gap-1.5"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>Cargar Todas las Notas</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
