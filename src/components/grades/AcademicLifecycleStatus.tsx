import React, { useState } from 'react';
import {
  Sparkles,
  AlertTriangle,
  AlertCircle,
  TrendingUp,
  Award,
  History,
  ArrowRight,
  GraduationCap,
  Calendar,
  CheckCircle2,
  XCircle,
  Info,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { StudentProfile } from '../../types';
import { determineNextGradeLevel, MINIMUM_PASSING_GPA } from '../../utils/academicLifecycle';

interface AcademicLifecycleStatusProps {
  student: StudentProfile;
}

export const AcademicLifecycleStatus: React.FC<AcademicLifecycleStatusProps> = ({ student }) => {
  const {
    academicYear,
    passingThreshold,
    getStudentGPA,
    getStudentStatus,
    evaluateStudentAnnualPromotion,
    users,
  } = useSchool();

  const [showHistory, setShowHistory] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);

  // Retrieve current student profile details
  const fullUser = users.find(
    (u) =>
      u.id === student.id ||
      u.id === `user-${student.id}` ||
      u.id === student.id.replace(/^user-/, '') ||
      (student.identification_number && u.identification_number === student.identification_number) ||
      u.email.toLowerCase() === student.email.toLowerCase()
  );

  const currentGrade = fullUser?.grade_level || student.grade_level || '10° Grado - Grupo A';
  const currentYear = fullUser?.academic_year || academicYear;
  const history = fullUser?.academic_history || student.academic_history || [];

  const numericGpa = getStudentGPA(student.id);
  const statusInfo = getStudentStatus(student.id);

  // Next grade level calculation based on current GPA
  const isCurrentlyPassing = numericGpa !== null ? numericGpa >= MINIMUM_PASSING_GPA : false;
  const projectedGrade = determineNextGradeLevel(currentGrade, isCurrentlyPassing);

  const handleSimulatePromotion = () => {
    setIsSimulating(true);
    setTimeout(() => {
      evaluateStudentAnnualPromotion(student.id, currentYear);
      setIsSimulating(false);
    }, 400);
  };

  // Determine icon & colors
  const renderStatusIcon = () => {
    switch (statusInfo.status) {
      case 'excellent':
        return <Award className="w-6 h-6 text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400" />;
      case 'warning':
        return <AlertTriangle className="w-6 h-6 text-amber-600 [html[data-theme=dark]_&]:text-amber-400" />;
      case 'failing':
        return <AlertCircle className="w-6 h-6 text-rose-600 [html[data-theme=dark]_&]:text-rose-400" />;
      default:
        return <Info className="w-6 h-6 text-slate-500" />;
    }
  };

  const gpaPercentage = numericGpa !== null ? Math.min(Math.max((numericGpa / 5.0) * 100, 0), 100) : 0;
  const thresholdPercentage = (MINIMUM_PASSING_GPA / 5.0) * 100; // 64%

  return (
    <div
      className={`rounded-3xl p-5 sm:p-6 bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border transition-all shadow-sm ${statusInfo.borderClass}`}
    >
      {/* Top Banner Header: Motivational Status Headline */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
        <div className="flex items-start sm:items-center gap-3.5">
          <div
            className={`p-3 rounded-2xl shrink-0 ${
              statusInfo.status === 'excellent'
                ? 'bg-emerald-50 text-emerald-600 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-400 border border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800'
                : statusInfo.status === 'warning'
                ? 'bg-amber-50 text-amber-600 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-400 border border-amber-200 [html[data-theme=dark]_&]:border-amber-800'
                : statusInfo.status === 'failing'
                ? 'bg-rose-50 text-rose-600 [html[data-theme=dark]_&]:bg-rose-950/80 [html[data-theme=dark]_&]:text-rose-400 border border-rose-200 [html[data-theme=dark]_&]:border-rose-800'
                : 'bg-slate-100 text-slate-600 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-300'
            }`}
          >
            {renderStatusIcon()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                className={`text-xl sm:text-2xl font-black tracking-tight font-['Outfit'] ${statusInfo.colorClass}`}
              >
                {statusInfo.headline}
              </h2>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusInfo.badgeClass}`}
              >
                {statusInfo.badge}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 [html[data-theme=dark]_&]:text-slate-300 mt-1 max-w-2xl leading-relaxed">
              {statusInfo.message}
            </p>
          </div>
        </div>

        {/* Current GPA pill */}
        <div className="flex items-center sm:flex-col sm:items-end justify-between sm:justify-center p-3 sm:p-0 rounded-2xl bg-slate-50 sm:bg-transparent [html[data-theme=dark]_&]:bg-slate-900/60 sm:[html[data-theme=dark]_&]:bg-transparent border sm:border-0 border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60 shrink-0">
          <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
            Promedio Acumulado
          </span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span
              className={`text-2xl sm:text-3xl font-extrabold font-['Outfit'] ${statusInfo.colorClass}`}
            >
              {numericGpa !== null ? numericGpa.toFixed(1) : '—'}
            </span>
            <span className="text-xs font-semibold text-slate-400">/ 5.0</span>
          </div>
        </div>
      </div>

      {/* Visual Benchmark Gauge: Minimum 3.2 Passing Threshold */}
      <div className="py-4 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
        <div className="flex items-center justify-between text-xs font-semibold mb-2">
          <span className="text-slate-500 [html[data-theme=dark]_&]:text-slate-400 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" />
            Progreso frente al mínimo institucional (Escala 0.0 - 5.0)
          </span>
          <span className="text-slate-700 [html[data-theme=dark]_&]:text-slate-300 font-bold">
            Mínimo de Pase: <span className="text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400">{MINIMUM_PASSING_GPA.toFixed(1)}</span>
          </span>
        </div>

        {/* Gauge Track */}
        <div className="relative w-full h-4 bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 rounded-full overflow-hidden p-0.5">
          {/* Minimum Threshold Marker Indicator */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-slate-900 [html[data-theme=dark]_&]:bg-white z-20 shadow-sm"
            style={{ left: `${thresholdPercentage}%` }}
            title={`Umbral Mínimo Institucional: ${MINIMUM_PASSING_GPA.toFixed(1)}`}
          />

          {/* Fill Bar */}
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              statusInfo.status === 'excellent'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                : statusInfo.status === 'warning'
                ? 'bg-gradient-to-r from-amber-500 to-amber-400'
                : statusInfo.status === 'failing'
                ? 'bg-gradient-to-r from-rose-500 to-red-400'
                : 'bg-slate-400'
            }`}
            style={{ width: `${gpaPercentage}%` }}
          />
        </div>

        {/* Scale Benchmarks */}
        <div className="relative flex justify-between text-[10px] text-slate-400 font-medium mt-1.5 px-0.5">
          <span>0.0</span>
          <span>1.0</span>
          <span>2.0</span>
          <span
            className="font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200"
            style={{ position: 'absolute', left: `${thresholdPercentage}%`, transform: 'translateX(-50%)' }}
          >
            ▲ 3.2 (Mínimo)
          </span>
          <span>4.0</span>
          <span>5.0</span>
        </div>
      </div>

      {/* Seguimiento de Vida Académica: Grado Actual & Proyección Automática */}
      <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Matriculación Actual */}
        <div className="p-3.5 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60 border border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 shadow-2xs">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Grado Actual
            </span>
            <p className="text-xs sm:text-sm font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 truncate">
              {currentGrade}
            </p>
          </div>
        </div>

        {/* Año Lectivo */}
        <div className="p-3.5 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60 border border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-400 shadow-2xs">
            <Calendar className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Año Lectivo Activo
            </span>
            <p className="text-xs sm:text-sm font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
              Ciclo {currentYear}
            </p>
          </div>
        </div>

        {/* Proyección de Pase de Año */}
        <div
          className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
            isCurrentlyPassing
              ? 'bg-emerald-50/60 [html[data-theme=dark]_&]:bg-emerald-950/30 border-emerald-200/70 [html[data-theme=dark]_&]:border-emerald-800/50'
              : 'bg-rose-50/60 [html[data-theme=dark]_&]:bg-rose-950/30 border-rose-200/70 [html[data-theme=dark]_&]:border-rose-800/50'
          }`}
        >
          <div
            className={`p-2 rounded-xl shadow-2xs ${
              isCurrentlyPassing
                ? 'bg-emerald-100 text-emerald-700 [html[data-theme=dark]_&]:bg-emerald-900 [html[data-theme=dark]_&]:text-emerald-300'
                : 'bg-rose-100 text-rose-700 [html[data-theme=dark]_&]:bg-rose-900 [html[data-theme=dark]_&]:text-rose-300'
            }`}
          >
            {isCurrentlyPassing ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Proyección al Cierre de Año
            </span>
            <p
              className={`text-xs sm:text-sm font-bold truncate ${
                isCurrentlyPassing
                  ? 'text-emerald-700 [html[data-theme=dark]_&]:text-emerald-300'
                  : 'text-rose-700 [html[data-theme=dark]_&]:text-rose-300'
              }`}
            >
              {isCurrentlyPassing ? `Pasa a: ${projectedGrade}` : `Permanece en: ${currentGrade}`}
            </p>
          </div>
        </div>
      </div>

      {/* Action footer: History toggle and Invisible Lifecycle Simulator */}
      <div className="mt-4 pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800 text-xs">
        <div className="flex items-center gap-2 text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
          <Info className="w-3.5 h-3.5 text-indigo-500" />
          <span className="text-[11px]">
            La función anual evalúa automáticamente si el promedio es ≥ 3.2 para matricular en el grado siguiente o mantener en el actual.
          </span>
        </div>

        <div className="flex items-center gap-2">
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 font-semibold transition-colors cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-slate-500" />
              <span>Historial Académico ({history.length})</span>
              {showHistory ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}

          {/* Test button to simulate annual promotion */}
          <button
            type="button"
            onClick={handleSimulatePromotion}
            disabled={isSimulating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:hover:bg-indigo-900 [html[data-theme=dark]_&]:text-indigo-300 font-semibold border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800 transition-colors cursor-pointer disabled:opacity-50"
            title="Ejecuta la automatización anual de promoción para este estudiante"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin' : ''}`} />
            <span>Simular Cierre de Año</span>
          </button>
        </div>
      </div>

      {/* Expandable History Drawer */}
      {showHistory && (
        <div className="mt-3 p-4 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/80 border border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60 animate-fadeIn space-y-2.5">
          <h4 className="text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-indigo-500" />
            <span>Registro Histórico de Vida Académica</span>
          </h4>

          <div className="space-y-2">
            {history.map((record, idx) => (
              <div
                key={`${record.year}-${idx}`}
                className="p-3 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                    Año {record.year}
                  </span>
                  <span className="text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                    {record.grade_level}
                  </span>
                  <span className="font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
                    Promedio Final: {record.final_gpa.toFixed(1)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      record.status === 'promoted'
                        ? 'bg-emerald-100 text-emerald-800 [html[data-theme=dark]_&]:bg-emerald-950 [html[data-theme=dark]_&]:text-emerald-300'
                        : 'bg-rose-100 text-rose-800 [html[data-theme=dark]_&]:bg-rose-950 [html[data-theme=dark]_&]:text-rose-300'
                    }`}
                  >
                    {record.status === 'promoted' ? 'Aprobado & Promovido' : 'No Aprobado (Repitió Grado)'}
                  </span>
                  <span className="text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                    → {record.next_grade_level}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
