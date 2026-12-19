import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Calendar,
  Clock,
  Award,
  CheckCircle,
  Check,
  AlertTriangle,
  FileText,
  Trash2,
  Eye,
  Users,
  UploadCloud,
  BookMarked,
  CheckSquare,
  LayoutGrid,
  List,
  Paperclip,
  BookOpen,
  Calculator,
  Landmark,
  Leaf,
  Code,
  Globe,
  Palette,
  Music,
  Dumbbell,
  Compass,
  Languages,
  Binary,
  Microscope,
  Atom,
  Flame,
  GraduationCap,
  ArrowLeft,
  ChevronRight,
  Layers,
  ShieldCheck,
  FolderKanban,
  Sparkles,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { Activity, Subject } from '../../types';
import { CreateActivityModal } from './CreateActivityModal';
import { CreateSubjectModal } from './CreateSubjectModal';
import { SubmissionModal } from '../submissions/SubmissionModal';
import { ActivityDetailModal } from './ActivityDetailModal';

interface ActivitiesViewProps {
  onNavigateToGrades: () => void;
  onNavigateToForum: () => void;
}

const SUBJECT_ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  BookOpen,
  Calculator,
  Landmark,
  Leaf,
  Code,
  Globe,
  Palette,
  Music,
  Dumbbell,
  Compass,
  Languages,
  Binary,
  Microscope,
  Atom,
  Flame,
  GraduationCap,
};

const getSubjectIconComponent = (iconName?: string) => {
  if (iconName && SUBJECT_ICON_MAP[iconName]) {
    return SUBJECT_ICON_MAP[iconName];
  }
  return BookOpen;
};

export const ActivitiesView: React.FC<ActivitiesViewProps> = ({
  onNavigateToGrades,
  onNavigateToForum,
}) => {
  const {
    role,
    activities,
    subjects,
    currentStudent,
    getSubjectById,
    getSubmissionForStudentAndActivity,
    getGradeBySubmissionId,
    deleteActivity,
    deleteSubject,
    submissions,
    toggleTaskChecklist,
  } = useSchool();

  // Navigation tabs within Áreas
  const [activeTab, setActiveTab] = useState<'areas' | 'all_tasks'>('areas');

  // Currently focused Area/Subject (null = overview grid of all subject modules)
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);

  // Search, Filter & Quick Sort state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'submitted' | 'graded' | 'expired'>('all');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'due_date_asc' | 'due_date_desc' | 'subject' | 'status'>('due_date_asc');

  // Modals state
  const [isCreateActivityOpen, setIsCreateActivityOpen] = useState(false);
  const [isCreateSubjectOpen, setIsCreateSubjectOpen] = useState(false);
  const [activityForSubmit, setActivityForSubmit] = useState<Activity | null>(null);
  const [activityForDetail, setActivityForDetail] = useState<Activity | null>(null);
  const [subjectPresetForActivity, setSubjectPresetForActivity] = useState<string | undefined>(undefined);

  // View mode for activities list: 'grid' vs 'list'
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    try {
      return (localStorage.getItem('school_tasks_view_mode') as 'grid' | 'list') || 'grid';
    } catch {
      return 'grid';
    }
  });

  const handleSetViewMode = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    try {
      localStorage.setItem('school_tasks_view_mode', mode);
    } catch {}
  };

  // Check if current user has rights to manage subjects (strictly teachers & admins)
  const canManageSubjects = role === 'admin' || role === 'teacher';

  // Helper to open create activity modal with optional preselected subject (strictly for teachers and admins)
  const handleOpenCreateActivity = (presetSubId?: string) => {
    if (!canManageSubjects) return;
    setSubjectPresetForActivity(presetSubId || selectedAreaId || undefined);
    setIsCreateActivityOpen(true);
  };

  // Helper to get visual file/type badge for tasks
  const getActivityBadge = (activity: Activity) => {
    if (activity.attachments && activity.attachments.length > 0) {
      const ext = activity.attachments[0].name.split('.').pop()?.toLowerCase() || '';
      if (ext === 'pdf') {
        return {
          label: 'PDF',
          bg: 'bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/80',
          color: 'text-rose-600 [html[data-theme=dark]_&]:text-rose-300',
          border: 'border-rose-200/90 [html[data-theme=dark]_&]:border-rose-800',
        };
      }
      if (ext === 'doc' || ext === 'docx') {
        return {
          label: 'DOC',
          bg: 'bg-blue-50 [html[data-theme=dark]_&]:bg-blue-950/80',
          color: 'text-blue-600 [html[data-theme=dark]_&]:text-blue-300',
          border: 'border-blue-200/90 [html[data-theme=dark]_&]:border-blue-800',
        };
      }
      if (ext === 'xls' || ext === 'xlsx') {
        return {
          label: 'XLS',
          bg: 'bg-emerald-50 [html[data-theme=dark]_&]:bg-emerald-950/80',
          color: 'text-emerald-600 [html[data-theme=dark]_&]:text-emerald-300',
          border: 'border-emerald-200/90 [html[data-theme=dark]_&]:border-emerald-800',
        };
      }
      if (ext) {
        return {
          label: ext.slice(0, 4).toUpperCase(),
          bg: 'bg-purple-50 [html[data-theme=dark]_&]:bg-purple-950/80',
          color: 'text-purple-600 [html[data-theme=dark]_&]:text-purple-300',
          border: 'border-purple-200/90 [html[data-theme=dark]_&]:border-purple-800',
        };
      }
    }
    return {
      label: 'TAREA',
      bg: 'bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80',
      color: 'text-indigo-600 [html[data-theme=dark]_&]:text-indigo-300',
      border: 'border-indigo-200/90 [html[data-theme=dark]_&]:border-indigo-800',
    };
  };

  // Helper for status badge
  const getStatusBadge = (activity: Activity) => {
    const studentSubmission = getSubmissionForStudentAndActivity(currentStudent.id, activity.id);
    const isOverdue = new Date() > new Date(activity.due_date);

    if (role === 'teacher' || role === 'admin') {
      const submissionsCount = submissions.filter((s) => s.activity_id === activity.id).length;
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800">
          <Users className="w-3 h-3" />
          {submissionsCount} entregas recibidas
        </span>
      );
    }

    if (studentSubmission) {
      if (studentSubmission.status === 'graded') {
        const grade = getGradeBySubmissionId(studentSubmission.id);
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 [html[data-theme=dark]_&]:bg-blue-950/80 text-blue-700 [html[data-theme=dark]_&]:text-blue-300 border border-blue-200 [html[data-theme=dark]_&]:border-blue-800">
            <Award className="w-3 h-3" />
            Nota: {grade ? `${grade.score.toFixed(1)}/5.0` : 'Calificada'}
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 [html[data-theme=dark]_&]:bg-blue-950/80 text-blue-700 [html[data-theme=dark]_&]:text-blue-300 border border-blue-200 [html[data-theme=dark]_&]:border-blue-800">
          <CheckCircle className="w-3 h-3" />
          Entregada
        </span>
      );
    }

    if (isOverdue) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/80 text-rose-700 [html[data-theme=dark]_&]:text-rose-300 border border-rose-200 [html[data-theme=dark]_&]:border-rose-800">
          <AlertTriangle className="w-3 h-3" />
          Plazo Vencido
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 [html[data-theme=dark]_&]:bg-amber-950/80 text-amber-700 [html[data-theme=dark]_&]:text-amber-300 border border-amber-200 [html[data-theme=dark]_&]:border-amber-800">
        <Clock className="w-3 h-3" />
        Pendiente
      </span>
    );
  };

  // Filtered subjects based on search term
  const filteredSubjects = useMemo(() => {
    return subjects.filter((s) => {
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      return (
        s.name.toLowerCase().includes(term) ||
        s.code.toLowerCase().includes(term) ||
        (s.teacherName && s.teacherName.toLowerCase().includes(term)) ||
        (s.description && s.description.toLowerCase().includes(term))
      );
    });
  }, [subjects, searchTerm]);

  // Filtered activities list for consolidated view or single area view
  const filteredActivities = useMemo(() => {
    return activities.filter((act) => {
      // Area filter if viewing a specific area
      if (selectedAreaId && act.subject_id !== selectedAreaId) {
        return false;
      }
      // Subject filter from dropdown
      if (!selectedAreaId && selectedSubjectFilter !== 'all' && act.subject_id !== selectedSubjectFilter) {
        return false;
      }

      // Search term
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const subject = getSubjectById(act.subject_id);
        const matchTitle = act.title.toLowerCase().includes(term);
        const matchDesc = act.description.toLowerCase().includes(term);
        const matchSub = subject?.name.toLowerCase().includes(term);
        if (!matchTitle && !matchDesc && !matchSub) return false;
      }

      // Status filter
      if (statusFilter !== 'all') {
        const studentSubmission = getSubmissionForStudentAndActivity(currentStudent.id, act.id);
        const isOverdue = new Date() > new Date(act.due_date);

        if (statusFilter === 'graded' && studentSubmission?.status !== 'graded') return false;
        if (statusFilter === 'submitted' && (!studentSubmission || studentSubmission.status === 'graded')) return false;
        if (statusFilter === 'expired' && (!isOverdue || studentSubmission)) return false;
        if (statusFilter === 'pending' && (studentSubmission || isOverdue)) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'due_date_asc') {
        return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
      }
      if (sortBy === 'due_date_desc') {
        return new Date(b.due_date).getTime() - new Date(a.due_date).getTime();
      }
      if (sortBy === 'subject') {
        const subA = getSubjectById(a.subject_id)?.name || '';
        const subB = getSubjectById(b.subject_id)?.name || '';
        return subA.localeCompare(subB);
      }
      if (sortBy === 'status') {
        const subA = getSubmissionForStudentAndActivity(currentStudent.id, a.id);
        const subB = getSubmissionForStudentAndActivity(currentStudent.id, b.id);
        const orderA = subA?.status === 'graded' ? 3 : subA ? 2 : 1;
        const orderB = subB?.status === 'graded' ? 3 : subB ? 2 : 1;
        return orderA - orderB;
      }
      return 0;
    });
  }, [activities, selectedAreaId, selectedSubjectFilter, searchTerm, statusFilter, sortBy, currentStudent.id, getSubjectById, getSubmissionForStudentAndActivity]);

  // Fluid scroll transition when switching areas or tabs
  React.useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [activeTab, selectedAreaId]);

  const currentArea = selectedAreaId ? subjects.find((s) => s.id === selectedAreaId) : null;

  return (
    <div className="space-y-5 sm:space-y-6 animate-fadeIn max-w-6xl mx-auto">
      {/* Module Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-200/70 [html[data-theme=dark]_&]:border-slate-800/70">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/60 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400">
              <FolderKanban className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
              Módulo de Áreas & Asignaturas
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-1">
            Módulos académicos por asignatura. Accede a cada área para gestionar sus guías, talleres y actividades evaluativas correspondientes.
          </p>
        </div>

        {/* Header Action Buttons - Available strictly for Teachers & Admins. Blocked completely for students. */}
        {canManageSubjects && (
          <div className="flex items-center gap-2 flex-wrap">
            {/* "Registrar Asignatura" button */}
            <button
              type="button"
              id="btn-register-subject"
              onClick={() => setIsCreateSubjectOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 [html[data-theme=dark]_&]:bg-slate-100 [html[data-theme=dark]_&]:text-slate-900 [html[data-theme=dark]_&]:hover:bg-white text-white font-semibold text-xs sm:text-sm shadow-xs transition-all cursor-pointer"
              title="Registrar una nueva asignatura o área académica"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar Asignatura</span>
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 [html[data-theme=dark]_&]:text-indigo-700">
                {role === 'admin' ? 'Admin' : 'Docente'}
              </span>
            </button>

            {/* "Crear Actividad" button */}
            <button
              type="button"
              id="btn-create-activity-general"
              onClick={() => handleOpenCreateActivity()}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Crear Actividad</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Navigation Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100/90 [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 w-full sm:w-fit shadow-xs">
          <button
            type="button"
            id="tab-view-areas"
            onClick={() => {
              setActiveTab('areas');
              setSelectedAreaId(null);
            }}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 py-2.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-all min-h-[40px] cursor-pointer active:scale-95 ${
              activeTab === 'areas'
                ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-slate-900 [html[data-theme=dark]_&]:text-white shadow-xs'
                : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0 text-indigo-500 [html[data-theme=dark]_&]:text-indigo-200" />
            <span className="truncate">Áreas</span>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-slate-100 [html[data-theme=dark]_&]:bg-indigo-950/80 text-slate-700 [html[data-theme=dark]_&]:text-indigo-200 font-bold shrink-0">
              {subjects.length}
            </span>
          </button>

          <button
            type="button"
            id="tab-view-tasks-all"
            onClick={() => {
              setActiveTab('all_tasks');
              setSelectedAreaId(null);
            }}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 py-2.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-all min-h-[40px] cursor-pointer active:scale-95 ${
              activeTab === 'all_tasks'
                ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-slate-900 [html[data-theme=dark]_&]:text-white shadow-xs'
                : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-slate-200'
            }`}
          >
            <CheckSquare className="w-4 h-4 shrink-0 text-emerald-500" />
            <span className="truncate">Actividades</span>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-slate-100 [html[data-theme=dark]_&]:bg-indigo-950/80 text-slate-700 [html[data-theme=dark]_&]:text-indigo-200 font-bold shrink-0">
              {activities.length}
            </span>
          </button>
        </div>

        {/* Search bar in toolbar */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={activeTab === 'areas' ? 'Buscar área, código o profesor...' : 'Buscar actividad...'}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* ===================== VIEW 1: ÁREAS Y MÓDULOS DE ASIGNATURAS ===================== */}
      {activeTab === 'areas' && !selectedAreaId && (
        <div className="space-y-6">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Áreas</p>
              <p className="text-xl sm:text-2xl font-black text-slate-900 [html[data-theme=dark]_&]:text-white mt-0.5">
                {subjects.length}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Actividades Totales</p>
              <p className="text-xl sm:text-2xl font-black text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 mt-0.5">
                {activities.length}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                {role === 'student' ? 'Mis Entregas' : 'Entregas Recibidas'}
              </p>
              <p className="text-xl sm:text-2xl font-black text-blue-600 [html[data-theme=dark]_&]:text-blue-400 mt-0.5">
                {role === 'student'
                  ? submissions.filter((s) => s.student_id === currentStudent.id).length
                  : submissions.length}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                {role === 'student' ? 'Tareas Pendientes' : 'Por Calificar'}
              </p>
              <p className="text-xl sm:text-2xl font-black text-amber-600 [html[data-theme=dark]_&]:text-amber-400 mt-0.5">
                {role === 'student'
                  ? activities.length - submissions.filter((s) => s.student_id === currentStudent.id).length
                  : submissions.filter((s) => s.status === 'submitted' || s.status === 'late').length}
              </p>
            </div>
          </div>

          {/* Grid of Subject Modules */}
          {filteredSubjects.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border-2 border-dashed border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
              <Layers className="w-10 h-10 text-slate-300 [html[data-theme=dark]_&]:text-slate-600 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                No se encontraron áreas con ese criterio
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Verifica el nombre, código o docente en la barra de búsqueda.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredSubjects.map((sub) => {
                const IconComponent = getSubjectIconComponent(sub.iconName);
                const subActivities = activities.filter((a) => a.subject_id === sub.id);
                const subSubmissions = role === 'student'
                  ? submissions.filter((s) => s.student_id === currentStudent.id && subActivities.some((a) => a.id === s.activity_id))
                  : submissions.filter((s) => subActivities.some((a) => a.id === s.activity_id));

                const pendingCount = subActivities.length - (role === 'student' ? subSubmissions.length : 0);

                return (
                  <div
                    key={sub.id}
                    id={`subject-card-${sub.id}`}
                    className="group rounded-2xl sm:rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col justify-between"
                  >
                    {/* Top Color Banner */}
                    <div>
                      <div
                        className="p-4 sm:p-5 relative transition-all"
                        style={{
                          backgroundColor: sub.color || '#4f46e5',
                          backgroundImage: 'linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(0,0,0,0.18) 100%)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-3 text-white">
                          <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner text-white shrink-0 group-hover:scale-105 transition-transform">
                            <IconComponent className="w-6 h-6" />
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-black/25 text-white backdrop-blur-xs">
                              {sub.code}
                            </span>
                            {canManageSubjects && subActivities.length === 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (window.confirm(`¿Eliminar el área "${sub.name}" del plan de estudios?`)) {
                                    deleteSubject(sub.id);
                                  }
                                }}
                                className="p-1.5 rounded-xl bg-black/20 hover:bg-rose-600 text-white transition-colors"
                                title="Eliminar asignatura"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <h2 className="text-lg sm:text-xl font-bold font-['Outfit'] text-white mt-3 tracking-tight">
                          {sub.name}
                        </h2>

                        <div className="flex items-center gap-2 text-white/85 text-xs mt-1">
                          <span className="truncate">{sub.teacherName || 'Docente Responsable'}</span>
                          <span>•</span>
                          <span className="shrink-0">{sub.grade_level || '10° Grado'}</span>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-4 sm:p-5 space-y-4">
                        {sub.description && (
                          <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 line-clamp-2 leading-relaxed">
                            {sub.description}
                          </p>
                        )}

                        {/* Activities nested inside this Subject */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                              <CheckSquare className="w-3 h-3 text-indigo-500" />
                              Actividades del Área ({subActivities.length})
                            </span>
                            {canManageSubjects && (
                              <button
                                type="button"
                                onClick={() => handleOpenCreateActivity(sub.id)}
                                className="text-[11px] font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 hover:underline flex items-center gap-0.5"
                              >
                                <Plus className="w-3 h-3" />
                                Añadir
                              </button>
                            )}
                          </div>

                          {subActivities.length === 0 ? (
                            <div className="p-3 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60 border border-dashed border-slate-200 [html[data-theme=dark]_&]:border-slate-800 text-center text-xs text-slate-400">
                              Sin actividades asignadas todavía.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {subActivities.slice(0, 2).map((act) => {
                                const actBadge = getActivityBadge(act);
                                const isSubmitted = role === 'student' && submissions.some((s) => s.student_id === currentStudent.id && s.activity_id === act.id);

                                return (
                                  <div
                                    key={act.id}
                                    onClick={() => setActivityForDetail(act)}
                                    className="p-2.5 rounded-xl border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50/60 [html[data-theme=dark]_&]:bg-slate-900/40 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800/80 cursor-pointer transition-all flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5">
                                        <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${actBadge.bg} ${actBadge.color}`}>
                                          {actBadge.label}
                                        </span>
                                        <p className="text-xs font-semibold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 truncate">
                                          {act.title}
                                        </p>
                                      </div>
                                      <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                                        <Clock className="w-2.5 h-2.5" />
                                        Vence: {new Date(act.due_date).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' })}
                                      </p>
                                    </div>
                                    <div className="shrink-0">
                                      {role === 'student' ? (
                                        isSubmitted ? (
                                          <span className="w-5 h-5 rounded-full bg-emerald-100 [html[data-theme=dark]_&]:bg-emerald-950 text-emerald-600 [html[data-theme=dark]_&]:text-emerald-300 flex items-center justify-center text-xs">
                                            ✓
                                          </span>
                                        ) : (
                                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 [html[data-theme=dark]_&]:bg-amber-950/80 text-amber-700 [html[data-theme=dark]_&]:text-amber-300">
                                            Pendiente
                                          </span>
                                        )
                                      ) : (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-300">
                                          {submissions.filter((s) => s.activity_id === act.id).length} entregas
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                              {subActivities.length > 2 && (
                                <p className="text-[11px] text-center text-slate-400 italic">
                                  + {subActivities.length - 2} actividades adicionales en esta área
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Card Footer Button: "Entrar al Área" */}
                    <div className="p-4 sm:p-5 pt-0">
                      <button
                        type="button"
                        onClick={() => setSelectedAreaId(sub.id)}
                        className="w-full py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm text-white flex items-center justify-center gap-2 transition-all shadow-xs hover:opacity-95"
                        style={{ backgroundColor: sub.color || '#4f46e5' }}
                      >
                        <span>Entrar al Área ({subActivities.length})</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== VIEW 2: DENTRO DE UN ÁREA ESPECÍFICA ===================== */}
      {activeTab === 'areas' && selectedAreaId && currentArea && (
        <div className="space-y-6">
          {/* Breadcrumb & Return Button */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedAreaId(null)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-700 [html[data-theme=dark]_&]:text-slate-200 text-xs sm:text-sm font-bold hover:bg-slate-200 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver a todas las Áreas</span>
            </button>
            <div className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
              <span>Módulo de Áreas</span>
              <span>/</span>
              <span className="text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 font-bold">
                {currentArea.name} ({currentArea.code})
              </span>
            </div>
          </div>

          {/* Area Hero Banner */}
          <div
            className="p-6 sm:p-8 rounded-3xl text-white relative overflow-hidden shadow-lg"
            style={{
              backgroundColor: currentArea.color || '#4f46e5',
              backgroundImage: 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(0,0,0,0.25) 100%)',
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner shrink-0">
                  {(() => {
                    const HeroIcon = getSubjectIconComponent(currentArea.iconName);
                    return <HeroIcon className="w-9 h-9" />;
                  })()}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-black bg-black/30 text-white backdrop-blur-xs">
                      {currentArea.code}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 text-white backdrop-blur-xs">
                      {currentArea.grade_level || '10° Grado'}
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black font-['Outfit'] text-white mt-1.5 tracking-tight">
                    {currentArea.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-white/90 mt-1 max-w-2xl leading-relaxed">
                    {currentArea.description || 'Área curricular orientada al desarrollo de competencias académicas y pensamiento crítico.'}
                  </p>
                  <p className="text-xs text-white/80 mt-2 font-medium">
                    Docente titular: <strong className="text-white font-bold">{currentArea.teacherName || 'Docente Asignado'}</strong>
                  </p>
                </div>
              </div>

              {canManageSubjects && (
                <button
                  type="button"
                  onClick={() => handleOpenCreateActivity(currentArea.id)}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white text-slate-900 font-bold text-xs sm:text-sm shadow-md hover:bg-slate-100 transition-all shrink-0"
                >
                  <Plus className="w-4 h-4 text-indigo-600" />
                  <span>Crear Actividad en {currentArea.name.split(' ')[0]}</span>
                </button>
              )}
            </div>
          </div>

          {/* Area Activities Toolbar */}
          <div className="p-3.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
              <CheckSquare className="w-4 h-4 text-indigo-500" />
              <span>Actividades correspondientes a esta área ({filteredActivities.length})</span>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-1.5 bg-slate-100 [html[data-theme=dark]_&]:bg-slate-900 p-1 rounded-xl border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800">
              <button
                type="button"
                onClick={() => handleSetViewMode('grid')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'grid'
                    ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-indigo-600 [html[data-theme=dark]_&]:text-white shadow-xs'
                    : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
                }`}
                title="Vista Cuadrícula"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cuadrícula</span>
              </button>
              <button
                type="button"
                onClick={() => handleSetViewMode('list')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'list'
                    ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-indigo-600 [html[data-theme=dark]_&]:text-white shadow-xs'
                    : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
                }`}
                title="Vista Lista"
              >
                <List className="w-3.5 h-3.5" />
                <span>Lista</span>
              </button>
            </div>
          </div>

          {/* Activities List of this Area */}
          {filteredActivities.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border-2 border-dashed border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
              <FileText className="w-10 h-10 text-slate-300 [html[data-theme=dark]_&]:text-slate-600 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                Aún no hay actividades publicadas en {currentArea.name}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Las tareas, talleres y guías que se publiquen aparecerán organizadas en este módulo.
              </p>
              {canManageSubjects && (
                <button
                  type="button"
                  onClick={() => handleOpenCreateActivity(currentArea.id)}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-all shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Publicar primera actividad en {currentArea.name}</span>
                </button>
              )}
            </div>
          ) : viewMode === 'list' ? (
            /* Lista de actividades en el área */
            <div className="space-y-3">
              {filteredActivities.map((act) => {
                const studentSubmission = getSubmissionForStudentAndActivity(currentStudent.id, act.id);
                const actBadge = getActivityBadge(act);
                const isOverdue = new Date() > new Date(act.due_date);

                return (
                  <article
                    key={act.id}
                    className="p-4 sm:p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:border-indigo-400 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${actBadge.bg} ${actBadge.color} ${actBadge.border} font-mono font-bold text-xs`}>
                        {actBadge.label}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          {getStatusBadge(act)}
                          <span className="text-[11px] text-slate-400">
                            {act.grade_level || currentArea.grade_level}
                          </span>
                        </div>
                        <h3
                          onClick={() => setActivityForDetail(act)}
                          className="text-sm sm:text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white hover:text-indigo-600 cursor-pointer truncate"
                        >
                          {act.title}
                        </h3>
                        <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-0.5 line-clamp-1">
                          {act.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right text-xs">
                        <div className="flex items-center gap-1 text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Vence: {new Date(act.due_date).toLocaleDateString()}</span>
                        </div>
                        <p className="font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mt-0.5">
                          {act.max_score} pts
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActivityForDetail(act)}
                          className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors"
                          title="Ver Detalle"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {role === 'student' ? (
                          <button
                            type="button"
                            onClick={() => setActivityForSubmit(act)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs"
                          >
                            <UploadCloud className="w-3.5 h-3.5" />
                            <span>{studentSubmission ? 'Modificar' : 'Entregar'}</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={onNavigateToGrades}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs"
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>Revisar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`¿Eliminar la actividad "${act.title}"?`)) {
                                  deleteActivity(act.id);
                                }
                              }}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                              title="Eliminar"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* Cuadrícula de actividades en el área */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredActivities.map((act) => {
                const studentSubmission = getSubmissionForStudentAndActivity(currentStudent.id, act.id);
                const actBadge = getActivityBadge(act);

                return (
                  <div
                    key={act.id}
                    className="p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${actBadge.bg} ${actBadge.color}`}>
                          {actBadge.label}
                        </span>
                        {getStatusBadge(act)}
                      </div>

                      <h3
                        onClick={() => setActivityForDetail(act)}
                        className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white hover:text-indigo-600 cursor-pointer line-clamp-2"
                      >
                        {act.title}
                      </h3>

                      <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                        {act.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(act.due_date).toLocaleDateString()}
                        </span>
                        <span className="font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                          {act.max_score} pts
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActivityForDetail(act)}
                          className="flex-1 py-2 px-3 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-50 transition-all flex items-center justify-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Detalle</span>
                        </button>
                        {role === 'student' ? (
                          <button
                            type="button"
                            onClick={() => setActivityForSubmit(act)}
                            className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1"
                          >
                            <UploadCloud className="w-3.5 h-3.5" />
                            <span>{studentSubmission ? 'Modificar' : 'Entregar'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={onNavigateToGrades}
                            className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>Revisar</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== VIEW 3: TODAS LAS ACTIVIDADES (CONSOLIDADO) ===================== */}
      {activeTab === 'all_tasks' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="p-3.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-6 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por título, descripción o asignatura..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  aria-label="Filtrar por área"
                  value={selectedSubjectFilter}
                  onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="all">Todas las áreas ({subjects.length})</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <select
                  aria-label="Filtrar por estado"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="all">Todos los estados</option>
                  <option value="pending">Pendientes</option>
                  <option value="submitted">Entregadas / Completadas</option>
                  <option value="graded">Calificadas</option>
                  <option value="expired">Vencidas</option>
                </select>
              </div>

              <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/60">
                <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold">
                  <span>Ordenar por:</span>
                  <div className="inline-flex rounded-xl p-0.5 bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setSortBy('due_date_asc')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                        sortBy === 'due_date_asc'
                          ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-slate-900 [html[data-theme=dark]_&]:text-white shadow-2xs'
                          : 'text-slate-500 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
                      }`}
                    >
                      Fecha más próxima
                    </button>
                    <button
                      type="button"
                      onClick={() => setSortBy('due_date_desc')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                        sortBy === 'due_date_desc'
                          ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-slate-900 [html[data-theme=dark]_&]:text-white shadow-2xs'
                          : 'text-slate-500 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
                      }`}
                    >
                      Fecha lejana
                    </button>
                    <button
                      type="button"
                      onClick={() => setSortBy('subject')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                        sortBy === 'subject'
                          ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-slate-900 [html[data-theme=dark]_&]:text-white shadow-2xs'
                          : 'text-slate-500 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
                      }`}
                    >
                      Materia (A-Z)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSortBy('status')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                        sortBy === 'status'
                          ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-slate-900 [html[data-theme=dark]_&]:text-white shadow-2xs'
                          : 'text-slate-500 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
                      }`}
                    >
                      Estado
                    </button>
                  </div>
                </div>

                <span className="text-[11px] text-slate-400 font-medium">
                  Mostrando {filteredActivities.length} de {activities.length} actividades
                </span>
              </div>
            </div>

            {/* Subject Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar text-xs">
              <button
                type="button"
                onClick={() => setSelectedSubjectFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  selectedSubjectFilter === 'all'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-200'
                }`}
              >
                Todas ({activities.length})
              </button>
              {subjects.map((sub) => {
                const count = activities.filter((a) => a.subject_id === sub.id).length;
                const isSelected = selectedSubjectFilter === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedSubjectFilter(sub.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: sub.color }} />
                    <span>{sub.name}</span>
                    <span className="opacity-70 text-[10px]">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Activities Rendering */}
          {filteredActivities.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border-2 border-dashed border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
              <FileText className="w-10 h-10 text-slate-300 [html[data-theme=dark]_&]:text-slate-600 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                No hay actividades con estos filtros
              </h3>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredActivities.map((act) => {
                const subject = getSubjectById(act.subject_id);
                const studentSubmission = getSubmissionForStudentAndActivity(currentStudent.id, act.id);
                const actBadge = getActivityBadge(act);

                return (
                  <article
                    key={act.id}
                    className="p-4 sm:p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 shadow-xs hover:shadow-md hover:border-indigo-400 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                      {/* Interactive Checklist Checkbox for Students */}
                      {role === 'student' && (
                        <button
                          type="button"
                          onClick={() => toggleTaskChecklist(act.id)}
                          className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border transition-all cursor-pointer shadow-2xs group ${
                            studentSubmission?.status === 'graded'
                              ? 'bg-emerald-500 border-emerald-600 text-white cursor-default'
                              : studentSubmission
                              ? 'bg-emerald-500 border-emerald-600 text-white hover:bg-rose-500 hover:border-rose-600'
                              : 'bg-white [html[data-theme=dark]_&]:bg-slate-800 border-slate-300 [html[data-theme=dark]_&]:border-slate-700 hover:border-indigo-500 hover:bg-indigo-50/50 [html[data-theme=dark]_&]:hover:bg-indigo-950/40 text-transparent hover:text-indigo-400'
                          }`}
                          title={
                            studentSubmission?.status === 'graded'
                              ? 'Calificada oficialmente'
                              : studentSubmission
                              ? 'Marcada como completada (clic para desmarcar)'
                              : 'Marcar como completada en tu checklist personal'
                          }
                        >
                          <Check className="w-4 h-4 stroke-[3]" />
                        </button>
                      )}

                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${actBadge.bg} ${actBadge.color} ${actBadge.border} font-mono font-bold text-xs`}>
                        {actBadge.label}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span
                            className="px-2.5 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-bold text-white shadow-2xs truncate"
                            style={{ backgroundColor: subject?.color || '#4f46e5' }}
                          >
                            {subject?.name || 'Materia'}
                          </span>
                          {getStatusBadge(act)}
                          <span className="text-[11px] text-slate-400 font-medium">
                            {act.grade_level || '10° Grado'}
                          </span>
                        </div>

                        <h3
                          onClick={() => setActivityForDetail(act)}
                          className={`text-sm sm:text-base font-bold transition-colors cursor-pointer leading-snug truncate ${
                            studentSubmission
                              ? 'line-through text-slate-400 [html[data-theme=dark]_&]:text-slate-500'
                              : 'text-slate-900 [html[data-theme=dark]_&]:text-white hover:text-indigo-600'
                          }`}
                        >
                          {act.title}
                        </h3>

                        <p className={`text-xs mt-0.5 line-clamp-1 ${
                          studentSubmission ? 'text-slate-400 [html[data-theme=dark]_&]:text-slate-600' : 'text-slate-500 [html[data-theme=dark]_&]:text-slate-400'
                        }`}>
                          {act.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
                      <div className="text-left sm:text-right text-xs">
                        <div className="flex items-center gap-1 text-slate-500 [html[data-theme=dark]_&]:text-slate-400 font-medium">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span>{new Date(act.due_date).toLocaleDateString()}</span>
                        </div>
                        <p className="text-[11px] font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mt-0.5">
                          {act.max_score} pts
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActivityForDetail(act)}
                          className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors"
                          title="Ver detalle"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {role === 'student' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleTaskChecklist(act.id)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 ${
                                studentSubmission
                                  ? 'bg-emerald-50 text-emerald-700 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-300 border border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800'
                                  : 'bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-emerald-950/60 text-slate-700 [html[data-theme=dark]_&]:text-slate-200'
                              }`}
                              title="Tachar tarea completada"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{studentSubmission ? 'Completada ✓' : 'Tachar'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setActivityForSubmit(act)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs"
                            >
                              <UploadCloud className="w-3.5 h-3.5" />
                              <span>{studentSubmission ? 'Modificar' : 'Entregar'}</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={onNavigateToGrades}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs"
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>Revisar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`¿Eliminar la actividad "${act.title}"?`)) {
                                  deleteActivity(act.id);
                                }
                              }}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 transition-colors"
                              title="Eliminar actividad"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modals - Strictly rendered for authorized teachers and admins only */}
      {canManageSubjects && (
        <>
          {/* Create Subject Modal (Strictly teachers and admins) */}
          <CreateSubjectModal
            isOpen={isCreateSubjectOpen}
            onClose={() => setIsCreateSubjectOpen(false)}
          />

          {/* Create Activity Modal */}
          <CreateActivityModal
            isOpen={isCreateActivityOpen}
            onClose={() => {
              setIsCreateActivityOpen(false);
              setSubjectPresetForActivity(undefined);
            }}
            defaultSubjectId={subjectPresetForActivity}
          />
        </>
      )}

      {/* Submission Modal for homework delivery */}
      <SubmissionModal
        activity={activityForSubmit}
        isOpen={!!activityForSubmit}
        onClose={() => setActivityForSubmit(null)}
      />

      {/* Activity Details & Attachments Modal */}
      <ActivityDetailModal
        activity={activityForDetail}
        isOpen={!!activityForDetail}
        onClose={() => setActivityForDetail(null)}
        onOpenSubmit={() => {
          if (activityForDetail) {
            setActivityForSubmit(activityForDetail);
          }
        }}
        onOpenGradeList={onNavigateToGrades}
        onOpenForum={onNavigateToForum}
      />
    </div>
  );
};
