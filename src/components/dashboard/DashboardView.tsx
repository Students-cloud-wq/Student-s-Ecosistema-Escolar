import React from 'react';
import { useSchool } from '../../context/SchoolContext';
import { TabView } from '../../types';
import { AdminDashboardView } from './AdminDashboardView';
import { TeacherDashboardView } from './TeacherDashboardView';
import { StudentDashboardView } from './StudentDashboardView';

interface DashboardViewProps {
  onNavigate: (tab: TabView) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { role, currentUser } = useSchool();

  // 1. Directivos / Rectoría / Administración
  if (role === 'admin' || (currentUser?.role === 'admin' && role === 'admin')) {
    return <AdminDashboardView onNavigate={onNavigate} />;
  }

  // 2. Docentes Titulares
  if (role === 'teacher') {
    return <TeacherDashboardView onNavigate={onNavigate} />;
  }

  // 3. Estudiantes
  return <StudentDashboardView onNavigate={onNavigate} />;
};
