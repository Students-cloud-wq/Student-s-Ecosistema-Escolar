import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Award,
  MessageSquareQuote,
  Video,
  Clock,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  ChevronRight,
  Calendar as CalendarIcon,
  Calculator,
  CheckSquare,
  Square,
  TrendingUp,
  Flame,
  AlertTriangle,
  FileCheck,
  Compass,
  Layers,
  GraduationCap,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { TabView } from '../../types';
import { InstitutionalCalendar } from '../calendar/InstitutionalCalendar';
import { ModalPortal } from '../common/ModalPortal';

interface StudentDashboardViewProps {
  onNavigate: (tab: TabView) => void;
}

export const StudentDashboardView: React.FC<StudentDashboardViewProps> = ({ onNavigate }) => {
  const {
    currentStudent,
    activities,
    submissions,
    grades,
    meetings,
    questions,
    calendarEvents,
    getSubjectById,
    getActivityById,
    getGradeBySubmissionId,
    getSubmissionForStudentAndActivity,
    toggleTaskChecklist,
    showToast,
  } = useSchool();

  const [mobileCalendarOpen, setMobileCalendarOpen] = useState(false);

  // Student submissions and grades
  const studentSubmissions = useMemo(() => {
    return submissions.filter((s) => s.student_id === currentStudent.id);
  }, [submissions, currentStudent.id]);

  const studentGrades = useMemo(() => {
    return studentSubmissions
      .map((s) => ({
        submission: s,
        grade: getGradeBySubmissionId(s.id),
        activity: getActivityById(s.activity_id),
      }))
      .filter((item) => item.grade !== undefined);
  }, [studentSubmissions, getGradeBySubmissionId, getActivityById]);

  const studentGpa = useMemo(() => {
    if (studentGrades.length === 0) return '—';
    const sum = studentGrades.reduce((acc, curr) => acc + (curr.grade?.score || 0), 0);
    return (sum / studentGrades.length).toFixed(1);
  }, [studentGrades]);

  // Pending vs completed activities
  const studentPendingActivities = useMemo(() => {
    return activities.filter((a) => !getSubmissionForStudentAndActivity(currentStudent.id, a.id));
  }, [activities, currentStudent.id, getSubmissionForStudentAndActivity]);

  const studentCompletedActivities = useMemo(() => {
    return activities.filter((a) => !!getSubmissionForStudentAndActivity(currentStudent.id, a.id));
  }, [activities, currentStudent.id, getSubmissionForStudentAndActivity]);

  const completionPercentage = activities.length > 0
    ? Math.round((studentCompletedActivities.length / activities.length) * 100)
    : 0;

  // -------------------------------------------------------------
  // RADAR DE SUPERVIVENCIA: Countdown to closest exam or deadline
  // -------------------------------------------------------------
  const closestImpendingEvent = useMemo(() => {
    const now = new Date();
    // Examine calendar events and activities
    const combinedDeadlines: Array<{
      title: string;
      dueDate: Date;
      type: 'exam' | 'assignment' | 'event';
      subjectName?: string;
      id: string;
    }> = [];

    // Pending activities deadlines
    studentPendingActivities.forEach((act) => {
      if (!act || !act.due_date) return;
      const due = new Date(act.due_date);
      if (isNaN(due.getTime())) return;
      if (due.getTime() >= now.getTime() - 86400000) {
        const subj = getSubjectById(act.subject_id);
        combinedDeadlines.push({
          title: act.title || 'Actividad Escolar',
          dueDate: due,
          type: 'assignment',
          subjectName: subj?.name,
          id: act.id,
        });
      }
    });

    // Calendar events (exams, key dates)
    calendarEvents.forEach((ev) => {
      if (!ev || !ev.date) return;
      const evDate = new Date(`${ev.date}T09:00:00`);
      if (isNaN(evDate.getTime())) return;
      if (evDate.getTime() >= now.getTime() - 86400000) {
        combinedDeadlines.push({
          title: ev.title || 'Evento Institucional',
          dueDate: evDate,
          type: ev.type === 'exam' ? 'exam' : 'event',
          id: ev.id,
        });
      }
    });

    combinedDeadlines.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
    return combinedDeadlines[0] || null;
  }, [studentPendingActivities, calendarEvents, getSubjectById]);

  // Countdown calculations
  const countdownText = useMemo(() => {
    if (!closestImpendingEvent) return null;
    const now = new Date().getTime();
    const target = closestImpendingEvent.dueDate.getTime();
    const diff = target - now;

    if (diff <= 0) return '¡Vence hoy!';
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (days === 0) {
      return `¡Vence en ${hours} horas!`;
    }
    if (days === 1) {
      return `¡En 1 día y ${hours}h!`;
    }
    return `En ${days} días (${hours}h restantes)`;
  }, [closestImpendingEvent]);

  // -------------------------------------------------------------
  // MOTOR DE LA CURIOSIDAD: Quick simulator mini-widget state
  // -------------------------------------------------------------
  const [quickTargetGpa, setQuickTargetGpa] = useState<number>(4.5);
  const currentNumGpa = parseFloat(studentGpa) || 3.8;
  const neededScoreOnNext = Math.min(5.0, Math.max(1.0, parseFloat(((quickTargetGpa * 2) - currentNumGpa).toFixed(1))));

  const nextMeeting = meetings[0];

  return (
    <div className="space-y-8 animate-fadeIn max-w-6xl mx-auto">
      {/* Personalized Student Greeting & Academic Identity Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60">
        <div className="flex items-center gap-4">
          <div className="relative">
            <img
              src={currentStudent.avatar}
              alt={currentStudent.name}
              className="w-14 h-14 rounded-2xl object-cover ring-2 ring-blue-500/30 shadow-md"
            />
            <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-blue-600 border-2 border-white [html[data-theme=dark]_&]:border-slate-900 rounded-full" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-300 border border-blue-200/80 [html[data-theme=dark]_&]:border-blue-800 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5" />
                Portal del Estudiante
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-300">
                {currentStudent.grade_level || '10° Grado - Grupo A'}
              </span>
              <span className="text-xs text-slate-400 font-medium">
                {new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'short' })}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
              ¡Hola, {currentStudent.name}! 👋
            </h1>
          </div>
        </div>

        {/* Quick action buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            id="btn-student-view-tasks"
            onClick={() => onNavigate('activities')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Mis Tareas ({studentPendingActivities.length})</span>
          </button>

          <button
            id="btn-student-view-grades"
            onClick={() => onNavigate('grades')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-800 [html[data-theme=dark]_&]:text-slate-200 text-xs sm:text-sm font-semibold transition-all cursor-pointer"
          >
            <Award className="w-4 h-4 text-blue-600 [html[data-theme=dark]_&]:text-blue-400" />
            <span>Boletín & Notas</span>
          </button>

          <button
            id="btn-student-calendar-toggle"
            type="button"
            onClick={() => setMobileCalendarOpen(true)}
            className="p-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:hover:bg-blue-900 [html[data-theme=dark]_&]:text-blue-300 border border-blue-200/80 [html[data-theme=dark]_&]:border-blue-800/80 transition-colors shadow-2xs cursor-pointer flex items-center justify-center shrink-0"
            title="Abrir Calendario Escolar"
            aria-label="Abrir Calendario Escolar"
          >
            <CalendarIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 1. RADAR DE SUPERVIVENCIA: Countdown Alert Box for Upcoming Exam / Critical Deadline */}
      {closestImpendingEvent && (
        <div
          id="student-survival-radar"
          className="relative overflow-hidden p-5 rounded-3xl bg-linear-to-r from-amber-500/15 via-rose-500/10 to-indigo-500/15 border-2 border-amber-300/80 [html[data-theme=dark]_&]:border-amber-500/40 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-3 rounded-2xl bg-amber-500 text-white shadow-md animate-pulse shrink-0">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500 text-white font-mono">
                    Radar de Supervivencia
                  </span>
                  <span className="text-xs font-bold text-amber-700 [html[data-theme=dark]_&]:text-amber-300">
                    {closestImpendingEvent.type === 'exam' ? 'Examen Próximo' : 'Entrega Inminente'}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 [html[data-theme=dark]_&]:text-white mt-0.5">
                  {closestImpendingEvent.title}
                </h3>
                <p className="text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-300 mt-0.5">
                  {closestImpendingEvent.subjectName ? `Materia: ${closestImpendingEvent.subjectName} • ` : ''}
                  Fecha límite: {closestImpendingEvent.dueDate.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:self-center">
              <div className="text-right">
                <span className="block text-[11px] uppercase tracking-wider font-bold text-amber-800 [html[data-theme=dark]_&]:text-amber-300">
                  Cuenta Regresiva
                </span>
                <span className="text-base sm:text-lg font-black text-amber-700 [html[data-theme=dark]_&]:text-amber-400 font-mono">
                  {countdownText}
                </span>
              </div>
              <button
                onClick={() => onNavigate(closestImpendingEvent.type === 'assignment' ? 'activities' : 'grades')}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <span>Preparar</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3 Metric Cards for Students */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Metric 1: Pending Tasks */}
        <div
          id="stat-card-student-tasks"
          onClick={() => onNavigate('activities')}
          className="p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 hover:border-blue-400 [html[data-theme=dark]_&]:hover:border-blue-600 cursor-pointer transition-all shadow-2xs group"
        >
          <div className="flex items-center justify-between text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Tareas Pendientes
            </span>
            <BookOpen className="w-4 h-4 text-blue-600 [html[data-theme=dark]_&]:text-blue-400 group-hover:scale-110 transition-transform" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
              {studentPendingActivities.length}
            </span>
            <span className="text-xs text-slate-400 font-medium">por entregar</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-500"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
            <span className="text-[10px] font-bold text-slate-400">
              {completionPercentage}% listo
            </span>
          </div>
        </div>

        {/* Metric 2: Academic GPA */}
        <div
          id="stat-card-student-gpa"
          onClick={() => onNavigate('grades')}
          className="p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 hover:border-amber-400 [html[data-theme=dark]_&]:hover:border-amber-600 cursor-pointer transition-all shadow-2xs group"
        >
          <div className="flex items-center justify-between text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Promedio General
            </span>
            <Award className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
              {studentGpa}
            </span>
            <span className="text-xs text-slate-400 font-medium">de 5.0 máx.</span>
          </div>
          <p className="mt-3 text-[11px] font-medium text-blue-600 [html[data-theme=dark]_&]:text-blue-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{parseFloat(studentGpa) >= 4.0 ? 'Rendimiento Superior / Alto' : 'Superando umbral aprobatorio'}</span>
          </p>
        </div>

        {/* Metric 3: Live Class */}
        <div
          id="stat-card-student-meet"
          onClick={() => onNavigate('meetings')}
          className="p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 hover:border-sky-400 [html[data-theme=dark]_&]:hover:border-sky-600 cursor-pointer transition-all shadow-2xs group"
        >
          <div className="flex items-center justify-between text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Próxima Clase Virtual
            </span>
            <Video className="w-4 h-4 text-sky-500 group-hover:scale-110 transition-transform" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white truncate">
              {nextMeeting ? nextMeeting.title : 'Sin clases hoy'}
            </span>
          </div>
          <p className="mt-3 text-[11px] font-medium text-slate-400 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            <span>{nextMeeting ? `${nextMeeting.teacher_name} • Sala Meet` : 'Agenda al día'}</span>
          </p>
        </div>
      </div>

      {/* 2. MOTOR DE LA CURIOSIDAD: Simulador de Notas Rápido Card */}
      <section
        id="section-grades-curiosity-simulator"
        className="p-5 sm:p-6 rounded-3xl bg-linear-to-r from-indigo-50/60 via-purple-50/40 to-slate-50/60 [html[data-theme=dark]_&]:from-indigo-950/30 [html[data-theme=dark]_&]:via-purple-950/20 [html[data-theme=dark]_&]:to-slate-900/40 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800/60 shadow-xs"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-xs">
                <Calculator className="w-4 h-4" />
              </span>
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300">
                Simulador de Calificaciones
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
              ¿Cuánto necesitas sacar para pasar el periodo con {quickTargetGpa.toFixed(1)}?
            </h3>
            <p className="text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-300">
              Calcula escenarios hipotéticos en tiempo real. Tu promedio acumulado actual es <strong className="text-slate-900 [html[data-theme=dark]_&]:text-white font-mono">{studentGpa}</strong>.
            </p>

            {/* Slider */}
            <div className="pt-2 flex items-center gap-4 max-w-md">
              <span className="text-xs font-bold text-slate-500">Meta:</span>
              <input
                type="range"
                min="3.2"
                max="5.0"
                step="0.1"
                value={quickTargetGpa}
                onChange={(e) => setQuickTargetGpa(parseFloat(e.target.value))}
                className="flex-1 accent-indigo-600 cursor-pointer"
              />
              <span className="text-sm font-black text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 font-mono px-2 py-0.5 rounded-lg bg-indigo-100 [html[data-theme=dark]_&]:bg-indigo-950 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800">
                {quickTargetGpa.toFixed(1)}
              </span>
            </div>
          </div>

          {/* Result card & Jump button */}
          <div className="lg:w-80 p-4 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800 shadow-sm flex flex-col justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-1">
                Nota requerida en el siguiente parcial:
              </span>
              <div className="flex items-baseline gap-2">
                <span
                  className={`text-3xl font-black font-mono ${
                    neededScoreOnNext <= 4.0
                      ? 'text-blue-600 [html[data-theme=dark]_&]:text-blue-400'
                      : neededScoreOnNext <= 4.7
                      ? 'text-amber-600 [html[data-theme=dark]_&]:text-amber-400'
                      : 'text-rose-600 [html[data-theme=dark]_&]:text-rose-400'
                  }`}
                >
                  {neededScoreOnNext.toFixed(1)}
                </span>
                <span className="text-xs text-slate-400">/ 5.0 máx</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {neededScoreOnNext <= 4.0
                  ? '¡Escenario muy alcanzable con tu ritmo actual!'
                  : neededScoreOnNext <= 4.7
                  ? 'Requiere un esfuerzo sólido en la entrega.'
                  : 'Objetivo de alta exigencia académica.'}
              </p>
            </div>

            <button
              onClick={() => onNavigate('grades')}
              className="mt-3 w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Ver Historial Visual & Simulador Completo</span>
            </button>
          </div>
        </div>
      </section>

      {/* 3. GUÍA DEL DÍA A DÍA: Checklist Interactivo de Actividades & Calendario */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Interactive Tasks Checklist */}
        <section
          id="module-interactive-checklist"
          className="lg:col-span-7 p-5 sm:p-6 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-blue-50 text-blue-600 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-400">
                <CheckSquare className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                  Checklist del Estudiante
                </h2>
                <p className="text-xs text-slate-400">
                  Marca tus tareas completadas para mantener tu rutina al día
                </p>
              </div>
            </div>

            <button
              onClick={() => onNavigate('activities')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 [html[data-theme=dark]_&]:text-blue-400 flex items-center gap-1 cursor-pointer"
            >
              Ver todas <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Interactive Checklist items */}
          <div className="space-y-2.5">
            {activities.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-slate-50/50 [html[data-theme=dark]_&]:bg-slate-900/30 border border-dashed border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
                  ¡No tienes tareas ni actividades pendientes!
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Tus profesores publicarán nuevas actividades y talleres aquí.
                </p>
              </div>
            ) : (
              activities.slice(0, 5).map((act) => {
                const subject = getSubjectById(act.subject_id);
                const submission = getSubmissionForStudentAndActivity(currentStudent.id, act.id);
                const isDone = !!submission;

                return (
                  <div
                    key={act.id}
                    className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                      isDone
                        ? 'bg-slate-50/70 [html[data-theme=dark]_&]:bg-slate-900/40 border-slate-200 [html[data-theme=dark]_&]:border-slate-800/80 opacity-80'
                        : 'bg-white [html[data-theme=dark]_&]:bg-[#0b1329] border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 hover:border-blue-300 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Interactive Checkbox Button */}
                      <button
                        type="button"
                        onClick={() => toggleTaskChecklist(act.id)}
                        className={`p-1 rounded-lg transition-transform active:scale-90 cursor-pointer ${
                          isDone
                            ? 'text-blue-600 [html[data-theme=dark]_&]:text-blue-400'
                            : 'text-slate-300 [html[data-theme=dark]_&]:text-slate-600 hover:text-blue-500'
                        }`}
                        title={isDone ? 'Desmarcar tarea' : 'Marcar como completada'}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-5 h-5 fill-blue-100 [html[data-theme=dark]_&]:fill-blue-950" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs sm:text-sm font-bold truncate ${
                              isDone
                                ? 'line-through text-slate-400 [html[data-theme=dark]_&]:text-slate-500'
                                : 'text-slate-800 [html[data-theme=dark]_&]:text-slate-200'
                            }`}
                          >
                            {act.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5 flex-wrap">
                          <span
                            className="font-semibold"
                            style={{ color: subject?.color || '#2563eb' }}
                          >
                            {subject?.name || 'Materia'}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Vence: {new Date(act.due_date).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right Status Badge */}
                    <div className="shrink-0">
                      {isDone ? (
                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/60 [html[data-theme=dark]_&]:text-blue-300 border border-blue-200 [html[data-theme=dark]_&]:border-blue-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-blue-500" />
                          Completada
                        </span>
                      ) : (
                        <button
                          onClick={() => onNavigate('activities')}
                          className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-300 border border-blue-200 transition-colors cursor-pointer"
                        >
                          Entregar
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right Column: Mini Calendar & Survival Timeline */}
        <section
          id="module-student-calendar-timeline"
          className="lg:col-span-5 p-5 sm:p-6 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
              <h3 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                Fechas Clave del Periodo
              </h3>
            </div>
            <button
              onClick={() => setMobileCalendarOpen(true)}
              className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 hover:text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:hover:bg-blue-900 [html[data-theme=dark]_&]:text-blue-400 border border-blue-200/80 [html[data-theme=dark]_&]:border-blue-800/80 transition-all cursor-pointer flex items-center justify-center shadow-2xs"
              title="Abrir Calendario Escolar"
              aria-label="Abrir Calendario Escolar"
            >
              <CalendarIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Upcoming dates list */}
          <div className="space-y-3">
            {calendarEvents.slice(0, 4).map((ev) => {
              const evDate = new Date(`${ev.date}T00:00:00`);
              const isExam = ev.type === 'exam';

              return (
                <div
                  key={ev.id}
                  className={`p-3 rounded-2xl border flex items-center gap-3 transition-colors ${
                    isExam
                      ? 'bg-amber-50/60 [html[data-theme=dark]_&]:bg-amber-950/30 border-amber-200/80 [html[data-theme=dark]_&]:border-amber-800/60'
                      : 'bg-slate-50/60 [html[data-theme=dark]_&]:bg-slate-900/40 border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800/80'
                  }`}
                >
                  <div
                    className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center font-mono shrink-0 shadow-2xs ${
                      isExam
                        ? 'bg-amber-500 text-white'
                        : 'bg-indigo-600 text-white'
                    }`}
                  >
                    <span className="text-[9px] uppercase font-bold leading-none">
                      {evDate.toLocaleDateString('es-CO', { month: 'short' })}
                    </span>
                    <span className="text-sm font-black leading-tight">
                      {evDate.getDate()}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 truncate">
                      {ev.title}
                    </h4>
                    <p className="text-[11px] text-slate-400 truncate">
                      {ev.description || (isExam ? 'Examen evaluativo' : 'Evento institucional')}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Modal Portal for Full Institutional Calendar */}
      <ModalPortal
        isOpen={mobileCalendarOpen}
        onClose={() => setMobileCalendarOpen(false)}
        maxWidthClass="max-w-4xl"
        ariaLabel="Calendario Escolar Institucional"
      >
        <div className="p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-400">
                <CalendarIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                  Calendario Escolar Institucional
                </h3>
                <p className="text-xs text-slate-400">
                  Entregas automáticas de tareas, fechas de exámenes y festivos
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileCalendarOpen(false)}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 text-slate-500 hover:text-slate-800 [html[data-theme=dark]_&]:text-slate-300 [html[data-theme=dark]_&]:hover:text-white transition-colors cursor-pointer"
              aria-label="Cerrar calendario"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <InstitutionalCalendar
            onNavigate={(tab) => {
              setMobileCalendarOpen(false);
              onNavigate(tab);
            }}
            onCloseMobileDrawer={() => setMobileCalendarOpen(false)}
          />
        </div>
      </ModalPortal>
    </div>
  );
};
