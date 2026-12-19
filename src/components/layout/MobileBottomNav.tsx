import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Award,
  BookMarked,
  CheckCircle2,
  Users,
  BarChart3,
  Menu,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { TabView } from '../../types';

interface MobileBottomNavProps {
  onToggleMobileSidebar: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onToggleMobileSidebar }) => {
  const {
    role,
    activeTab,
    setActiveTab,
    activities,
    submissions,
    currentStudent,
    users,
  } = useSchool();

  const isStudent = role === 'student';
  const isTeacher = role === 'teacher';
  const isAdmin = role === 'admin';

  // Badges calculations
  const studentSubmittedCount = submissions.filter(
    (s) => s.student_id === currentStudent?.id
  ).length;
  const pendingStudentTasks = Math.max(0, activities.length - studentSubmittedCount);
  const pendingTeacherReviews = submissions.filter(
    (s) => s.status === 'submitted' || s.status === 'late'
  ).length;

  interface NavItem {
    id: TabView | 'menu';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    isMenuToggle?: boolean;
  }

  const getNavItems = (): NavItem[] => {
    if (isStudent) {
      return [
        { id: 'dashboard', label: 'Inicio', icon: LayoutDashboard },
        { id: 'activities', label: 'Tareas', icon: BookOpen, badge: pendingStudentTasks > 0 ? pendingStudentTasks : undefined },
        { id: 'grades', label: 'Boletín', icon: Award },
        { id: 'library', label: 'Biblioteca', icon: BookMarked },
        { id: 'menu', label: 'Menú', icon: Menu, isMenuToggle: true },
      ];
    }
    if (isTeacher) {
      return [
        { id: 'dashboard', label: 'Inicio', icon: LayoutDashboard },
        { id: 'activities', label: 'Tareas', icon: BookOpen },
        { id: 'grades', label: 'Calificar', icon: Award, badge: pendingTeacherReviews > 0 ? pendingTeacherReviews : undefined },
        { id: 'attendance', label: 'Asistencia', icon: CheckCircle2 },
        { id: 'menu', label: 'Menú', icon: Menu, isMenuToggle: true },
      ];
    }
    // Admin / Directivo
    return [
      { id: 'dashboard', label: 'Inicio', icon: LayoutDashboard },
      { id: 'attendance', label: 'Asistencia', icon: CheckCircle2 },
      { id: 'users', label: 'Personal', icon: Users, badge: users.length },
      { id: 'grades', label: 'Auditoría', icon: BarChart3 },
      { id: 'menu', label: 'Menú', icon: Menu, isMenuToggle: true },
    ];
  };

  const navItems = getNavItems();

  const handleItemClick = (item: NavItem) => {
    if (item.isMenuToggle) {
      onToggleMobileSidebar();
    } else {
      setActiveTab(item.id as TabView);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <nav
      id="mobile-bottom-navigation"
      aria-label="Navegación móvil inferior"
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white/95 [html[data-theme=dark]_&]:bg-[#0f172a]/95 backdrop-blur-lg border-t border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800/90 shadow-lg px-1.5 py-1 select-none transition-colors"
      style={{ paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom))' }}
    >
      <div className="grid grid-cols-5 items-center justify-around max-w-md mx-auto">
        {navItems.map((item) => {
          const isActive = !item.isMenuToggle && activeTab === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleItemClick(item)}
              className={`relative flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all cursor-pointer min-h-[48px] active:scale-95 ${
                isActive
                  ? 'text-blue-600 [html[data-theme=dark]_&]:text-blue-400 font-bold'
                  : 'text-slate-500 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-800 [html[data-theme=dark]_&]:hover:text-slate-200'
              }`}
            >
              {/* Icon Container with Badge */}
              <div className="relative">
                <div
                  className={`p-1 rounded-xl transition-all ${
                    isActive
                      ? 'bg-blue-50 [html[data-theme=dark]_&]:bg-blue-950/80'
                      : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-[10px] font-extrabold text-white flex items-center justify-center shadow-xs">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>

              {/* Label */}
              <span className="text-[10px] leading-tight tracking-tight mt-0.5 truncate max-w-full">
                {item.label}
              </span>

              {/* Active Dot Indicator */}
              {isActive && (
                <span className="w-1 h-1 rounded-full bg-blue-600 [html[data-theme=dark]_&]:bg-blue-400 mt-0.5" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
