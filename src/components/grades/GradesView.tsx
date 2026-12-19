import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  FileText,
  Search,
  Users,
  TrendingUp,
  Sparkles,
  Shield,
  BarChart3,
  Filter,
  ArrowUpRight,
  BookOpen,
  AlertCircle,
  GraduationCap,
  X,
  FileCheck,
  ChevronRight,
  RefreshCw,
  Calculator,
  Sliders,
  Target,
  Download,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { Activity, StudentProfile, Submission } from '../../types';
import { GradeModal } from '../submissions/GradeModal';
import { SubmissionModal } from '../submissions/SubmissionModal';
import { ModalPortal } from '../common/ModalPortal';
import { AcademicLifecycleStatus } from './AcademicLifecycleStatus';
import { GradeCalculator } from './GradeCalculator';
import { GradeHistoryChart } from './GradeHistoryChart';
import { exportStudentReportCardPDF, exportTeacherGradesConsolidatedPDF } from '../../utils/pdfReportGenerator';

export const GradesView: React.FC = () => {
  const {
    role,
    currentUser,
    activities,
    submissions,
    grades,
    students,
    subjects,
    currentStudent,
    setCurrentStudentId,
    getActivityById,
    getSubjectById,
    getGradeBySubmissionId,
    getSubmissionForStudentAndActivity,
    academicYear,
    passingThreshold,
    getStudentSubmissions,
    getStudentGrades,
    getStudentGPA,
    getStudentStatus,
    evaluateStudentAnnualPromotion,
    advanceAnnualCycleAllStudents,
    showToast,
  } = useSchool();

  const isAdmin = role === 'admin';
  const isTeacher = role === 'teacher';
  const isStudent = role === 'student';

  // Sub-tabs:
  // Admin: 'audit' (Auditoría de Entregas), 'students' (Consolidado por Estudiante), 'subjects' (Rendimiento por Asignatura), 'calculator' (Calculadora & Simulador)
  const [adminSubTab, setAdminSubTab] = useState<'audit' | 'students' | 'subjects' | 'calculator'>('audit');
  // Student: 'grades' (Boletín oficial), 'calculator' (Calculadora de Notas)
  const [studentSubTab, setStudentSubTab] = useState<'grades' | 'calculator'>('grades');
  const [simSubjectId, setSimSubjectId] = useState<string | undefined>(undefined);
  const [simMode, setSimMode] = useState<'what_if' | 'target_needed'>('what_if');
  const [simTargetScore, setSimTargetScore] = useState<number>(4.5);
  // Teacher: 'grading' (Revisión docente), 'calculator' (Calculadora de Notas)
  const [teacherSubTab, setTeacherSubTab] = useState<'grading' | 'calculator'>('grading');

  // Ensure smooth scroll transition when switching tabs
  React.useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [adminSubTab, studentSubTab, teacherSubTab]);

  // Filter states
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [selectedActivityId, setSelectedActivityId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending_grade' | 'graded'>('all');
  const [performanceFilter, setPerformanceFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [selectedSubmissionForGrade, setSelectedSubmissionForGrade] = useState<{
    submission: Submission;
    activity: Activity;
  } | null>(null);

  const [selectedActivityForEditSubmit, setSelectedActivityForEditSubmit] = useState<Activity | null>(null);
  const [inspectedStudent, setInspectedStudent] = useState<StudentProfile | null>(null);

  // -------------------------------------------------------------
  // INSTITUTIONAL METRICS (100% SYNCHRONIZED WITH VISTA GENERAL)
  // -------------------------------------------------------------
  const totalGrades = grades.length;
  const overallAverageScore =
    totalGrades > 0
      ? (grades.reduce((sum, g) => sum + g.score, 0) / totalGrades).toFixed(1)
      : '0.0';
  const numericOverallAverage = parseFloat(overallAverageScore);

  const superiorGradesCount = grades.filter((g) => g.score >= 4.5).length;
  const altoGradesCount = grades.filter((g) => g.score >= 4.0 && g.score < 4.5).length;
  const basicoGradesCount = grades.filter((g) => g.score >= 3.0 && g.score < 4.0).length;
  const bajoGradesCount = grades.filter((g) => g.score < 3.0).length;

  const approvalRate =
    totalGrades > 0
      ? (((totalGrades - bajoGradesCount) / totalGrades) * 100).toFixed(0)
      : '100';

  const pendingTeacherReviewsCount = submissions.filter(
    (s) => s.status === 'submitted' || s.status === 'late'
  ).length;
  const gradedSubmissionsCount = submissions.filter((s) => s.status === 'graded').length;
  const totalSubmissionsCount = submissions.length;

  // -------------------------------------------------------------
  // STUDENT SPECIFIC DATA (Real calculations, no hardcoded fallbacks)
  // -------------------------------------------------------------
  const studentSubmissions = getStudentSubmissions(currentStudent.id);
  const studentGrades = getStudentGrades(currentStudent.id);
  const numericStudentGpa = getStudentGPA(currentStudent.id);
  const studentGpa = numericStudentGpa !== null ? numericStudentGpa.toFixed(1) : '—';

  // -------------------------------------------------------------
  // FILTERED SUBMISSIONS FOR TEACHER / AUDIT CONSOLE
  // -------------------------------------------------------------
  const filteredAuditSubmissions = submissions.filter((sub) => {
    const activity = getActivityById(sub.activity_id);
    const grade = getGradeBySubmissionId(sub.id);

    // Filter by subject
    if (selectedSubjectId !== 'all' && activity?.subject_id !== selectedSubjectId) {
      return false;
    }

    // Filter by activity
    if (selectedActivityId !== 'all' && sub.activity_id !== selectedActivityId) {
      return false;
    }

    // Filter by status
    if (statusFilter === 'pending_grade' && sub.status === 'graded') return false;
    if (statusFilter === 'graded' && sub.status !== 'graded') return false;

    // Filter by performance bracket
    if (performanceFilter !== 'all') {
      if (!grade) return false;
      if (performanceFilter === 'superior' && grade.score < 4.5) return false;
      if (performanceFilter === 'alto' && (grade.score < 4.0 || grade.score >= 4.5)) return false;
      if (performanceFilter === 'basico' && (grade.score < 3.0 || grade.score >= 4.0)) return false;
      if (performanceFilter === 'bajo' && grade.score >= 3.0) return false;
    }

    // Search term filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const studentNameMatch = sub.student_name.toLowerCase().includes(term);
      const studentEmailMatch =
        sub.student_email.toLowerCase().includes(term) ||
        (sub.student_identification && sub.student_identification.includes(term));
      const activityTitleMatch = activity?.title.toLowerCase().includes(term) || false;
      const teacherNameMatch = activity?.teacher_name.toLowerCase().includes(term) || false;

      if (!studentNameMatch && !studentEmailMatch && !activityTitleMatch && !teacherNameMatch) {
        return false;
      }
    }

    return true;
  });

  const getScoreColor = (score: number, maxScore: number = 5.0) => {
    const ratio = score / maxScore;
    if (ratio >= 0.88) return 'text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400 font-bold';
    if (ratio >= 0.75) return 'text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 font-bold';
    if (ratio >= 0.6) return 'text-amber-600 [html[data-theme=dark]_&]:text-amber-400 font-bold';
    return 'text-rose-600 [html[data-theme=dark]_&]:text-rose-400 font-bold';
  };

  // Performance by subject (aligned with Vista General)
  const subjectPerformanceList = subjects.map((subj) => {
    const subjectActivities = activities.filter((a) => a.subject_id === subj.id);
    const subjectActivityIds = new Set(subjectActivities.map((a) => a.id));
    const subjectSubmissions = submissions.filter((s) => subjectActivityIds.has(s.activity_id));
    const subjectSubmissionIds = new Set(subjectSubmissions.map((s) => s.id));
    const subjectGrades = grades.filter((g) => subjectSubmissionIds.has(g.submission_id));

    const avgScore =
      subjectGrades.length > 0
        ? (subjectGrades.reduce((sum, g) => sum + g.score, 0) / subjectGrades.length).toFixed(1)
        : null;

    return {
      subject: subj,
      activitiesCount: subjectActivities.length,
      submissionsCount: subjectSubmissions.length,
      gradedCount: subjectGrades.length,
      averageScore: avgScore ? parseFloat(avgScore) : null,
      averageScoreString: avgScore || '—',
    };
  });

  // -------------------------------------------------------------
  // PDF REPORT GENERATION HANDLERS (STUDENTS, TEACHERS & DIRECTIVOS)
  // -------------------------------------------------------------
  const handleDownloadStudentPDF = () => {
    try {
      exportStudentReportCardPDF({
        student: currentStudent,
        academicYear,
        gpa: studentGpa,
        subjects,
        activities,
        submissions,
        grades,
      });
      showToast('Boletín oficial de calificaciones en formato PDF descargado con éxito.', 'success');
    } catch (err) {
      console.error('Error generating student PDF:', err);
      showToast('Ocurrió un error al generar el boletín en PDF.', 'error');
    }
  };

  const handleDownloadTeacherPDF = () => {
    try {
      const activeTeacher = currentUser || {
        name: 'Prof. Edaiker Tomás',
        email: 'edaikertomas10@gmail.com',
        specialty: 'Ciencias, Matemáticas & Tecnología',
      };
      exportTeacherGradesConsolidatedPDF({
        teacher: activeTeacher,
        academicYear,
        subjectName: subjects[0]?.name,
        students,
        activities,
        submissions,
        grades,
      });
      showToast('Reporte consolidado docente en formato PDF descargado con éxito.', 'success');
    } catch (err) {
      console.error('Error generating teacher PDF:', err);
      showToast('Ocurrió un error al generar el reporte docente en PDF.', 'error');
    }
  };

  const handleDownloadAdminPDF = () => {
    try {
      exportTeacherGradesConsolidatedPDF({
        teacher: currentUser || { name: 'Dirección Institucional', email: 'admin@students.edu' },
        academicYear,
        subjectName: 'Consolidado Institucional',
        students,
        activities,
        submissions,
        grades,
      });
      showToast('Consolidado general de calificaciones en PDF descargado con éxito.', 'success');
    } catch (err) {
      console.error('Error generating admin PDF:', err);
      showToast('Ocurrió un error al exportar el consolidado general en PDF.', 'error');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn max-w-6xl mx-auto">
      {/* ------------------------------------------------------------- */}
      {/* HEADER SECTION - ADAPTIVE BY ROLE                             */}
      {/* ------------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            {isAdmin ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800">
                <Shield className="w-3.5 h-3.5 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
                <span>Rectoría & Auditoría Académica</span>
              </span>
            ) : isTeacher ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
                <span>Módulo de Evaluación Docente</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-300 border border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800">
                <GraduationCap className="w-3.5 h-3.5 text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400" />
                <span>Boletín del Estudiante</span>
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
            {isAdmin
              ? 'Supervisión Institucional de Calificaciones'
              : isTeacher
              ? 'Módulo de Calificaciones Docente'
              : 'Boletín de Notas y Feedback'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-1">
            {isAdmin
              ? 'Consola central de auditoría de calificaciones, estado de entregas docentes y consolidados por estudiante.'
              : isTeacher
              ? 'Revisa entregas de estudiantes, asigna notas en escala de 5.0 y brinda retroalimentación formativa.'
              : 'Consulta tus calificaciones oficiales, estado de revisión y sugerencias de mejora de tus profesores.'}
          </p>
        </div>

        {/* Action buttons (Download PDF for students, teachers, and admins) */}
        <div className="flex items-center gap-2.5 flex-wrap self-start sm:self-auto">
          {isStudent && (
            <button
              type="button"
              id="btn-download-student-report-pdf"
              onClick={handleDownloadStudentPDF}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs sm:text-sm shadow-xs transition-all cursor-pointer min-h-[42px]"
              title="Descargar boletín oficial de calificaciones en formato PDF"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Descargar Boletín (PDF)</span>
            </button>
          )}

          {isTeacher && (
            <button
              type="button"
              id="btn-download-teacher-report-pdf"
              onClick={handleDownloadTeacherPDF}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs sm:text-sm shadow-xs transition-all cursor-pointer min-h-[42px]"
              title="Descargar reporte consolidado de calificaciones en formato PDF"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Descargar Reporte Docente (PDF)</span>
            </button>
          )}

          {isAdmin && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                id="btn-download-admin-report-pdf"
                onClick={handleDownloadAdminPDF}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs sm:text-sm shadow-xs transition-all cursor-pointer min-h-[42px]"
                title="Descargar consolidado institucional de calificaciones en PDF"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Descargar Consolidado (PDF)</span>
              </button>

              <div className="hidden lg:flex px-3 py-2 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-xs font-semibold text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                  Sincronizado
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* SUMMARY INDICATORS (EXACTLY SYNCED)                           */}
      {/* ------------------------------------------------------------- */}
      {isAdmin ? (
        /* ADMIN KPI GRID - EXACT COHERENCE WITH VISTA GENERAL (4.4, etc.) */
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          {/* Card 1: Promedio General Institucional */}
          <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:border-indigo-300 [html[data-theme=dark]_&]:hover:border-indigo-800 transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1">
              <div className="p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800 shrink-0">
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="text-[9px] sm:text-[11px] font-extrabold px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full bg-emerald-50 [html[data-theme=dark]_&]:bg-emerald-950/60 text-emerald-700 [html[data-theme=dark]_&]:text-emerald-300 border border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800 whitespace-nowrap">
                {approvalRate}%<span className="hidden sm:inline"> Aprobados</span>
              </span>
            </div>
            <div className="mt-2.5 sm:mt-3">
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider block truncate">
                Promedio General
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                  {overallAverageScore}
                </span>
                <span className="text-[11px] sm:text-xs font-semibold text-slate-400">/ 5.0</span>
              </div>
              <p className="text-[9px] sm:text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-1 truncate">
                Nivel {numericOverallAverage >= 4.5 ? 'Superior' : numericOverallAverage >= 4.0 ? 'Alto' : 'Básico'} • {totalGrades} eval.
              </p>
            </div>
          </div>

          {/* Card 2: Entregas Totales */}
          <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:border-blue-300 [html[data-theme=dark]_&]:hover:border-blue-800 transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1">
              <div className="p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl bg-blue-50 [html[data-theme=dark]_&]:bg-blue-950/80 text-blue-600 [html[data-theme=dark]_&]:text-blue-400 border border-blue-200 [html[data-theme=dark]_&]:border-blue-800 shrink-0">
                <Users className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="text-[9px] sm:text-[11px] font-bold px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-full bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 whitespace-nowrap">
                {activities.length} activ.
              </span>
            </div>
            <div className="mt-2.5 sm:mt-3">
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider block truncate">
                Entregas Totales
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                  {totalSubmissionsCount}
                </span>
                <span className="text-[10px] sm:text-xs font-semibold text-slate-400">recibidas</span>
              </div>
              <p className="text-[9px] sm:text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-1 truncate">
                De {students.length} estudiantes
              </p>
            </div>
          </div>

          {/* Card 3: Por Calificar (Seguimiento Docente) */}
          <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:border-amber-300 [html[data-theme=dark]_&]:hover:border-amber-800 transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1">
              <div className="p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl bg-amber-50 [html[data-theme=dark]_&]:bg-amber-950/80 text-amber-600 [html[data-theme=dark]_&]:text-amber-400 border border-amber-200 [html[data-theme=dark]_&]:border-amber-800 shrink-0">
                <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="text-[9px] sm:text-[11px] font-extrabold px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full bg-amber-50 text-amber-700 [html[data-theme=dark]_&]:bg-amber-950/60 [html[data-theme=dark]_&]:text-amber-300 border border-amber-200 [html[data-theme=dark]_&]:border-amber-800 whitespace-nowrap">
                {pendingTeacherReviewsCount > 0 ? 'En proceso' : 'Al día'}
              </span>
            </div>
            <div className="mt-2.5 sm:mt-3">
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider block truncate">
                Por Calificar
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-amber-600 [html[data-theme=dark]_&]:text-amber-400 font-['Outfit']">
                  {pendingTeacherReviewsCount}
                </span>
                <span className="text-[10px] sm:text-xs font-semibold text-slate-400">pendientes</span>
              </div>
              <p className="text-[9px] sm:text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-1 truncate">
                Revisión docente
              </p>
            </div>
          </div>

          {/* Card 4: Calificadas y Asentadas */}
          <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:border-emerald-300 [html[data-theme=dark]_&]:hover:border-emerald-800 transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1">
              <div className="p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl bg-emerald-50 [html[data-theme=dark]_&]:bg-emerald-950/80 text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400 border border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800 shrink-0">
                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="text-[9px] sm:text-[11px] font-bold px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-full bg-emerald-50 text-emerald-700 [html[data-theme=dark]_&]:bg-emerald-950/60 [html[data-theme=dark]_&]:text-emerald-300 border border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800 whitespace-nowrap">
                {superiorGradesCount} Sup. • {altoGradesCount} Alto
              </span>
            </div>
            <div className="mt-2.5 sm:mt-3">
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider block truncate">
                Calificadas
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400 font-['Outfit']">
                  {gradedSubmissionsCount}
                </span>
                <span className="text-[10px] sm:text-xs font-semibold text-slate-400">asentadas</span>
              </div>
              <p className="text-[9px] sm:text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-1 truncate">
                En boletín oficial
              </p>
            </div>
          </div>
        </div>
      ) : isTeacher ? (
        /* TEACHER KPI GRID */
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-indigo-50 text-indigo-600 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-400 shrink-0">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] sm:text-xs text-slate-400 font-medium block truncate">Promedio</span>
              <p className="text-base sm:text-xl font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                {overallAverageScore} <span className="text-[10px] sm:text-xs font-normal text-slate-400">/ 5.0</span>
              </p>
            </div>
          </div>

          <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-blue-50 text-blue-600 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-400 shrink-0">
              <Users className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] sm:text-xs text-slate-400 font-medium block truncate">Entregas</span>
              <p className="text-base sm:text-xl font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                {submissions.length}
              </p>
            </div>
          </div>

          <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-amber-50 text-amber-600 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-400 shrink-0">
              <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] sm:text-xs text-slate-400 font-medium block truncate">Por Calificar</span>
              <p className="text-base sm:text-xl font-bold text-amber-600 [html[data-theme=dark]_&]:text-amber-400">
                {submissions.filter((s) => s.status !== 'graded').length}
              </p>
            </div>
          </div>

          <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-emerald-50 text-emerald-600 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-400 shrink-0">
              <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] sm:text-xs text-slate-400 font-medium block truncate">Calificadas</span>
              <p className="text-base sm:text-xl font-bold text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400">
                {grades.length}
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* STUDENT VIEW - SEGUIMIENTO DE VIDA ACADÉMICA Y ESTADO */
        <div className="space-y-4">
          {/* Main Academic Lifecycle Status Banner & Gauge */}
          <AcademicLifecycleStatus student={currentStudent} />

          {/* STUDENT KPI GRID - REAL STUDENT GPA & SIMULATOR LAUNCHER */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-400">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-slate-400 font-medium">Mi Promedio GPA</span>
                <p className="text-xl font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                  {studentGpa} {studentGpa !== '—' && <span className="text-xs text-slate-400 font-normal">/ 5.0</span>}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-400">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-slate-400 font-medium">Notas Asignadas</span>
                <p className="text-xl font-bold text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400">
                  {studentGrades.length}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-400">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-slate-400 font-medium">En Revisión</span>
                <p className="text-xl font-bold text-amber-600 [html[data-theme=dark]_&]:text-amber-400">
                  {studentSubmissions.filter((s) => s.status !== 'graded').length}
                </p>
              </div>
            </div>

            <button
              type="button"
              id="btn-kpi-grade-calculator"
              onClick={() => setStudentSubTab('calculator')}
              className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/40 [html[data-theme=dark]_&]:from-indigo-950/40 [html[data-theme=dark]_&]:via-[#0f172a] [html[data-theme=dark]_&]:to-blue-950/20 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800/80 hover:border-indigo-400 [html[data-theme=dark]_&]:hover:border-indigo-600 transition-all text-left flex items-center justify-between gap-3 group cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-xs group-hover:scale-105 transition-transform shrink-0">
                  <Calculator className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider font-extrabold text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 block truncate">
                    Calculadora & Cargar Notas
                  </span>
                  <p className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate">
                    ¿En cuánto me queda la materia?
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-indigo-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
            </button>
          </div>

          {/* Visual Performance History (Gráfica de rendimiento) */}
          <GradeHistoryChart
            grades={studentGrades}
            activities={activities}
            subjects={subjects}
          />
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* ADMIN SUPERVISION TABS & VIEWS                                 */}
      {/* ------------------------------------------------------------- */}
      {isAdmin && (
        <div className="space-y-5">
          {/* Sub Navigation Bar */}
          <div className="flex items-center justify-between border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 pb-2">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                id="tab-admin-audit"
                onClick={() => setAdminSubTab('audit')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                  adminSubTab === 'audit'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800'
                }`}
              >
                <FileCheck className="w-4 h-4" />
                <span>Auditoría de Entregas y Calificaciones</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    adminSubTab === 'audit' ? 'bg-white/20 text-white' : 'bg-slate-200 [html[data-theme=dark]_&]:bg-slate-700'
                  }`}
                >
                  {submissions.length}
                </span>
              </button>

              <button
                id="tab-admin-students"
                onClick={() => setAdminSubTab('students')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                  adminSubTab === 'students'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Consolidado por Estudiante</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    adminSubTab === 'students' ? 'bg-white/20 text-white' : 'bg-slate-200 [html[data-theme=dark]_&]:bg-slate-700'
                  }`}
                >
                  {students.length}
                </span>
              </button>

              <button
                id="tab-admin-subjects"
                onClick={() => setAdminSubTab('subjects')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                  adminSubTab === 'subjects'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Rendimiento por Asignatura</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    adminSubTab === 'subjects' ? 'bg-white/20 text-white' : 'bg-slate-200 [html[data-theme=dark]_&]:bg-slate-700'
                  }`}
                >
                  {subjects.length}
                </span>
              </button>

              <button
                id="tab-admin-calculator"
                onClick={() => setAdminSubTab('calculator')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                  adminSubTab === 'calculator'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800'
                }`}
              >
                <Calculator className="w-4 h-4" />
                <span>Calculadora & Simulador</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    adminSubTab === 'calculator' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800 [html[data-theme=dark]_&]:bg-emerald-950 [html[data-theme=dark]_&]:text-emerald-300'
                  }`}
                >
                  Meta 4.0
                </span>
              </button>
            </div>
          </div>

          {/* ------------------------------------------------------------- */}
          {/* SUB-VIEW 1: AUDITORÍA DE ENTREGAS & CALIFICACIONES             */}
          {/* ------------------------------------------------------------- */}
          {adminSubTab === 'audit' && (
            <div className="space-y-4">
              {/* Filter and Search Bar */}
              <div className="p-4 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-2xs">
                {/* Subject Filter */}
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Asignatura
                  </label>
                  <select
                    aria-label="Filtrar por asignatura"
                    value={selectedSubjectId}
                    onChange={(e) => {
                      setSelectedSubjectId(e.target.value);
                      setSelectedActivityId('all');
                    }}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="all">Todas las Asignaturas ({subjects.length})</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Status Filter */}
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Estado de Calificación
                  </label>
                  <select
                    aria-label="Filtrar por estado"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="all">Todos los estados</option>
                    <option value="pending_grade">Pendientes de Calificar ({pendingTeacherReviewsCount})</option>
                    <option value="graded">Calificadas en Boletín ({gradedSubmissionsCount})</option>
                  </select>
                </div>

                {/* Performance Filter */}
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Rango Cualitativo
                  </label>
                  <select
                    aria-label="Filtrar por rango"
                    value={performanceFilter}
                    onChange={(e) => setPerformanceFilter(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="all">Todos los rangos</option>
                    <option value="superior">Superior (4.5 – 5.0)</option>
                    <option value="alto">Alto (4.0 – 4.4)</option>
                    <option value="basico">Básico (3.0 – 3.9)</option>
                    <option value="bajo">Bajo (&lt; 3.0)</option>
                  </select>
                </div>

                {/* Search Term */}
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Búsqueda
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Estudiante o actividad..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Submissions Table */}
              {filteredAuditSubmissions.length === 0 ? (
                <div className="p-12 text-center rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-dashed border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
                  <FileText className="w-12 h-12 text-slate-300 [html[data-theme=dark]_&]:text-slate-600 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 font-['Outfit']">
                    No se encontraron entregas con los filtros actuales
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    Intenta restablecer los filtros de búsqueda o seleccionar otra asignatura.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50/70 [html[data-theme=dark]_&]:bg-slate-900/60 text-slate-500 [html[data-theme=dark]_&]:text-slate-400 font-bold uppercase tracking-wider text-[11px]">
                        <th className="p-3.5 pl-5">Estudiante</th>
                        <th className="p-3.5">Asignatura / Actividad</th>
                        <th className="p-3.5">Docente</th>
                        <th className="p-3.5">Entrega</th>
                        <th className="p-3.5">Adjunto</th>
                        <th className="p-3.5">Nota Oficial</th>
                        <th className="p-3.5">Retroalimentación</th>
                        <th className="p-3.5 text-right pr-5">Acción Directiva</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 [html[data-theme=dark]_&]:divide-slate-800/80">
                      {filteredAuditSubmissions.map((sub) => {
                        const activity = getActivityById(sub.activity_id);
                        const subject = activity ? getSubjectById(activity.subject_id) : null;
                        const grade = getGradeBySubmissionId(sub.id);

                        return (
                          <tr
                            key={sub.id}
                            className="hover:bg-slate-50/80 [html[data-theme=dark]_&]:hover:bg-slate-850/60 transition-colors"
                          >
                            {/* Estudiante */}
                            <td className="p-3.5 pl-5">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={
                                    sub.student_avatar ||
                                    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
                                  }
                                  alt={sub.student_name}
                                  className="w-8 h-8 rounded-xl object-cover border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 shrink-0"
                                />
                                <div>
                                  <strong className="block text-slate-900 [html[data-theme=dark]_&]:text-white text-xs font-semibold">
                                    {sub.student_name}
                                  </strong>
                                  <span className="text-[10px] text-slate-400 font-mono">
                                    {sub.student_identification ? `ID: ${sub.student_identification}` : sub.student_email}
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* Asignatura y Actividad */}
                            <td className="p-3.5 max-w-[200px]">
                              <div className="space-y-1">
                                {subject && (
                                  <span
                                    className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold text-white tracking-wide"
                                    style={{ backgroundColor: subject.color }}
                                  >
                                    {subject.name}
                                  </span>
                                )}
                                <p className="font-semibold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 line-clamp-1">
                                  {activity?.title || 'Actividad'}
                                </p>
                              </div>
                            </td>

                            {/* Docente */}
                            <td className="p-3.5 text-slate-600 [html[data-theme=dark]_&]:text-slate-400">
                              <span className="font-medium text-xs">{activity?.teacher_name || 'Profesor'}</span>
                            </td>

                            {/* Fecha */}
                            <td className="p-3.5 text-slate-500 text-[11px] whitespace-nowrap">
                              {new Date(sub.submitted_at).toLocaleDateString('es-CO', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </td>

                            {/* Archivo */}
                            <td className="p-3.5">
                              {sub.file_name ? (
                                <button
                                  type="button"
                                  onClick={() => showToast(`Archivo adjunto: ${sub.file_name}`, 'info')}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 hover:underline max-w-[120px] truncate text-[11px] cursor-pointer"
                                >
                                  <FileText className="w-3 h-3 flex-shrink-0" />
                                  <span className="truncate">{sub.file_name}</span>
                                </button>
                              ) : (
                                <span className="text-slate-400 text-[11px]">Texto en plataforma</span>
                              )}
                            </td>

                            {/* Nota */}
                            <td className="p-3.5">
                              {grade ? (
                                <div className="flex items-center gap-1.5">
                                  <span className={`text-sm ${getScoreColor(grade.score, activity?.max_score)}`}>
                                    {grade.score.toFixed(1)}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-semibold">
                                    / {activity?.max_score || 5.0}
                                  </span>
                                  <span
                                    className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded ${
                                      grade.score >= 4.5
                                        ? 'bg-emerald-50 text-emerald-700 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-300'
                                        : grade.score >= 4.0
                                        ? 'bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-300'
                                        : 'bg-amber-50 text-amber-700 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-300'
                                    }`}
                                  >
                                    {grade.score >= 4.5 ? 'Superior' : grade.score >= 4.0 ? 'Alto' : 'Básico'}
                                  </span>
                                </div>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-700 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-300 border border-amber-200 [html[data-theme=dark]_&]:border-amber-800">
                                  <Clock className="w-2.5 h-2.5" />
                                  Pendiente
                                </span>
                              )}
                            </td>

                            {/* Feedback */}
                            <td className="p-3.5 max-w-[170px]">
                              {grade?.feedback ? (
                                <p className="text-slate-500 [html[data-theme=dark]_&]:text-slate-400 line-clamp-2 italic text-[11px]">
                                  "{grade.feedback}"
                                </p>
                              ) : (
                                <span className="text-slate-400 text-[11px]">—</span>
                              )}
                            </td>

                            {/* Acción Directiva */}
                            <td className="p-3.5 text-right pr-5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  if (activity) {
                                    setSelectedSubmissionForGrade({
                                      submission: sub,
                                      activity,
                                    });
                                  }
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                  grade
                                    ? 'bg-slate-100 text-slate-700 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-200'
                                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                                }`}
                              >
                                {grade ? 'Auditar / Editar' : 'Supervisar / Calificar'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ------------------------------------------------------------- */}
          {/* SUB-VIEW 2: CONSOLIDADO POR ESTUDIANTE (SÁBANA DE NOTAS)       */}
          {/* ------------------------------------------------------------- */}
          {adminSubTab === 'students' && (
            <div className="space-y-4">
              <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-3xl p-5 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                    Sábana de Rendimiento y Promedios por Estudiante
                  </h3>
                  <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-0.5">
                    Promedios GPA acumulados individualmente calculados de las evaluaciones asentadas en la plataforma.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <span className="text-xs font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 px-3 py-1 rounded-xl border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800/80">
                    {students.length} estudiantes registrados
                  </span>
                  <button
                    type="button"
                    onClick={() => advanceAnnualCycleAllStudents()}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer"
                    title="Ejecutar la función invisible anual para todos los estudiantes (≥3.2 ascienden, <3.2 repiten)"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Cierre Anual & Promoción ({academicYear})</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {students.map((st) => {
                  const studentSubs = getStudentSubmissions(st.id);
                  const studentGradesList = getStudentGrades(st.id);
                  const numericAvg = getStudentGPA(st.id);
                  const studentAvg = numericAvg !== null ? numericAvg.toFixed(1) : null;
                  const stStatus = getStudentStatus(st.id);

                  return (
                    <div
                      key={st.id}
                      className="p-5 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:border-indigo-300 [html[data-theme=dark]_&]:hover:border-indigo-800 transition-all flex flex-col justify-between"
                    >
                      <div>
                        {/* Top: Student Header */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={st.avatar}
                              alt={st.name}
                              className="w-11 h-11 rounded-2xl object-cover border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 shadow-2xs shrink-0"
                            />
                            <div>
                              <h4 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                                {st.name}
                              </h4>
                              <span className="text-[11px] text-slate-400 block font-mono">
                                {st.identification_number ? `ID: ${st.identification_number}` : st.email}
                              </span>
                              <span className="text-[10px] font-semibold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400">
                                {st.grade_level}
                              </span>
                            </div>
                          </div>

                          {/* Student GPA Badge */}
                          <div className="text-right">
                            {studentAvg ? (
                              <div className="inline-flex flex-col items-end">
                                <span
                                  className={`text-xl font-extrabold font-['Outfit'] ${stStatus.colorClass}`}
                                >
                                  {studentAvg}{' '}
                                  <span className="text-xs font-semibold text-slate-400">/ 5.0</span>
                                </span>
                                <span
                                  className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full border mt-0.5 ${stStatus.badgeClass}`}
                                >
                                  {stStatus.headline}
                                </span>
                              </div>
                            ) : (
                              <span className="px-2.5 py-1 rounded-xl text-[10px] font-bold bg-slate-100 text-slate-500 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-400">
                                Sin evaluaciones
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Middle Stats */}
                        <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80 text-center">
                          <div className="p-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60">
                            <span className="text-[10px] text-slate-400 block font-medium">Entregas</span>
                            <strong className="text-xs text-slate-900 [html[data-theme=dark]_&]:text-white">
                              {studentSubs.length}
                            </strong>
                          </div>
                          <div className="p-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60">
                            <span className="text-[10px] text-slate-400 block font-medium">Calificadas</span>
                            <strong className="text-xs text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400">
                              {studentGradesList.length}
                            </strong>
                          </div>
                          <div className="p-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60">
                            <span className="text-[10px] text-slate-400 block font-medium">En Revisión</span>
                            <strong className="text-xs text-amber-600 [html[data-theme=dark]_&]:text-amber-400">
                              {studentSubs.filter((s) => s.status !== 'graded').length}
                            </strong>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="mt-3">
                          <div className="w-full bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                numericAvg >= 4.5
                                  ? 'bg-emerald-500'
                                  : numericAvg >= 4.0
                                  ? 'bg-indigo-500'
                                  : numericAvg >= 3.0
                                  ? 'bg-amber-500'
                                  : 'bg-slate-300'
                              }`}
                              style={{ width: `${studentAvg ? (numericAvg / 5) * 100 : 0}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Footer: Action Button */}
                      <div className="mt-4 pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80 flex items-center justify-between">
                        <span className="text-[11px] text-slate-400 font-medium">
                          {studentGradesList.length > 0
                            ? `Última nota: ${studentGradesList[studentGradesList.length - 1].score.toFixed(1)}`
                            : 'Pendiente de calificación'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setInspectedStudent(st)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 hover:underline cursor-pointer"
                        >
                          <span>Ver Expediente Completo</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------- */}
          {/* SUB-VIEW 3: RENDIMIENTO POR ASIGNATURA                        */}
          {/* ------------------------------------------------------------- */}
          {adminSubTab === 'subjects' && (
            <div className="space-y-4">
              <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-3xl p-5 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                    Rendimiento Institucional por Cátedra
                  </h3>
                  <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-0.5">
                    Promedio consolidado y balance de actividades entregadas en cada materia.
                  </p>
                </div>
                <span className="text-xs font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 px-3 py-1 rounded-xl border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800/80 self-start sm:self-auto">
                  {subjects.length} cátedras activas
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {subjectPerformanceList.map((item) => {
                  const hasGrades = item.averageScore !== null;
                  const percentage = hasGrades ? (item.averageScore! / 5) * 100 : 0;
                  const isHigh = hasGrades && item.averageScore! >= 4.5;
                  const isMedium = hasGrades && item.averageScore! >= 4.0 && item.averageScore! < 4.5;

                  return (
                    <div
                      key={item.subject.id}
                      className="p-5 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:border-indigo-300 [html[data-theme=dark]_&]:hover:border-indigo-800 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-white text-sm shrink-0 shadow-2xs"
                              style={{ backgroundColor: item.subject.color }}
                            >
                              {item.subject.name.substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                                {item.subject.name}
                              </h4>
                              <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                                Docente: <span className="font-semibold text-slate-700 [html[data-theme=dark]_&]:text-slate-300">{item.subject.teacherName}</span>
                              </p>
                            </div>
                          </div>

                          <div className="text-right">
                            {hasGrades ? (
                              <div>
                                <span className="text-xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                                  {item.averageScoreString}
                                </span>
                                <span className="text-xs text-slate-400 font-semibold"> / 5.0</span>
                              </div>
                            ) : (
                              <span className="text-[11px] font-semibold text-slate-400">
                                Sin evaluaciones
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Progress bar */}
                        <div className="mt-4">
                          <div className="w-full bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isHigh ? 'bg-emerald-500' : isMedium ? 'bg-indigo-500' : 'bg-amber-500'
                              }`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>

                        {/* Counters */}
                        <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                          <div className="p-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60">
                            <span className="text-[10px] text-slate-400 block font-medium">Actividades</span>
                            <strong className="text-xs text-slate-900 [html[data-theme=dark]_&]:text-white">
                              {item.activitiesCount}
                            </strong>
                          </div>
                          <div className="p-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60">
                            <span className="text-[10px] text-slate-400 block font-medium">Entregas</span>
                            <strong className="text-xs text-slate-900 [html[data-theme=dark]_&]:text-white">
                              {item.submissionsCount}
                            </strong>
                          </div>
                          <div className="p-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60">
                            <span className="text-[10px] text-slate-400 block font-medium">Evaluadas</span>
                            <strong className="text-xs text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400">
                              {item.gradedCount}
                            </strong>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80 flex items-center justify-between">
                        <span className="text-[11px] text-slate-400">
                          {item.gradedCount > 0 ? `${item.gradedCount} notas asentadas` : 'Pendiente de revisión'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSubjectId(item.subject.id);
                            setAdminSubTab('audit');
                          }}
                          className="text-xs font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <span>Auditar entregas</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ------------------------------------------------------------- */}
          {/* SUB-VIEW 4: CALCULADORA DE NOTAS & SIMULADOR                   */}
          {/* ------------------------------------------------------------- */}
          {adminSubTab === 'calculator' && (
            <GradeCalculator onBackToGrades={() => setAdminSubTab('audit')} />
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* TEACHER MODE: Clean Submissions Table & Calculator             */}
      {/* ------------------------------------------------------------- */}
      {isTeacher && (
        <div className="space-y-4">
          {/* Sub Navigation Bar for Teachers */}
          <div className="flex items-center justify-between border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 pb-2">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setTeacherSubTab('grading')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                  teacherSubTab === 'grading'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800'
                }`}
              >
                <FileCheck className="w-4 h-4" />
                <span>Revisión de Entregas</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    teacherSubTab === 'grading' ? 'bg-white/20 text-white' : 'bg-slate-200 [html[data-theme=dark]_&]:bg-slate-700'
                  }`}
                >
                  {submissions.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTeacherSubTab('calculator')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                  teacherSubTab === 'calculator'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800'
                }`}
              >
                <Calculator className="w-4 h-4" />
                <span>Calculadora & Simulador</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    teacherSubTab === 'calculator' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800 [html[data-theme=dark]_&]:bg-emerald-950 [html[data-theme=dark]_&]:text-emerald-300'
                  }`}
                >
                  Meta 4.0
                </span>
              </button>
            </div>
          </div>

          {teacherSubTab === 'calculator' ? (
            <GradeCalculator onBackToGrades={() => setTeacherSubTab('grading')} />
          ) : (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2.5 shadow-2xs">
            <select
              aria-label="Filtrar por actividad"
              value={selectedActivityId}
              onChange={(e) => setSelectedActivityId(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">Todas las Actividades ({activities.length})</option>
              {activities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full px-3 py-1.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">Todos los estados</option>
              <option value="pending_grade">Pendientes</option>
              <option value="graded">Calificadas</option>
            </select>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar estudiante..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {filteredAuditSubmissions.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-dashed border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
              <FileText className="w-10 h-10 text-slate-300 [html[data-theme=dark]_&]:text-slate-600 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                No hay entregas pendientes
              </h3>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50/50 [html[data-theme=dark]_&]:bg-slate-900/50 text-slate-500 [html[data-theme=dark]_&]:text-slate-400 font-semibold">
                    <th className="p-3 pl-4">Estudiante</th>
                    <th className="p-3">Actividad</th>
                    <th className="p-3">Fecha</th>
                    <th className="p-3">Archivo</th>
                    <th className="p-3">Nota</th>
                    <th className="p-3">Feedback</th>
                    <th className="p-3 text-right pr-4">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 [html[data-theme=dark]_&]:divide-slate-800">
                  {filteredAuditSubmissions.map((sub) => {
                    const activity = getActivityById(sub.activity_id);
                    const grade = getGradeBySubmissionId(sub.id);

                    return (
                      <tr
                        key={sub.id}
                        className="hover:bg-slate-50/80 [html[data-theme=dark]_&]:hover:bg-slate-850/60 transition-colors"
                      >
                        <td className="p-3 pl-4">
                          <div className="flex items-center gap-2">
                            <img
                              src={
                                sub.student_avatar ||
                                'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
                              }
                              alt={sub.student_name}
                              className="w-7 h-7 rounded-lg object-cover"
                            />
                            <div>
                              <strong className="block text-slate-900 [html[data-theme=dark]_&]:text-white text-xs">
                                {sub.student_name}
                              </strong>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {sub.student_identification ? `ID: ${sub.student_identification}` : sub.student_email}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="p-3">
                          <span className="font-medium text-slate-800 [html[data-theme=dark]_&]:text-slate-200 line-clamp-1 max-w-[160px]">
                            {activity?.title || 'Actividad'}
                          </span>
                        </td>

                        <td className="p-3 text-slate-500">
                          {new Date(sub.submitted_at).toLocaleDateString('es-CO', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </td>

                        <td className="p-3">
                          {sub.file_name ? (
                            <button
                              type="button"
                              onClick={() => showToast(`Archivo: ${sub.file_name}`, 'info')}
                              className="flex items-center gap-1 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 hover:underline max-w-[120px] truncate cursor-pointer"
                            >
                              <FileText className="w-3 h-3 flex-shrink-0" />
                              <span className="truncate">{sub.file_name}</span>
                            </button>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Texto</span>
                          )}
                        </td>

                        <td className="p-3">
                          {grade ? (
                            <span className={`text-xs ${getScoreColor(grade.score, activity?.max_score)}`}>
                              {grade.score.toFixed(1)} / {activity?.max_score || 5.0}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-300">
                              Pendiente
                            </span>
                          )}
                        </td>

                        <td className="p-3 max-w-[160px]">
                          {grade?.feedback ? (
                            <p className="text-slate-500 [html[data-theme=dark]_&]:text-slate-400 line-clamp-1 italic text-[11px]">
                              "{grade.feedback}"
                            </p>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        <td className="p-3 text-right pr-4">
                          <button
                            type="button"
                            onClick={() => {
                              if (activity) {
                                setSelectedSubmissionForGrade({
                                  submission: sub,
                                  activity,
                                });
                              }
                            }}
                            className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              grade
                                ? 'bg-slate-100 text-slate-700 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-200'
                                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs'
                            }`}
                          >
                            {grade ? 'Editar' : 'Calificar'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* STUDENT MODE: Modular Clean Grades & Calculator                */}
      {/* ------------------------------------------------------------- */}
      {isStudent && (
        <div className="space-y-4">
          {/* Sub Navigation Bar for Students */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 pb-3 gap-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                id="tab-student-grades"
                type="button"
                onClick={() => setStudentSubTab('grades')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                  studentSubTab === 'grades'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800'
                }`}
              >
                <FileCheck className="w-4 h-4" />
                <span>Boletín Oficial de Notas</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    studentSubTab === 'grades' ? 'bg-white/20 text-white' : 'bg-slate-200 [html[data-theme=dark]_&]:bg-slate-700'
                  }`}
                >
                  {studentGrades.length}
                </span>
              </button>

              <button
                id="tab-student-calculator"
                type="button"
                onClick={() => setStudentSubTab('calculator')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                  studentSubTab === 'calculator'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800'
                }`}
              >
                <Calculator className="w-4 h-4" />
                <span>Calculadora & Cargar Notas</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 [html[data-theme=dark]_&]:bg-amber-950 [html[data-theme=dark]_&]:text-amber-300 font-bold">
                  ¿En cuánto me queda?
                </span>
              </button>
            </div>

            {studentSubTab === 'grades' ? (
              <button
                type="button"
                onClick={() => setStudentSubTab('calculator')}
                className="text-xs font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 hover:underline flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>"¿Si saco esto, en cuánto me queda la materia?" Calcular o Cargar Notas →</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStudentSubTab('grades')}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 [html[data-theme=dark]_&]:hover:text-white flex items-center gap-1 cursor-pointer self-start sm:self-auto"
              >
                <span>Volver a mis notas</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {studentSubTab === 'calculator' ? (
            <GradeCalculator
              onBackToGrades={() => setStudentSubTab('grades')}
              initialSubjectId={simSubjectId}
              initialMode={simMode}
              initialTargetScore={simTargetScore}
            />
          ) : (
            <div className="space-y-3">
              {activities.map((act) => {
                const subject = getSubjectById(act.subject_id);
                const submission = getSubmissionForStudentAndActivity(currentStudent.id, act.id);
                const grade = submission ? getGradeBySubmissionId(submission.id) : null;

                return (
                  <div
                    key={act.id}
                    id={`student-grade-item-${act.id}`}
                    className="p-4 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white"
                          style={{ backgroundColor: subject?.color || '#4f46e5' }}
                        >
                          {subject?.name || 'Materia'}
                        </span>
                        <span className="text-xs text-slate-400">{act.teacher_name}</span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                        {act.title}
                      </h3>

                      {grade && (
                        <div className="p-2.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/80 border border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60 mt-1">
                          <div className="flex items-center gap-1 text-[11px] font-semibold text-indigo-700 [html[data-theme=dark]_&]:text-indigo-400 mb-0.5">
                            <Sparkles className="w-3 h-3 text-amber-500" />
                            <span>Comentario docente:</span>
                          </div>
                          <p className="text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-300 italic">
                            "{grade.feedback}"
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
                      <div>
                        {grade ? (
                          <span className={`text-xl ${getScoreColor(grade.score, act.max_score)}`}>
                            {grade.score.toFixed(1)} / {act.max_score}
                          </span>
                        ) : submission ? (
                          <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300">
                            En revisión
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-300">
                            Pendiente
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSimSubjectId(act.subject_id);
                            setSimMode('what_if');
                            setStudentSubTab('calculator');
                          }}
                          className="px-2.5 py-1 rounded-xl text-xs font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 bg-indigo-50/80 [html[data-theme=dark]_&]:bg-indigo-950/60 hover:bg-indigo-100 transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                          title={`Simular "¿En cuánto me queda ${subject?.name || 'la materia'}?"`}
                        >
                          <Sparkles className="w-3 h-3 text-amber-500" />
                          <span>Simular</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSimSubjectId(act.subject_id);
                            setSimMode('target_needed');
                            setSimTargetScore(4.5);
                            setStudentSubTab('calculator');
                          }}
                          className="px-2.5 py-1 rounded-xl text-xs font-bold text-amber-700 [html[data-theme=dark]_&]:text-amber-300 bg-amber-50 [html[data-theme=dark]_&]:bg-amber-950/60 hover:bg-amber-100 transition-colors cursor-pointer hidden md:flex items-center gap-1 shadow-2xs"
                          title={`Calcular qué nota necesito para pasar con 4.5 en ${subject?.name || 'la materia'}`}
                        >
                          <Target className="w-3 h-3" />
                          <span>Pasar con 4.5</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedActivityForEditSubmit(act)}
                          className="px-3 py-1 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 transition-colors cursor-pointer"
                        >
                          {submission ? 'Ver entrega' : 'Entregar'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* STUDENT EXPEDIENTE MODAL (FOR ADMIN INSPECTION)                */}
      {/* ------------------------------------------------------------- */}
      <ModalPortal
        isOpen={!!inspectedStudent}
        onClose={() => setInspectedStudent(null)}
        maxWidthClass="max-w-3xl"
        ariaLabel="Expediente del Estudiante"
      >
        {inspectedStudent && (
          <div className="p-6 space-y-6">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
              <div className="flex items-center gap-3">
                <img
                  src={inspectedStudent.avatar}
                  alt={inspectedStudent.name}
                  className="w-12 h-12 rounded-2xl object-cover border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 shadow-xs"
                />
                <div>
                  <h3 className="text-lg font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                    {inspectedStudent.name}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {inspectedStudent.identification_number ? `ID: ${inspectedStudent.identification_number} • ` : (inspectedStudent.email ? `${inspectedStudent.email} • ` : '')}{inspectedStudent.grade_level}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const stGpaNum = getStudentGPA(inspectedStudent.id);
                    exportStudentReportCardPDF({
                      student: inspectedStudent,
                      academicYear,
                      gpa: stGpaNum !== null ? stGpaNum.toFixed(1) : '—',
                      subjects,
                      activities,
                      submissions,
                      grades,
                    });
                    showToast(`Boletín en PDF de ${inspectedStudent.name} descargado exitosamente.`, 'success');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                  title="Descargar boletín de calificaciones en PDF"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Descargar Boletín (PDF)</span>
                  <span className="sm:hidden">PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectedStudent(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Student Academic Lifecycle Status Banner & Gauge */}
            <AcademicLifecycleStatus student={inspectedStudent} />

            {/* Student Specific Submissions Breakdown */}
            {(() => {
              const stSubs = getStudentSubmissions(inspectedStudent.id);
              const stGrades = getStudentGrades(inspectedStudent.id);
              const stGpaNum = getStudentGPA(inspectedStudent.id);
              const stAvg = stGpaNum !== null ? stGpaNum.toFixed(1) : '—';

              return (
                <div className="space-y-4">
                  {/* Summary Bar */}
                  <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 text-center">
                    <div>
                      <span className="text-[11px] text-slate-400 block font-medium">Promedio General</span>
                      <strong className="text-lg font-extrabold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 font-['Outfit']">
                        {stAvg} {stAvg !== '—' && <span className="text-xs text-slate-400 font-normal">/ 5.0</span>}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block font-medium">Total Entregadas</span>
                      <strong className="text-lg font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                        {stSubs.length}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block font-medium">Evaluadas Oficiales</span>
                      <strong className="text-lg font-extrabold text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400 font-['Outfit']">
                        {stGrades.length}
                      </strong>
                    </div>
                  </div>

                  {/* List of activities */}
                  <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                    {activities.map((act) => {
                      const subject = getSubjectById(act.subject_id);
                      const sub = submissions.find(
                        (s) => s.activity_id === act.id && s.student_id === inspectedStudent.id
                      );
                      const grade = sub ? getGradeBySubmissionId(sub.id) : null;

                      return (
                        <div
                          key={act.id}
                          className="p-3.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span
                                className="px-2 py-0.5 rounded text-[10px] font-bold text-white"
                                style={{ backgroundColor: subject?.color || '#6366f1' }}
                              >
                                {subject?.name || 'Materia'}
                              </span>
                              <span className="text-[11px] text-slate-400">{act.teacher_name}</span>
                            </div>
                            <h5 className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                              {act.title}
                            </h5>
                            {grade?.feedback && (
                              <p className="text-[11px] text-slate-500 italic mt-0.5">
                                "{grade.feedback}"
                              </p>
                            )}
                          </div>

                          <div className="text-right shrink-0">
                            {grade ? (
                              <div>
                                <span className={`text-base font-bold ${getScoreColor(grade.score, act.max_score)}`}>
                                  {grade.score.toFixed(1)}
                                </span>
                                <span className="text-[10px] text-slate-400"> / {act.max_score}</span>
                              </div>
                            ) : sub ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 [html[data-theme=dark]_&]:bg-amber-950/60 [html[data-theme=dark]_&]:text-amber-300">
                                En Revisión
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-500 [html[data-theme=dark]_&]:bg-slate-800">
                                Sin entregar
                              </span>
                            )}

                            {sub && (
                              <div className="mt-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInspectedStudent(null);
                                    setSelectedSubmissionForGrade({
                                      submission: sub,
                                      activity: act,
                                    });
                                  }}
                                  className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                                >
                                  {grade ? 'Ajustar Nota' : 'Calificar'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </ModalPortal>

      {/* ------------------------------------------------------------- */}
      {/* STANDARD MODALS (GRADING & SUBMISSIONS)                       */}
      {/* ------------------------------------------------------------- */}
      <GradeModal
        submission={selectedSubmissionForGrade?.submission || null}
        activity={selectedSubmissionForGrade?.activity || null}
        isOpen={!!selectedSubmissionForGrade}
        onClose={() => setSelectedSubmissionForGrade(null)}
      />

      <SubmissionModal
        activity={selectedActivityForEditSubmit}
        isOpen={!!selectedActivityForEditSubmit}
        onClose={() => setSelectedActivityForEditSubmit(null)}
      />
    </div>
  );
};
