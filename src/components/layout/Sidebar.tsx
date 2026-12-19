import React from 'react';
import {
  LayoutDashboard,
  Newspaper,
  BookOpen,
  BookMarked,
  Award,
  MessageSquareQuote,
  Video,
  HelpCircle,
  X,
  GraduationCap,
  Sparkles,
  ChevronRight,
  Users,
  Shield,
  LogOut,
  CheckCircle2,
  Megaphone,
  BarChart3,
  FileCheck,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { Logo } from '../common/Logo';
import { TabView } from '../../types';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavSection {
  title: string;
  items: {
    id: TabView;
    label: string;
    icon: React.ReactNode;
    badge?: number | string;
    badgeColor?: string;
  }[];
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const {
    activeTab,
    setActiveTab,
    role,
    subjects,
    activities,
    libraryResources,
    submissions,
    newsList,
    currentStudent,
    currentUser,
    users,
    questions,
    logout,
    showToast,
  } = useSchool();

  const isTeacher = role === 'teacher';
  const isAdmin = role === 'admin';
  const isStudent = role === 'student';

  // Pending counts
  const pendingTeacherReviews = submissions.filter(
    (s) => s.status === 'submitted' || s.status === 'late'
  );
  const studentSubmittedCount = submissions.filter(
    (s) => s.student_id === currentStudent.id
  ).length;
  const pendingStudentTasks = activities.length - studentSubmittedCount;
  const unansweredQuestionsCount = questions.filter((q) => q.replies.length === 0).length;

  // --------------------------------------------------------------------------
  // ROLE-SPECIFIC CUSTOM NAVIGATION TREES
  // --------------------------------------------------------------------------
  const getNavSections = (): NavSection[] => {
    // 1. DIRECTIVOS (Admin / Rectoría / Coordinación)
    if (isAdmin) {
      return [
        {
          title: 'Dirección & Gobernanza',
          items: [
            {
              id: 'dashboard',
              label: 'Consola de Rectoría',
              icon: <LayoutDashboard className="w-4 h-4" />,
            },
            {
              id: 'users',
              label: 'Directorio de Personal',
              icon: <Users className="w-4 h-4" />,
              badge: users.length,
              badgeColor: 'bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300 border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800',
            },
            {
              id: 'news',
              label: 'Comunicados Oficiales',
              icon: <Megaphone className="w-4 h-4" />,
              badge: newsList.length > 0 ? newsList.length : undefined,
              badgeColor: 'bg-purple-50 text-purple-700 [html[data-theme=dark]_&]:bg-purple-950/80 [html[data-theme=dark]_&]:text-purple-300 border-purple-200 [html[data-theme=dark]_&]:border-purple-800',
            },
          ],
        },
        {
          title: 'Supervisión Académica',
          items: [
            {
              id: 'grades',
              label: 'Auditoría de Calificaciones',
              icon: <BarChart3 className="w-4 h-4" />,
              badge: pendingTeacherReviews.length > 0 ? pendingTeacherReviews.length : undefined,
              badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
            },
            {
              id: 'activities',
              label: 'Monitoreo de Asignaturas',
              icon: <BookOpen className="w-4 h-4" />,
              badge: subjects.length,
              badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
            },
            {
              id: 'attendance',
              label: 'Reportes de Asistencia',
              icon: <CheckCircle2 className="w-4 h-4" />,
            },
          ],
        },
        {
          title: 'Repositorio & Soporte',
          items: [
            {
              id: 'library',
              label: 'Repositorio Institucional',
              icon: <BookMarked className="w-4 h-4" />,
              badge: libraryResources.length,
            },
            {
              id: 'meetings',
              label: 'Salas & Aulas Virtuales',
              icon: <Video className="w-4 h-4" />,
              badge: 'Meet',
              badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
            },
            {
              id: 'help',
              label: 'Auditoría & Soporte',
              icon: <HelpCircle className="w-4 h-4" />,
            },
          ],
        },
      ];
    }

    // 2. DOCENTES (Profesores Titulares)
    if (isTeacher) {
      return [
        {
          title: 'Gestión de Aula',
          items: [
            {
              id: 'dashboard',
              label: 'Panel Docente',
              icon: <LayoutDashboard className="w-4 h-4" />,
            },
            {
              id: 'activities',
              label: 'Actividades & Talleres',
              icon: <BookOpen className="w-4 h-4" />,
              badge: activities.length,
              badgeColor: 'bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-300 border-blue-200 [html[data-theme=dark]_&]:border-blue-800',
            },
            {
              id: 'grades',
              label: 'Calificador & Rúbricas',
              icon: <Award className="w-4 h-4" />,
              badge: pendingTeacherReviews.length > 0 ? pendingTeacherReviews.length : undefined,
              badgeColor: 'bg-rose-50 text-rose-700 [html[data-theme=dark]_&]:bg-rose-950/80 [html[data-theme=dark]_&]:text-rose-300 border-rose-200 [html[data-theme=dark]_&]:border-rose-800',
            },
            {
              id: 'attendance',
              label: 'Control de Asistencia',
              icon: <CheckCircle2 className="w-4 h-4" />,
            },
          ],
        },
        {
          title: 'Interacción & Clases',
          items: [
            {
              id: 'meetings',
              label: 'Clases en Vivo (Meet)',
              icon: <Video className="w-4 h-4" />,
              badge: 'Meet',
              badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
            },
            {
              id: 'forum',
              label: 'Consultas de Alumnos',
              icon: <MessageSquareQuote className="w-4 h-4" />,
              badge: unansweredQuestionsCount > 0 ? unansweredQuestionsCount : undefined,
              badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
            },
            {
              id: 'news',
              label: 'Novedades Institucionales',
              icon: <Newspaper className="w-4 h-4" />,
              badge: newsList.length > 0 ? newsList.length : undefined,
            },
          ],
        },
        {
          title: 'Material & Guía',
          items: [
            {
              id: 'library',
              label: 'Biblioteca Pedagógica',
              icon: <BookMarked className="w-4 h-4" />,
              badge: libraryResources.length,
            },
            {
              id: 'help',
              label: 'Manual del Docente',
              icon: <HelpCircle className="w-4 h-4" />,
            },
          ],
        },
      ];
    }

    // 3. ESTUDIANTES
    return [
      {
        title: 'Mi Aprendizaje',
        items: [
          {
            id: 'dashboard',
            label: 'Mi Tablero',
            icon: <LayoutDashboard className="w-4 h-4" />,
          },
          {
            id: 'activities',
            label: 'Mis Asignaturas & Tareas',
            icon: <BookOpen className="w-4 h-4" />,
            badge: pendingStudentTasks > 0 ? pendingStudentTasks : undefined,
            badgeColor: 'bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-300 border-blue-200 [html[data-theme=dark]_&]:border-blue-800',
          },
          {
            id: 'grades',
            label: 'Calificaciones & Simulador',
            icon: <Award className="w-4 h-4" />,
            badge: 'Simulador',
            badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
          },
          {
            id: 'library',
            label: 'Biblioteca Escolar',
            icon: <BookMarked className="w-4 h-4" />,
            badge: libraryResources.length,
          },
        ],
      },
      {
        title: 'Comunidad & Horario',
        items: [
          {
            id: 'news',
            label: 'Novedades Escolares',
            icon: <Newspaper className="w-4 h-4" />,
            badge: newsList.length > 0 ? newsList.length : undefined,
          },
          {
            id: 'forum',
            label: 'Foro de Preguntas',
            icon: <MessageSquareQuote className="w-4 h-4" />,
          },
          {
            id: 'meetings',
            label: 'Clases Virtuales (Meet)',
            icon: <Video className="w-4 h-4" />,
            badge: 'Meet',
            badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
          },
        ],
      },
      {
        title: 'Apoyo',
        items: [
          {
            id: 'help',
            label: 'Guía del Estudiante',
            icon: <HelpCircle className="w-4 h-4" />,
          },
        ],
      },
    ];
  };

  const navSections = getNavSections();

  const handleSelectTab = (tab: TabView) => {
    setActiveTab(tab);
    onClose();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayName =
    role === 'student'
      ? currentStudent.name
      : role === 'teacher'
      ? (currentUser?.role === 'teacher' ? currentUser.name : 'Prof. Edaiker Tomás')
      : (currentUser ? currentUser.name : 'J. Torrealba (Admin)');

  // Color theme classes per role
  const roleTheme = {
    admin: {
      accentText: 'text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300',
      accentBg: 'bg-indigo-600',
      activeItemBg: 'bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/70 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800',
      tag: 'Directivo / Rectoría',
    },
    teacher: {
      accentText: 'text-blue-700 [html[data-theme=dark]_&]:text-blue-300',
      accentBg: 'bg-blue-600',
      activeItemBg: 'bg-blue-50 [html[data-theme=dark]_&]:bg-blue-950/70 text-blue-700 [html[data-theme=dark]_&]:text-blue-300 border-blue-200/80 [html[data-theme=dark]_&]:border-blue-800',
      tag: 'Docente Titular',
    },
    student: {
      accentText: 'text-sky-700 [html[data-theme=dark]_&]:text-sky-300',
      accentBg: 'bg-sky-600',
      activeItemBg: 'bg-sky-50 [html[data-theme=dark]_&]:bg-sky-950/70 text-sky-700 [html[data-theme=dark]_&]:text-sky-300 border-sky-200/80 [html[data-theme=dark]_&]:border-sky-800',
      tag: currentStudent.grade_level || 'Estudiante',
    },
  }[role];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-72 bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border-r border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } shadow-xl lg:shadow-none`}
      >
        {/* Top Section */}
        <div className="flex flex-col flex-1 overflow-y-auto custom-scrollbar">
          {/* Header in sidebar */}
          <div className="p-5 flex items-center justify-between border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
            <Logo size="md" showText={true} />
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 [html[data-theme=dark]_&]:hover:text-white hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 cursor-pointer"
              aria-label="Cerrar menú"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Role Status Capsule */}
          <div className="p-4 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
            <div
              className={`p-3.5 rounded-2xl border transition-all ${
                role === 'admin'
                  ? 'bg-indigo-50/70 [html[data-theme=dark]_&]:bg-indigo-950/40 border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800/60'
                  : role === 'teacher'
                  ? 'bg-blue-50/70 [html[data-theme=dark]_&]:bg-blue-950/40 border-blue-200/80 [html[data-theme=dark]_&]:border-blue-800/60'
                  : 'bg-sky-50/70 [html[data-theme=dark]_&]:bg-sky-950/40 border-sky-200/80 [html[data-theme=dark]_&]:border-sky-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-xs text-white ${roleTheme.accentBg}`}
                >
                  {role === 'admin' ? (
                    <Shield className="w-5 h-5" />
                  ) : role === 'teacher' ? (
                    <GraduationCap className="w-5 h-5" />
                  ) : (
                    <Sparkles className="w-5 h-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] uppercase tracking-wider font-extrabold block truncate ${roleTheme.accentText}`}
                    >
                      {roleTheme.tag}
                    </span>
                    <span className="relative flex h-2 w-2">
                      <span
                        className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                          role === 'admin' ? 'bg-indigo-400' : role === 'teacher' ? 'bg-blue-400' : 'bg-sky-400'
                        }`}
                      />
                      <span
                        className={`relative inline-flex rounded-full h-2 w-2 ${
                          role === 'admin' ? 'bg-indigo-600' : role === 'teacher' ? 'bg-blue-600' : 'bg-sky-500'
                        }`}
                      />
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 truncate mt-0.5">
                    {displayName}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Vertical Navigation Tabs with Custom Role Sections */}
          <nav className="p-3 space-y-4" aria-label="Navegación personalizada">
            {navSections.map((section, sIdx) => (
              <div key={sIdx} className="space-y-1">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 [html[data-theme=dark]_&]:text-slate-500">
                  {section.title}
                </div>

                {section.items.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelectTab(item.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all group text-left cursor-pointer ${
                        isActive
                          ? `${roleTheme.activeItemBg} font-bold shadow-xs border`
                          : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-100/80 [html[data-theme=dark]_&]:hover:bg-slate-800/60 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`p-1.5 rounded-lg transition-colors ${
                            isActive
                              ? `${roleTheme.accentBg} text-white shadow-xs`
                              : 'text-slate-400 [html[data-theme=dark]_&]:text-slate-400 group-hover:text-slate-800 [html[data-theme=dark]_&]:group-hover:text-white group-hover:bg-slate-100 [html[data-theme=dark]_&]:group-hover:bg-slate-800'
                          }`}
                        >
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {item.badge !== undefined && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              isActive
                                ? `${roleTheme.accentBg} text-white border-transparent`
                                : item.badgeColor || 'bg-slate-100 text-slate-600 border-slate-200 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-300 [html[data-theme=dark]_&]:border-slate-700'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                        <ChevronRight
                          className={`w-3.5 h-3.5 transition-transform ${
                            isActive
                              ? 'text-slate-700 [html[data-theme=dark]_&]:text-slate-300 translate-x-0.5'
                              : 'text-slate-300 [html[data-theme=dark]_&]:text-slate-600 opacity-0 group-hover:opacity-100'
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50/50 [html[data-theme=dark]_&]:bg-[#0b1329]">
          {/* Logout Button */}
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold text-rose-600 [html[data-theme=dark]_&]:text-rose-400 hover:bg-rose-50 [html[data-theme=dark]_&]:hover:bg-rose-950/40 border border-rose-200 [html[data-theme=dark]_&]:border-rose-900/60 transition-all shadow-xs cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>
    </>
  );
};
