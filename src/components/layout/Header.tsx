import React, { useState } from 'react';
import {
  Menu,
  GraduationCap,
  UserCheck,
  Moon,
  Sun,
  Bell,
  Sparkles,
  ChevronDown,
  Shield,
  LogOut,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { Logo } from '../common/Logo';
import { NotificationsModal } from '../notifications/NotificationsModal';

interface HeaderProps {
  onToggleMobileSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleMobileSidebar }) => {
  const {
    role,
    setRole,
    theme,
    setTheme,
    activeTab,
    currentStudent,
    setCurrentStudentId,
    students,
    submissions,
    activities,
    currentUser,
    unreadNotificationsCount,
    logout,
  } = useSchool();

  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  const tabLabels: Record<string, string> = {
    dashboard: 'Tablero Principal',
    news: 'Novedades Institucionales',
    activities: 'Módulo de Áreas & Asignaturas',
    library: 'Biblioteca Escolar',
    grades: role === 'teacher' ? 'Panel de Calificaciones' : role === 'admin' ? 'Supervisión de Notas' : 'Mis Calificaciones y Notas',
    attendance: role === 'admin' ? 'Supervisión de Asistencia' : 'Control de Asistencia de Aula',
    forum: 'Foro de Consultas',
    meetings: 'Clases y Sesiones en Vivo',
    users: 'Gestión de Usuarios & Roles',
    help: 'Centro de Ayuda',
  };

  // Calculate pending items
  const pendingTeacherReviews = submissions.filter((s) => s.status === 'submitted' || s.status === 'late').length;
  const studentSubmittedCount = submissions.filter((s) => s.student_id === currentStudent.id).length;
  const pendingStudentTasks = activities.length - studentSubmittedCount;

  const currentDisplayName =
    role === 'student'
      ? currentStudent.name
      : role === 'teacher'
      ? (currentUser?.role === 'teacher' ? currentUser.name : 'Prof. Edaiker Tomás')
      : (currentUser?.name || 'J. Torrealba (Admin)');
  const currentAvatar =
    role === 'student'
      ? currentStudent.avatar
      : role === 'teacher'
      ? (currentUser?.role === 'teacher' ? currentUser.avatar : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80')
      : (currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80');
  const roleSubtitle =
    role === 'admin'
      ? 'Administrador General'
      : role === 'teacher'
      ? 'Docente Titular'
      : (currentStudent.grade || 'Estudiante');

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 [html[data-theme=dark]_&]:bg-[#0f172a]/95 border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between transition-colors shadow-xs">
      {/* Left side: Hamburger & Brand */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobileSidebar}
          className="lg:hidden p-2 rounded-xl bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-700 [html[data-theme=dark]_&]:text-slate-200 hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500"
          aria-label="Abrir menú de navegación"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Logo size="sm" showText={false} className="flex sm:hidden" />
        <Logo size="sm" showText={true} className="hidden sm:flex" />

        {/* Current View Indicator / Breadcrumb */}
        <div className="hidden md:flex items-center gap-2 pl-4 border-l border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800">
            {tabLabels[activeTab] || 'Ecosistema'}
          </span>
        </div>
      </div>

      {/* Right side: Role Switcher, Student Selector, Theme, Notifications, User */}
      <div className="flex items-center gap-1.5 sm:gap-3">
        {/* Strictly Authenticated Role Badge (Profile defined by Login session - No in-app switching) */}
        <div
          id="authenticated-role-badge"
          className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-bold shadow-2xs select-none border ${
            role === 'admin'
              ? 'bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/60 border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300'
              : role === 'teacher'
              ? 'bg-blue-50 [html[data-theme=dark]_&]:bg-blue-950/60 border-blue-200 [html[data-theme=dark]_&]:border-blue-800 text-blue-700 [html[data-theme=dark]_&]:text-blue-300'
              : 'bg-sky-50 [html[data-theme=dark]_&]:bg-sky-950/60 border-sky-200 [html[data-theme=dark]_&]:border-sky-800 text-sky-700 [html[data-theme=dark]_&]:text-sky-300'
          }`}
          title={`Sesión activa: Perfil de ${role === 'admin' ? 'Directivo' : role === 'teacher' ? 'Docente' : 'Estudiante'}`}
        >
          {role === 'admin' ? (
            <Shield className="w-3.5 h-3.5 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 shrink-0" />
          ) : role === 'teacher' ? (
            <GraduationCap className="w-3.5 h-3.5 text-blue-600 [html[data-theme=dark]_&]:text-blue-400 shrink-0" />
          ) : (
            <UserCheck className="w-3.5 h-3.5 text-sky-600 [html[data-theme=dark]_&]:text-sky-400 shrink-0" />
          )}
          <span className="hidden min-[380px]:inline">{role === 'admin' ? 'Directivo' : role === 'teacher' ? 'Docente' : 'Estudiante'}</span>
        </div>

        {/* Notification Status Indicator */}
        <div className="relative">
          <button
            type="button"
            id="btn-header-notifications"
            onClick={() => setIsNotificationsOpen(true)}
            className="p-2 rounded-xl bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:text-indigo-600 hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-700 [html[data-theme=dark]_&]:hover:text-indigo-400 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 transition-colors cursor-pointer relative"
            title="Centro de Novedades & Notificaciones"
            aria-label="Abrir notificaciones"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-[10px] font-extrabold text-white flex items-center justify-center animate-pulse shadow-xs">
                {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
              </span>
            )}
          </button>
        </div>

        {/* Theme Toggle Button */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'standard' : 'dark')}
          className="p-2 rounded-xl bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-amber-400 hover:text-indigo-600 hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-700 transition-colors border border-slate-200 [html[data-theme=dark]_&]:border-slate-700"
          title={`Cambiar a tema ${theme === 'dark' ? 'estándar claro' : 'oscuro'}`}
          aria-label="Cambiar tema de color"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* User Profile & Logout Dropdown */}
        <div className="relative pl-1">
          <button
            onClick={() => setUserDropdownOpen((prev) => !prev)}
            className="flex items-center gap-2 p-1 rounded-2xl hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800/80 transition-colors"
            aria-label="Menú de usuario"
          >
            <img
              src={currentAvatar}
              alt="Foto de perfil"
              className="w-8 h-8 rounded-xl object-cover ring-2 ring-indigo-500/30"
            />
            <div className="hidden xl:flex flex-col text-left">
              <span className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white leading-tight">
                {currentDisplayName}
              </span>
              <span className="text-[10px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400 font-medium">
                {roleSubtitle}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {userDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setUserDropdownOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-56 bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-2xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 shadow-xl z-50 p-2 space-y-1 animate-fadeIn">
                <div className="p-2 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
                  <p className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate">
                    {currentDisplayName}
                  </p>
                  <p className="text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400 truncate">
                    {currentUser?.role === 'student' && currentUser.identification_number
                      ? `ID: ${currentUser.identification_number}`
                      : currentUser?.email || 'Sesión Activa'}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setUserDropdownOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2 p-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 [html[data-theme=dark]_&]:hover:bg-rose-950/40 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Interactive Notifications Center Modal */}
      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />
    </header>
  );
};

