import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Award,
  MessageSquareQuote,
  Video,
  Clock,
  CheckCircle2,
  ArrowRight,
  Plus,
  Users,
  Sparkles,
  ChevronRight,
  Calendar as CalendarIcon,
  Megaphone,
  BookMarked,
  FileCheck,
  AlertCircle,
  GraduationCap,
  Layers,
  TrendingUp,
  X,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { TabView, Activity, Submission } from '../../types';
import { InstitutionalCalendar } from '../calendar/InstitutionalCalendar';
import { GradeModal } from '../submissions/GradeModal';
import { ModalPortal } from '../common/ModalPortal';

interface TeacherDashboardViewProps {
  onNavigate: (tab: TabView) => void;
}

export const TeacherDashboardView: React.FC<TeacherDashboardViewProps> = ({ onNavigate }) => {
  const {
    currentUser,
    subjects,
    activities,
    submissions,
    grades,
    students,
    questions,
    meetings,
    calendarEvents,
    getSubjectById,
    getActivityById,
    getGradeBySubmissionId,
  } = useSchool();

  const [mobileCalendarOpen, setMobileCalendarOpen] = useState(false);
  const [selectedSubmissionForGrade, setSelectedSubmissionForGrade] = useState<{
    submission: Submission;
    activity: Activity;
  } | null>(null);

  // Submissions requiring teacher review
  const pendingTeacherReviews = useMemo(() => {
    return submissions.filter((s) => s.status === 'submitted' || s.status === 'late');
  }, [submissions]);

  // Graded submissions
  const gradedSubmissions = useMemo(() => {
    return submissions.filter((s) => s.status === 'graded');
  }, [submissions]);

  // Teacher name & avatar
  const teacherName = currentUser?.role === 'teacher' ? currentUser.name : 'Prof. Edaiker Tomás';
  const teacherSpecialty = currentUser?.specialty || 'Ciencias, Matemáticas & Tecnología';

  // Teacher's subjects (or all institutional subjects)
  const teacherSubjects = useMemo(() => {
    const directMatches = subjects.filter(
      (s) => s.teacherName.toLowerCase().includes('edaiker') || s.teacherName === teacherName || s.teacherId === currentUser?.id
    );
    return directMatches.length > 0 ? directMatches : subjects;
  }, [subjects, teacherName, currentUser]);

  // Unanswered forum questions
  const unansweredQuestions = useMemo(() => {
    return questions.filter((q) => q.replies.length === 0);
  }, [questions]);

  return (
    <div className="space-y-8 animate-fadeIn max-w-6xl mx-auto">
      {/* Teacher Profile & Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60">
        <div className="flex items-center gap-4">
          <div className="relative">
            <img
              src={currentUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
              alt={teacherName}
              className="w-14 h-14 rounded-2xl object-cover ring-2 ring-blue-500/30 shadow-md"
            />
            <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-blue-600 border-2 border-white [html[data-theme=dark]_&]:border-slate-900 rounded-full" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-300 border border-blue-200/80 [html[data-theme=dark]_&]:border-blue-800 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5" />
                Portal Docente
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-300">
                {teacherSpecialty}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
              {teacherName}
            </h1>
          </div>
        </div>

        {/* Quick actions bar for teachers */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            id="btn-teacher-new-activity"
            onClick={() => onNavigate('activities')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Actividad</span>
          </button>

          <button
            id="btn-teacher-review-submissions"
            onClick={() => onNavigate('grades')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-800 [html[data-theme=dark]_&]:text-slate-200 text-xs sm:text-sm font-semibold transition-all cursor-pointer"
          >
            <Award className="w-4 h-4 text-blue-600 [html[data-theme=dark]_&]:text-blue-400" />
            <span>Calificar ({pendingTeacherReviews.length})</span>
          </button>

          <button
            id="btn-teacher-attendance"
            onClick={() => onNavigate('attendance')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:hover:bg-blue-900 [html[data-theme=dark]_&]:text-blue-300 border border-blue-200/80 [html[data-theme=dark]_&]:border-blue-800 text-xs sm:text-sm font-semibold transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Tomar Asistencia</span>
          </button>

          <button
            id="btn-teacher-calendar-toggle"
            type="button"
            onClick={() => setMobileCalendarOpen(true)}
            className="p-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:hover:bg-blue-900 [html[data-theme=dark]_&]:text-blue-300 border border-blue-200/80 [html[data-theme=dark]_&]:border-blue-800/80 transition-colors shadow-2xs cursor-pointer flex items-center justify-center shrink-0"
            title="Abrir Calendario"
            aria-label="Abrir Calendario"
          >
            <CalendarIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 Teacher KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Pending grading */}
        <div
          id="stat-card-teacher-pending"
          onClick={() => onNavigate('grades')}
          className="p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 hover:border-amber-400 [html[data-theme=dark]_&]:hover:border-amber-600 cursor-pointer transition-all shadow-2xs group"
        >
          <div className="flex items-center justify-between text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Por Calificar
            </span>
            <Award className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
              {pendingTeacherReviews.length}
            </span>
            <span className="text-xs text-slate-400 font-medium">entregas en espera</span>
          </div>
          <p className="mt-2 text-[11px] text-amber-600 [html[data-theme=dark]_&]:text-amber-400 font-medium">
            {pendingTeacherReviews.length > 0 ? 'Requieren feedback del docente' : 'Al día sin pendientes'}
          </p>
        </div>

        {/* Metric 2: Active Activities */}
        <div
          id="stat-card-teacher-activities"
          onClick={() => onNavigate('activities')}
          className="p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 hover:border-blue-400 [html[data-theme=dark]_&]:hover:border-blue-600 cursor-pointer transition-all shadow-2xs group"
        >
          <div className="flex items-center justify-between text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Actividades Creadas
            </span>
            <BookOpen className="w-4 h-4 text-blue-600 [html[data-theme=dark]_&]:text-blue-400 group-hover:scale-110 transition-transform" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
              {activities.length}
            </span>
            <span className="text-xs text-slate-400 font-medium">talleres & tareas</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-400 font-medium">
            Distribuidas en {subjects.length} asignaturas
          </p>
        </div>

        {/* Metric 3: Total Students */}
        <div
          id="stat-card-teacher-students"
          onClick={() => onNavigate('attendance')}
          className="p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 hover:border-blue-400 [html[data-theme=dark]_&]:hover:border-blue-600 cursor-pointer transition-all shadow-2xs group"
        >
          <div className="flex items-center justify-between text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Alumnos a Cargo
            </span>
            <Users className="w-4 h-4 text-blue-600 [html[data-theme=dark]_&]:text-blue-400 group-hover:scale-110 transition-transform" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
              {students.length}
            </span>
            <span className="text-xs text-slate-400 font-medium">matriculados</span>
          </div>
          <p className="mt-2 text-[11px] text-blue-600 [html[data-theme=dark]_&]:text-blue-400 font-medium">
            Control de asistencia activo
          </p>
        </div>

        {/* Metric 4: Forum questions */}
        <div
          id="stat-card-teacher-forum"
          onClick={() => onNavigate('forum')}
          className="p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 hover:border-purple-400 [html[data-theme=dark]_&]:hover:border-purple-600 cursor-pointer transition-all shadow-2xs group"
        >
          <div className="flex items-center justify-between text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Dudas de Estudiantes
            </span>
            <MessageSquareQuote className="w-4 h-4 text-purple-600 [html[data-theme=dark]_&]:text-purple-400 group-hover:scale-110 transition-transform" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
              {unansweredQuestions.length}
            </span>
            <span className="text-xs text-slate-400 font-medium">sin responder</span>
          </div>
          <p className="mt-2 text-[11px] text-purple-600 [html[data-theme=dark]_&]:text-purple-400 font-medium">
            Atención personalizada de dudas
          </p>
        </div>
      </div>

      {/* Main Teacher Grid: Pending Grading & Assigned Subjects */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Submissions to Grade */}
        <section
          id="module-teacher-pending-grading"
          className="lg:col-span-7 p-5 sm:p-6 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-amber-50 text-amber-600 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-400">
                <FileCheck className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                  Entregas Pendientes de Calificación
                </h2>
                <p className="text-xs text-slate-400">
                  Evalúa con rúbrica y proporciona retroalimentación a tus alumnos
                </p>
              </div>
            </div>

            <button
              onClick={() => onNavigate('grades')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 [html[data-theme=dark]_&]:text-blue-400 flex items-center gap-1 cursor-pointer"
            >
              Ver calificador <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* List of submissions */}
          {pendingTeacherReviews.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-slate-50/50 [html[data-theme=dark]_&]:bg-slate-900/30 border border-dashed border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
                ¡Todas las entregas han sido evaluadas!
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Los estudiantes verán sus notas y retroalimentaciones inmediatamente en su portal.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingTeacherReviews.slice(0, 5).map((subm) => {
                const activity = getActivityById(subm.activity_id);
                const subject = activity ? getSubjectById(activity.subject_id) : undefined;

                return (
                  <div
                    key={subm.id}
                    className="p-3.5 rounded-2xl border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 bg-white [html[data-theme=dark]_&]:bg-[#0b1329] hover:border-blue-300 transition-all shadow-2xs flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={subm.student_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&auto=format&fit=crop&q=80'}
                        alt={subm.student_name}
                        className="w-10 h-10 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate">
                          {subm.student_name}
                        </h4>
                        <p className="text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400 truncate">
                          {activity?.title || 'Actividad'} • <span className="font-semibold" style={{ color: subject?.color || '#2563eb' }}>{subject?.name}</span>
                        </p>
                        <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          Entregado: {new Date(subm.submitted_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (activity) {
                          setSelectedSubmissionForGrade({ submission: subm, activity });
                        } else {
                          onNavigate('grades');
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs shrink-0 cursor-pointer flex items-center gap-1"
                    >
                      <span>Calificar</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Teacher's Classes & Subjects */}
        <section
          id="module-teacher-subjects"
          className="lg:col-span-5 p-5 sm:p-6 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-600 [html[data-theme=dark]_&]:text-blue-400" />
              <h3 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                Mis Cursos & Materias
              </h3>
            </div>
            <button
              onClick={() => onNavigate('activities')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 [html[data-theme=dark]_&]:text-blue-400 flex items-center gap-1 cursor-pointer"
            >
              Gestionar <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Subjects cards */}
          <div className="space-y-3">
            {teacherSubjects.map((subj) => {
              const subjActivities = activities.filter((a) => a.subject_id === subj.id);

              return (
                <div
                  key={subj.id}
                  className="p-3.5 rounded-2xl border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50/50 [html[data-theme=dark]_&]:bg-slate-900/30 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shrink-0 shadow-2xs"
                      style={{ backgroundColor: subj.color || '#2563eb' }}
                    >
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate">
                        {subj.name}
                      </h4>
                      <p className="text-[11px] text-slate-400 truncate">
                        {subj.code} • {subj.grade_level || '10° Grado'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-extrabold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 block">
                      {subjActivities.length} actividades
                    </span>
                    <button
                      onClick={() => onNavigate('grades')}
                      className="text-[10px] font-bold text-blue-600 [html[data-theme=dark]_&]:text-blue-400 hover:underline cursor-pointer"
                    >
                      Ver planilla
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick link to Attendance */}
          <div className="pt-2">
            <button
              onClick={() => onNavigate('attendance')}
              className="w-full py-2.5 px-3 rounded-2xl bg-blue-50 hover:bg-blue-100 [html[data-theme=dark]_&]:bg-blue-950/50 [html[data-theme=dark]_&]:hover:bg-blue-900/60 border border-blue-200 [html[data-theme=dark]_&]:border-blue-800 text-blue-800 [html[data-theme=dark]_&]:text-blue-300 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span>Abrir Control de Asistencia de Aula</span>
            </button>
          </div>
        </section>
      </div>

      {/* Grade Submission Modal Portal */}
      {selectedSubmissionForGrade && (
        <ModalPortal>
          <GradeModal
            submission={selectedSubmissionForGrade.submission}
            activity={selectedSubmissionForGrade.activity}
            onClose={() => setSelectedSubmissionForGrade(null)}
          />
        </ModalPortal>
      )}

      {/* Slide-in Drawer for Full Institutional Calendar */}
      <ModalPortal
        isOpen={mobileCalendarOpen}
        onClose={() => setMobileCalendarOpen(false)}
        maxWidthClass="max-w-4xl"
        ariaLabel="Calendario Escolar Docente"
      >
        <div className="p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-400">
                <CalendarIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                  Calendario Escolar Docente
                </h3>
                <p className="text-xs text-slate-400">
                  Planificación pedagógica, entregas y fechas evaluativas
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
