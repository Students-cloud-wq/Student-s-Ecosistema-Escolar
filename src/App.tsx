import React, { useState } from 'react';
import { SchoolProvider, useSchool } from './context/SchoolContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { DashboardView } from './components/dashboard/DashboardView';
import { ActivitiesView } from './components/activities/ActivitiesView';
import { SchoolLibraryModule } from './components/activities/library/SchoolLibraryModule';
import { GradesView } from './components/grades/GradesView';
import { ForumView } from './components/forum/ForumView';
import { MeetingsView } from './components/meetings/MeetingsView';
import { HelpView } from './components/help/HelpView';
import { UsersManagementView } from './components/admin/UsersManagementView';
import { NewsView } from './components/news/NewsView';
import { AttendanceView } from './components/attendance/AttendanceView';
import { LoginView } from './components/auth/LoginView';
import { ToastContainer } from './components/common/Toast';

const MainContent: React.FC = () => {
  const { activeTab, setActiveTab, currentUser, isAuthenticated, role } = useSchool();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Ensure document body and html are always freely scrollable on mount and on tab navigation
  React.useEffect(() => {
    document.body.style.overflow = '';
    document.body.style.overflowY = 'auto';
    document.documentElement.style.overflow = '';
    document.documentElement.style.overflowY = 'auto';
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [activeTab]);

  React.useEffect(() => {
    document.body.style.overflow = '';
    document.body.style.overflowY = 'auto';
    document.documentElement.style.overflow = '';
    document.documentElement.style.overflowY = 'auto';
  }, []);

  if (!isAuthenticated || !currentUser) {
    return (
      <>
        <LoginView />
        <ToastContainer />
      </>
    );
  }

  const isStudent = role === 'student';

  return (
    <div className="min-h-screen bg-slate-50 [html[data-theme=dark]_&]:bg-[#0b1329] text-slate-900 [html[data-theme=dark]_&]:text-slate-100 flex flex-col lg:flex-row transition-colors selection:bg-indigo-500 selection:text-white">
      {/* Vertical Navigation Tabs Sidebar */}
      <Sidebar
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Header */}
        <Header
          onToggleMobileSidebar={() => setMobileSidebarOpen((prev) => !prev)}
        />

        {/* Dynamic View Canvas */}
        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 sm:pb-28 lg:pb-8">
          {activeTab === 'dashboard' && (
            <DashboardView onNavigate={(tab) => setActiveTab(tab)} />
          )}
          {activeTab === 'news' && <NewsView />}
          {activeTab === 'users' && (
            role === 'admin' ? (
              <UsersManagementView />
            ) : (
              <DashboardView onNavigate={(tab) => setActiveTab(tab)} />
            )
          )}
          {activeTab === 'activities' && (
            <ActivitiesView
              onNavigateToGrades={() => setActiveTab('grades')}
              onNavigateToForum={() => setActiveTab('forum')}
            />
          )}
          {activeTab === 'library' && <SchoolLibraryModule />}
          {activeTab === 'grades' && <GradesView />}
          {activeTab === 'forum' && <ForumView />}
          {activeTab === 'meetings' && <MeetingsView />}
          {activeTab === 'attendance' && <AttendanceView />}
          {activeTab === 'help' && <HelpView />}
        </main>

        {/* Mobile-first bottom navigation bar */}
        <MobileBottomNav
          onToggleMobileSidebar={() => setMobileSidebarOpen((prev) => !prev)}
        />
      </div>

      {/* Floating System Toasts */}
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <SchoolProvider>
      <MainContent />
    </SchoolProvider>
  );
}

