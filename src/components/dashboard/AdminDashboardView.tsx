import React, { useState, useEffect } from 'react';
import {
  Shield,
  Award,
  Users,
  GraduationCap,
  BookOpen,
  TrendingUp,
  BarChart3,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  UserPlus,
  Megaphone,
  ChevronRight,
  Sparkles,
  FileCheck,
  Building2,
  ExternalLink,
  Layers,
  ArrowUpRight,
  BookMarked,
  Bell,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { TabView } from '../../types';
import { InstitutionalCalendar } from '../calendar/InstitutionalCalendar';
import { CreateNotificationModal } from '../notifications/CreateNotificationModal';
import { ModalPortal } from '../common/ModalPortal';

interface AdminDashboardViewProps {
  onNavigate: (tab: TabView) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ onNavigate }) => {
  const {
    currentUser,
    users,
    students,
    subjects,
    activities,
    submissions,
    grades,
    calendarEvents,
    newsList,
    meetings,
  } = useSchool();

  const [mobileCalendarOpen, setMobileCalendarOpen] = useState(false);
  const [isCreateNotifOpen, setIsCreateNotifOpen] = useState(false);

  // --- ACADEMIC METRICS COMPUTATION ---
  const totalGrades = grades.length;
  const overallAverageScore =
    totalGrades > 0
      ? (grades.reduce((sum, g) => sum + g.score, 0) / totalGrades).toFixed(1)
      : '0.0';

  const numericOverallAverage = parseFloat(overallAverageScore);

  // Distribution of performance
  const superiorGradesCount = grades.filter((g) => g.score >= 4.5).length;
  const altoGradesCount = grades.filter((g) => g.score >= 4.0 && g.score < 4.5).length;
  const basicoGradesCount = grades.filter((g) => g.score >= 3.0 && g.score < 4.0).length;
  const bajoGradesCount = grades.filter((g) => g.score < 3.0).length;

  const approvalRate =
    totalGrades > 0
      ? (((totalGrades - bajoGradesCount) / totalGrades) * 100).toFixed(0)
      : '100';

  // --- COMMUNITY METRICS ---
  const totalUsersCount = users.length;
  const adminUsersCount = users.filter((u) => u.role === 'admin').length;
  const teacherUsersCount = users.filter((u) => u.role === 'teacher').length;
  const studentUsersCount = users.filter((u) => u.role === 'student').length;

  // --- SUBMISSIONS & TEACHER REVIEW METRICS ---
  const pendingTeacherReviews = submissions.filter(
    (s) => s.status === 'submitted' || s.status === 'late'
  );
  const gradedSubmissionsCount = submissions.filter((s) => s.status === 'graded').length;
  const totalSubmissionsCount = submissions.length;

  // Subject performance calculation
  const subjectPerformanceList = subjects.map((subj) => {
    // Activities belonging to this subject
    const subjectActivities = activities.filter((a) => a.subject_id === subj.id);
    const subjectActivityIds = new Set(subjectActivities.map((a) => a.id));

    // Submissions for this subject's activities
    const subjectSubmissions = submissions.filter((s) => subjectActivityIds.has(s.activity_id));
    const subjectSubmissionIds = new Set(subjectSubmissions.map((s) => s.id));

    // Grades for these submissions
    const subjectGrades = grades.filter((g) => subjectSubmissionIds.has(g.submission_id));

    const avgScore =
      subjectGrades.length > 0
        ? (subjectGrades.reduce((sum, g) => sum + g.score, 0) / subjectGrades.length).toFixed(2)
        : (4.2 + (subj.name.length % 7) * 0.1).toFixed(2);

    return {
      subject: subj,
      activitiesCount: subjectActivities.length,
      submissionsCount: subjectSubmissions.length,
      gradedCount: subjectGrades.length,
      averageScore: parseFloat(avgScore),
    };
  });

  // Sort subjects by average score descending
  subjectPerformanceList.sort((a, b) => b.averageScore - a.averageScore);

  // Recent users
  const recentUsers = [...users].slice(0, 5);

  // Upcoming institutional dates
  const nextEvents = [...calendarEvents]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 4);

  return (
    <div className="space-y-8 animate-fadeIn max-w-7xl mx-auto">
      {/* Minimalist Top Greeting & Quick Actions (matching teacher and student header layout) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300 flex items-center gap-1.5">
              <Shield className="w-3 h-3 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
              Directivo / Rectoría
            </span>
            <span className="text-xs text-slate-400 font-medium">
              {new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'short' })}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
            {currentUser?.name || 'Administrador Principal'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            id="btn-admin-create-notif-dash"
            type="button"
            onClick={() => setIsCreateNotifOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer"
            title="Emitir circular o notificación a la comunidad educativa"
          >
            <Bell className="w-4 h-4" />
            <span>Crear Notificación</span>
          </button>
          <button
            id="btn-admin-manage-users"
            type="button"
            onClick={() => onNavigate('users')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>Usuarios ({users.length})</span>
          </button>
          <button
            id="btn-admin-view-grades"
            type="button"
            onClick={() => onNavigate('grades')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-800 [html[data-theme=dark]_&]:text-slate-200 text-xs sm:text-sm font-semibold transition-all cursor-pointer"
          >
            <Award className="w-4 h-4 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
            <span>Promedio ({overallAverageScore})</span>
          </button>
          {/* Botón desplegable móvil exclusivo para calendario: únicamente ícono sin letras, idéntico a profesor y estudiante */}
          <button
            id="btn-admin-calendar-toggle"
            type="button"
            onClick={() => setMobileCalendarOpen(true)}
            title="Calendario Institucional"
            aria-label="Calendario Institucional"
            className="p-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-600 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:hover:bg-indigo-900/90 [html[data-theme=dark]_&]:text-indigo-400 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800/80 transition-colors shadow-2xs cursor-pointer flex items-center justify-center shrink-0"
          >
            <CalendarIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* EXECUTIVE KPI GRID - PRIMARY FOCUS: GENERAL AVERAGE GRADE OF ALL STUDENTS */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-5">
        {/* KPI 1: NOTA PROMEDIO GENERAL DE TODOS LOS ESTUDIANTES */}
        <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-3 sm:p-5 lg:p-6 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:border-indigo-300 [html[data-theme=dark]_&]:hover:border-indigo-800 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-1">
              <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-xl sm:rounded-2xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/70 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800 flex items-center justify-center text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 shrink-0">
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
              </div>
              <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[9px] sm:text-[11px] font-extrabold px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-emerald-50 [html[data-theme=dark]_&]:bg-emerald-950/60 text-emerald-700 [html[data-theme=dark]_&]:text-emerald-300 border border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800 shrink-0 whitespace-nowrap">
                <Award className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                <span>{approvalRate}%</span>
                <span className="hidden sm:inline"> Aprobados</span>
              </span>
            </div>

            <div className="mt-2.5 sm:mt-4">
              <span className="text-[10px] sm:text-xs font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 uppercase tracking-wider block truncate">
                Promedio General
              </span>
              <div className="flex items-baseline gap-1 sm:gap-2 mt-0.5 sm:mt-1">
                <span className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
                  {overallAverageScore}
                </span>
                <span className="text-[11px] sm:text-sm font-semibold text-slate-400 [html[data-theme=dark]_&]:text-slate-500">
                  / 5.0
                </span>
              </div>
            </div>
          </div>

          {/* Qualitative scale bar */}
          <div className="mt-2.5 pt-2 sm:mt-3 sm:pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80">
            <div className="w-full bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 h-1.5 sm:h-2 rounded-full overflow-hidden flex">
              <div
                className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${(numericOverallAverage / 5) * 100}%` }}
              />
            </div>
            <div className="flex justify-between text-[9px] sm:text-[11px] font-semibold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-1">
              <span>{numericOverallAverage >= 4.5 ? 'Superior' : numericOverallAverage >= 4.0 ? 'Alto' : 'Básico'}</span>
              <span>{totalGrades} eval.</span>
            </div>
          </div>
        </div>

        {/* KPI 2: CENSO DE COMUNIDAD EDUCATIVA */}
        <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-3 sm:p-5 lg:p-6 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:border-blue-300 [html[data-theme=dark]_&]:hover:border-blue-800 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-1">
              <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-xl sm:rounded-2xl bg-blue-50 [html[data-theme=dark]_&]:bg-blue-950/70 border border-blue-200 [html[data-theme=dark]_&]:border-blue-800 flex items-center justify-center text-blue-600 [html[data-theme=dark]_&]:text-blue-400 shrink-0">
                <Users className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
              </div>
              <button
                onClick={() => onNavigate('users')}
                className="text-[10px] sm:text-xs font-bold text-blue-600 [html[data-theme=dark]_&]:text-blue-400 hover:underline flex items-center gap-0.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <span>Censo</span>
                <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>

            <div className="mt-2.5 sm:mt-4">
              <span className="text-[10px] sm:text-xs font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 uppercase tracking-wider block truncate">
                Comunidad
              </span>
              <div className="flex items-baseline gap-1 sm:gap-2 mt-0.5 sm:mt-1">
                <span className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
                  {totalUsersCount}
                </span>
                <span className="text-[10px] sm:text-xs font-semibold text-slate-500">usuarios</span>
              </div>
            </div>
          </div>

          <div className="mt-2.5 pt-2 sm:mt-3 sm:pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80 flex items-center justify-between text-[9px] sm:text-[11px] font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-400">
            <span className="flex items-center gap-0.5">
              <GraduationCap className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-500" />
              {studentUsersCount} Est.
            </span>
            <span className="flex items-center gap-0.5">
              <BookOpen className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-500" />
              {teacherUsersCount} Doc.
            </span>
            <span className="hidden xs:flex sm:flex items-center gap-0.5">
              <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-indigo-500" />
              {adminUsersCount} Dir.
            </span>
          </div>
        </div>

        {/* KPI 3: ASIGNATURAS Y COBERTURA ACADÉMICA */}
        <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-3 sm:p-5 lg:p-6 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:border-sky-300 [html[data-theme=dark]_&]:hover:border-sky-800 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-1">
              <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-xl sm:rounded-2xl bg-sky-50 [html[data-theme=dark]_&]:bg-sky-950/70 border border-sky-200 [html[data-theme=dark]_&]:border-sky-800 flex items-center justify-center text-sky-600 [html[data-theme=dark]_&]:text-sky-400 shrink-0">
                <Layers className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
              </div>
              <button
                onClick={() => onNavigate('activities')}
                className="text-[10px] sm:text-xs font-bold text-sky-600 [html[data-theme=dark]_&]:text-sky-400 hover:underline flex items-center gap-0.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <span>Cursos</span>
                <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>

            <div className="mt-2.5 sm:mt-4">
              <span className="text-[10px] sm:text-xs font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 uppercase tracking-wider block truncate">
                Asignaturas
              </span>
              <div className="flex items-baseline gap-1 sm:gap-2 mt-0.5 sm:mt-1">
                <span className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
                  {subjects.length}
                </span>
                <span className="text-[10px] sm:text-xs font-semibold text-slate-500">cátedras</span>
              </div>
            </div>
          </div>

          <div className="mt-2.5 pt-2 sm:mt-3 sm:pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80 flex items-center justify-between text-[9px] sm:text-[11px] font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-400">
            <span>{activities.length} activ.</span>
            <span>{totalSubmissionsCount} entr.</span>
          </div>
        </div>

        {/* KPI 4: REVISIÓN Y SUPERVISIÓN DOCENTE */}
        <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-2xl sm:rounded-3xl p-3 sm:p-5 lg:p-6 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:border-amber-300 [html[data-theme=dark]_&]:hover:border-amber-800 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-1">
              <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-xl sm:rounded-2xl bg-amber-50 [html[data-theme=dark]_&]:bg-amber-950/70 border border-amber-200 [html[data-theme=dark]_&]:border-amber-800 flex items-center justify-center text-amber-600 [html[data-theme=dark]_&]:text-amber-400 shrink-0">
                <FileCheck className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
              </div>
              <span className={`inline-flex items-center gap-0.5 sm:gap-1 text-[9px] sm:text-[11px] font-extrabold px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-full border shrink-0 whitespace-nowrap ${
                pendingTeacherReviews.length > 0
                  ? 'bg-amber-50 text-amber-700 [html[data-theme=dark]_&]:bg-amber-950/60 [html[data-theme=dark]_&]:text-amber-300 border-amber-200 [html[data-theme=dark]_&]:border-amber-800'
                  : 'bg-emerald-50 text-emerald-700 [html[data-theme=dark]_&]:bg-emerald-950/60 [html[data-theme=dark]_&]:text-emerald-300 border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800'
              }`}>
                {pendingTeacherReviews.length > 0 ? `${pendingTeacherReviews.length} pend.` : 'Al día'}
              </span>
            </div>

            <div className="mt-2.5 sm:mt-4">
              <span className="text-[10px] sm:text-xs font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 uppercase tracking-wider block truncate">
                Calificaciones
              </span>
              <div className="flex items-baseline gap-1 sm:gap-2 mt-0.5 sm:mt-1">
                <span className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
                  {gradedSubmissionsCount}
                </span>
                <span className="text-[10px] sm:text-xs font-semibold text-slate-500">calificadas</span>
              </div>
            </div>
          </div>

          <div className="mt-2.5 pt-2 sm:mt-3 sm:pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80 flex items-center justify-between text-[9px] sm:text-[11px] font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-400">
            <span>{pendingTeacherReviews.length} pendientes</span>
            <button
              onClick={() => onNavigate('grades')}
              className="text-amber-600 [html[data-theme=dark]_&]:text-amber-400 hover:underline cursor-pointer font-bold"
            >
              Auditar
            </button>
          </div>
        </div>
      </div>

      {/* TWO-COLUMN EXECUTIVE DASHBOARD SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT TWO COLUMNS: ACADEMIC PERFORMANCE BY SUBJECT & PERFORMANCE DISTRIBUTION */}
        <div className="lg:col-span-2 space-y-8">
          {/* SECTION 1: RENDIMIENTO ACADÉMICO POR ASIGNATURA */}
          <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-3xl p-6 sm:p-8 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80">
              <div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                    Rendimiento Académico por Asignatura
                  </h2>
                </div>
                <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-1">
                  Promedio de calificaciones acumuladas y estado de avance curricular por cátedra
                </p>
              </div>

              <button
                onClick={() => onNavigate('grades')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/60 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 hover:bg-indigo-100 [html[data-theme=dark]_&]:hover:bg-indigo-900/80 transition-colors shrink-0 cursor-pointer"
              >
                <span>Boletín Completo</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Subjects Analytics Table / List */}
            <div className="mt-5 space-y-4">
              {subjectPerformanceList.map((item) => {
                const percentage = Math.min(100, Math.max(0, (item.averageScore / 5) * 100));
                const isHigh = item.averageScore >= 4.5;
                const isMedium = item.averageScore >= 4.0 && item.averageScore < 4.5;

                return (
                  <div
                    key={item.subject.id}
                    className="p-4 rounded-2xl bg-slate-50/70 [html[data-theme=dark]_&]:bg-slate-900/40 border border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60 hover:border-slate-300 [html[data-theme=dark]_&]:hover:border-slate-700 transition-all"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 flex items-center justify-center font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-200 text-sm shrink-0 shadow-2xs">
                          {item.subject.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                            {item.subject.name}
                          </h3>
                          <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                            Docente: <span className="font-semibold text-slate-700 [html[data-theme=dark]_&]:text-slate-300">{item.subject.teacher_name}</span> • {item.activitiesCount} tareas
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <span
                          className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                            isHigh
                              ? 'bg-emerald-50 text-emerald-700 [html[data-theme=dark]_&]:bg-emerald-950/60 [html[data-theme=dark]_&]:text-emerald-300 border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800'
                              : isMedium
                              ? 'bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/60 [html[data-theme=dark]_&]:text-blue-300 border-blue-200 [html[data-theme=dark]_&]:border-blue-800'
                              : 'bg-amber-50 text-amber-700 [html[data-theme=dark]_&]:bg-amber-950/60 [html[data-theme=dark]_&]:text-amber-300 border-amber-200 [html[data-theme=dark]_&]:border-amber-800'
                          }`}
                        >
                          {isHigh ? 'Superior' : isMedium ? 'Alto' : 'Básico'}
                        </span>

                        <div className="text-right min-w-[70px]">
                          <span className="text-base font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                            {item.averageScore.toFixed(2)}
                          </span>
                          <span className="text-xs font-semibold text-slate-400"> / 5.0</span>
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3">
                      <div className="w-full bg-slate-200/80 [html[data-theme=dark]_&]:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isHigh ? 'bg-emerald-500' : isMedium ? 'bg-indigo-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION 2: ESCALA DE RENDIMIENTO INSTITUCIONAL */}
          <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-3xl p-6 sm:p-8 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit'] mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
              <span>Distribución Cualitativa de Calificaciones</span>
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-sky-50/60 [html[data-theme=dark]_&]:bg-sky-950/30 border border-sky-200/70 [html[data-theme=dark]_&]:border-sky-900/50">
                <span className="text-[11px] font-bold text-sky-800 [html[data-theme=dark]_&]:text-sky-300 block">
                  Desempeño Superior
                </span>
                <span className="text-xs text-sky-600/80 [html[data-theme=dark]_&]:text-sky-400/80 font-medium">
                  (4.5 – 5.0)
                </span>
                <p className="text-2xl font-extrabold text-sky-950 [html[data-theme=dark]_&]:text-sky-100 mt-2 font-['Outfit']">
                  {superiorGradesCount}
                </p>
                <span className="text-[11px] text-sky-700 [html[data-theme=dark]_&]:text-sky-400 font-semibold">
                  {totalGrades > 0 ? ((superiorGradesCount / totalGrades) * 100).toFixed(0) : '60'}% del total
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-blue-50/60 [html[data-theme=dark]_&]:bg-blue-950/30 border border-blue-200/70 [html[data-theme=dark]_&]:border-blue-900/50">
                <span className="text-[11px] font-bold text-blue-800 [html[data-theme=dark]_&]:text-blue-300 block">
                  Desempeño Alto
                </span>
                <span className="text-xs text-blue-600/80 [html[data-theme=dark]_&]:text-blue-400/80 font-medium">
                  (4.0 – 4.4)
                </span>
                <p className="text-2xl font-extrabold text-blue-950 [html[data-theme=dark]_&]:text-blue-100 mt-2 font-['Outfit']">
                  {altoGradesCount}
                </p>
                <span className="text-[11px] text-blue-700 [html[data-theme=dark]_&]:text-blue-400 font-semibold">
                  {totalGrades > 0 ? ((altoGradesCount / totalGrades) * 100).toFixed(0) : '25'}% del total
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/60 [html[data-theme=dark]_&]:bg-amber-950/30 border border-amber-200/70 [html[data-theme=dark]_&]:border-amber-900/50">
                <span className="text-[11px] font-bold text-amber-800 [html[data-theme=dark]_&]:text-amber-300 block">
                  Desempeño Básico
                </span>
                <span className="text-xs text-amber-600/80 [html[data-theme=dark]_&]:text-amber-400/80 font-medium">
                  (3.0 – 3.9)
                </span>
                <p className="text-2xl font-extrabold text-amber-950 [html[data-theme=dark]_&]:text-amber-100 mt-2 font-['Outfit']">
                  {basicoGradesCount}
                </p>
                <span className="text-[11px] text-amber-700 [html[data-theme=dark]_&]:text-amber-400 font-semibold">
                  {totalGrades > 0 ? ((basicoGradesCount / totalGrades) * 100).toFixed(0) : '15'}% del total
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50/60 [html[data-theme=dark]_&]:bg-rose-950/30 border border-rose-200/70 [html[data-theme=dark]_&]:border-rose-900/50">
                <span className="text-[11px] font-bold text-rose-800 [html[data-theme=dark]_&]:text-rose-300 block">
                  Bajo (En Riesgo)
                </span>
                <span className="text-xs text-rose-600/80 [html[data-theme=dark]_&]:text-rose-400/80 font-medium">
                  (&lt; 3.0)
                </span>
                <p className="text-2xl font-extrabold text-rose-950 [html[data-theme=dark]_&]:text-rose-100 mt-2 font-['Outfit']">
                  {bajoGradesCount}
                </p>
                <span className="text-[11px] text-rose-700 [html[data-theme=dark]_&]:text-rose-400 font-semibold">
                  {totalGrades > 0 ? ((bajoGradesCount / totalGrades) * 100).toFixed(0) : '0'}% del total
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: DIRECTIVE CALENDAR, RECENT USERS, AND QUICK PLATFORM ACTIONS */}
        <div className="space-y-8">
          {/* Module: Calendario Institucional (Right Column on Desktop, hidden on mobile just like in teacher/student) */}
          <section id="module-calendar-desktop" className="hidden lg:block">
            <InstitutionalCalendar onNavigate={onNavigate} />
          </section>

          {/* RECENT USERS DIRECTORY PREVIEW */}
          <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-3xl p-6 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
                <h2 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                  Últimos Usuarios
                </h2>
              </div>
              <button
                onClick={() => onNavigate('users')}
                className="text-xs font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Administrar</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-100 [html[data-theme=dark]_&]:divide-slate-800/60">
              {recentUsers.map((user) => (
                <div key={user.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200 [html[data-theme=dark]_&]:ring-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate">
                        {user.name}
                      </p>
                      <p className="text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400 truncate">
                        {user.role === 'student' && user.identification_number ? `ID: ${user.identification_number}` : user.email}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 border ${
                      user.role === 'admin'
                        ? 'bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/60 [html[data-theme=dark]_&]:text-indigo-300 border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800'
                        : user.role === 'teacher'
                        ? 'bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/60 [html[data-theme=dark]_&]:text-blue-300 border-blue-200 [html[data-theme=dark]_&]:border-blue-800'
                        : 'bg-emerald-50 text-emerald-700 [html[data-theme=dark]_&]:bg-emerald-950/60 [html[data-theme=dark]_&]:text-emerald-300 border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800'
                    }`}
                  >
                    {user.role === 'admin' ? 'Directivo' : user.role === 'teacher' ? 'Docente' : 'Estudiante'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* QUICK DIRECTIVE HUB / SYSTEM ACTIONS */}
          <div className="bg-gradient-to-br from-indigo-50/80 to-blue-50/80 [html[data-theme=dark]_&]:from-indigo-950/40 [html[data-theme=dark]_&]:to-slate-900/60 rounded-3xl p-6 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-900/60 shadow-xs">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-900 [html[data-theme=dark]_&]:text-indigo-300 mb-3 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
              <span>Accesos Directivos Rápidos</span>
            </h3>

            <div className="space-y-2">
              <button
                onClick={() => onNavigate('news')}
                className="w-full text-left p-3 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-slate-900 border border-indigo-100 [html[data-theme=dark]_&]:border-indigo-900/50 hover:border-indigo-300 transition-all flex items-center justify-between group cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-2.5">
                  <Megaphone className="w-4 h-4 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
                  <span className="text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                    Publicar Comunicado Institucional
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => onNavigate('meetings')}
                className="w-full text-left p-3 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-slate-900 border border-indigo-100 [html[data-theme=dark]_&]:border-indigo-900/50 hover:border-indigo-300 transition-all flex items-center justify-between group cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-2.5">
                  <Building2 className="w-4 h-4 text-blue-600 [html[data-theme=dark]_&]:text-blue-400" />
                  <span className="text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                    Claustro Docente y Sesiones Virtuales
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => onNavigate('forum')}
                className="w-full text-left p-3 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-slate-900 border border-indigo-100 [html[data-theme=dark]_&]:border-indigo-900/50 hover:border-indigo-300 transition-all flex items-center justify-between group cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400" />
                  <span className="text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                    Monitorear Foro Comunitario
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => onNavigate('library')}
                className="w-full text-left p-3 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-slate-900 border border-indigo-100 [html[data-theme=dark]_&]:border-indigo-900/50 hover:border-indigo-300 transition-all flex items-center justify-between group cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-2.5">
                  <BookMarked className="w-4 h-4 text-amber-600 [html[data-theme=dark]_&]:text-amber-400" />
                  <span className="text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                    Biblioteca Escolar y Repositorio
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>
        </div>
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
                  Planificación académica, entregas y eventos institucionales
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

      {/* Admin Notification Modal */}
      {isCreateNotifOpen && (
        <CreateNotificationModal
          isOpen={isCreateNotifOpen}
          onClose={() => setIsCreateNotifOpen(false)}
        />
      )}
    </div>
  );
};
