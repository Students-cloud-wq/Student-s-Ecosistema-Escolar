import React, { useState, useRef, useEffect } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { ModalPortal } from '../common/ModalPortal';
import { AppNotification, NotificationType, TabView } from '../../types';
import { CreateNotificationModal } from './CreateNotificationModal';
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Check,
  CheckCheck,
  Clock,
  ExternalLink,
  FileCheck,
  Flame,
  Info,
  Megaphone,
  MessageSquare,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToTab?: (tab: TabView) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  onNavigateToTab,
}) => {
  const {
    role,
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteAdminNotification,
    setActiveTab,
  } = useSchool();

  const [activeFilter, setActiveFilter] = useState<'all' | 'unread' | 'urgent' | 'graded' | 'forum' | 'meetings'>('all');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  // Fluid smooth scroll to top when user changes filter tabs
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeFilter]);

  if (!isOpen) return null;

  // Filter list
  const filteredNotifications = notifications.filter((notif) => {
    if (activeFilter === 'unread') return !notif.is_read;
    if (activeFilter === 'urgent') return notif.priority === 'urgent' || notif.type === 'activity_urgent';
    if (activeFilter === 'graded') return notif.type === 'activity_graded';
    if (activeFilter === 'forum') return notif.type === 'forum_reply' || notif.type === 'forum_question';
    if (activeFilter === 'meetings') return notif.type === 'meeting_scheduled';
    return true;
  });

  const handleActionClick = (notif: AppNotification) => {
    markNotificationAsRead(notif.id);
    if (notif.link_tab) {
      if (onNavigateToTab) {
        onNavigateToTab(notif.link_tab);
      } else {
        setActiveTab(notif.link_tab);
      }
      setTimeout(() => {
        onClose();
      }, 40);
    }
  };

  const getNotificationIcon = (notif: AppNotification) => {
    switch (notif.type) {
      case 'activity_urgent':
        return <Flame className="w-5 h-5 text-rose-500 animate-pulse" />;
      case 'activity_graded':
        return <Award className="w-5 h-5 text-emerald-500" />;
      case 'new_activity':
        return <BookOpen className="w-5 h-5 text-indigo-500" />;
      case 'forum_reply':
      case 'forum_question':
        return <MessageSquare className="w-5 h-5 text-purple-500" />;
      case 'meeting_scheduled':
        return <Video className="w-5 h-5 text-sky-500" />;
      case 'calendar_alert':
        return <Clock className="w-5 h-5 text-amber-500 animate-pulse" />;
      case 'submission_received':
        return <FileCheck className="w-5 h-5 text-teal-500" />;
      case 'admin_broadcast':
      default:
        return <Megaphone className="w-5 h-5 text-amber-500" />;
    }
  };

  const getTypeBadgeLabel = (type: NotificationType) => {
    switch (type) {
      case 'activity_urgent':
        return 'Urgente (1 día o hoy)';
      case 'calendar_alert':
        return 'Fecha Clave / Examen';
      case 'activity_graded':
        return 'Calificada';
      case 'new_activity':
        return 'Actividad Nueva';
      case 'forum_reply':
        return 'Respuesta Foro';
      case 'forum_question':
        return 'Pregunta Foro';
      case 'meeting_scheduled':
        return 'Reunión Virtual';
      case 'submission_received':
        return 'Nueva Entrega';
      case 'admin_broadcast':
        return 'Comunicado Oficial';
      default:
        return 'Novedad';
    }
  };

  const getTypeBadgeStyle = (notif: AppNotification) => {
    if (notif.priority === 'urgent' || notif.type === 'activity_urgent') {
      return 'bg-rose-100 [html[data-theme=dark]_&]:bg-rose-950/60 text-rose-700 [html[data-theme=dark]_&]:text-rose-300 border-rose-200 [html[data-theme=dark]_&]:border-rose-900/60';
    }
    if (notif.type === 'activity_graded') {
      return 'bg-emerald-100 [html[data-theme=dark]_&]:bg-emerald-950/60 text-emerald-700 [html[data-theme=dark]_&]:text-emerald-300 border-emerald-200 [html[data-theme=dark]_&]:border-emerald-900/60';
    }
    if (notif.type === 'meeting_scheduled') {
      return 'bg-sky-100 [html[data-theme=dark]_&]:bg-sky-950/60 text-sky-700 [html[data-theme=dark]_&]:text-sky-300 border-sky-200 [html[data-theme=dark]_&]:border-sky-900/60';
    }
    if (notif.type === 'forum_reply' || notif.type === 'forum_question') {
      return 'bg-purple-100 [html[data-theme=dark]_&]:bg-purple-950/60 text-purple-700 [html[data-theme=dark]_&]:text-purple-300 border-purple-200 [html[data-theme=dark]_&]:border-purple-900/60';
    }
    if (notif.type === 'submission_received') {
      return 'bg-teal-100 [html[data-theme=dark]_&]:bg-teal-950/60 text-teal-700 [html[data-theme=dark]_&]:text-teal-300 border-teal-200 [html[data-theme=dark]_&]:border-teal-900/60';
    }
    return 'bg-indigo-100 [html[data-theme=dark]_&]:bg-indigo-950/60 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 border-indigo-200 [html[data-theme=dark]_&]:border-indigo-900/60';
  };

  return (
    <>
      <ModalPortal
        isOpen={isOpen}
        onClose={onClose}
        maxWidthClass="max-w-2xl"
        ariaLabel="Centro de Notificaciones y Novedades"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50 [html[data-theme=dark]_&]:bg-[#090f1f] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-xs">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold font-['Outfit'] text-slate-900 [html[data-theme=dark]_&]:text-white">
                  Centro de Novedades & Notificaciones
                </h2>
                {unreadNotificationsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-500 text-white animate-pulse">
                    {unreadNotificationsCount} nuevas
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-0.5">
                {role === 'student' && 'Novedades de actividades, calificaciones, urgencias, foro y reuniones.'}
                {role === 'teacher' && 'Avisos de entregas, dudas en foro, clases programadas y comunicados.'}
                {role === 'admin' && 'Gestión y auditoría de notificaciones institucionales.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            {/* Admin Create Notification Button */}
            {role === 'admin' && (
              <button
                type="button"
                id="btn-open-create-notification"
                onClick={() => setIsCreateModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                title="Emitir circular o notificación a la comunidad"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Crear Notificación</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-200/80 [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-300 [html[data-theme=dark]_&]:hover:bg-slate-700 transition-colors"
              title="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Navigation Bar & Actions */}
        <div className="px-6 py-2.5 border-b border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 bg-white [html[data-theme=dark]_&]:bg-slate-900/60 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none scroll-smooth smooth-scroll">
            {[
              { id: 'all', label: 'Todas', count: notifications.length },
              { id: 'unread', label: 'No leídas', count: unreadNotificationsCount },
              { id: 'urgent', label: '⚠️ Urgentes', count: notifications.filter((n) => n.priority === 'urgent' || n.type === 'activity_urgent').length },
              { id: 'graded', label: '✨ Calificadas', count: notifications.filter((n) => n.type === 'activity_graded').length },
              { id: 'forum', label: '💬 Foro', count: notifications.filter((n) => n.type === 'forum_reply' || n.type === 'forum_question').length },
              { id: 'meetings', label: '📹 Reuniones', count: notifications.filter((n) => n.type === 'meeting_scheduled').length },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeFilter === tab.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800/80 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-700'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      activeFilter === tab.id
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200 [html[data-theme=dark]_&]:bg-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {unreadNotificationsCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsAsRead}
              className="text-xs font-semibold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 hover:underline flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Marcar todas como leídas</span>
            </button>
          )}
        </div>

        {/* Notifications List with Fluid Smooth Scrolling */}
        <div
          ref={listRef}
          className="p-4 sm:p-6 overflow-y-auto max-h-[calc(78vh-130px)] space-y-3 scroll-smooth smooth-scroll custom-scrollbar overscroll-contain"
        >
          {filteredNotifications.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-400 [html[data-theme=dark]_&]:text-slate-500 mx-auto flex items-center justify-center">
                <Bell className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                  No hay notificaciones en este filtro
                </h3>
                <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-1 max-w-sm mx-auto">
                  Estás al día con todas las novedades académicas, actividades y comunicados oficiales.
                </p>
              </div>
            </div>
          ) : (
            filteredNotifications.map((notif, index) => {
              const isUrgent = notif.priority === 'urgent' || notif.type === 'activity_urgent';
              return (
                <div
                  key={notif.id}
                  style={{ animationDelay: `${Math.min(index * 25, 250)}ms` }}
                  className={`p-4 rounded-2xl border transition-all duration-300 ease-out animate-notif-item relative ${
                    notif.is_read
                      ? 'bg-white [html[data-theme=dark]_&]:bg-slate-900/50 border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800/80 opacity-85 hover:opacity-100'
                      : isUrgent
                      ? 'bg-rose-50/70 [html[data-theme=dark]_&]:bg-rose-950/20 border-rose-200 [html[data-theme=dark]_&]:border-rose-900/60 shadow-xs ring-1 ring-rose-500/20'
                      : 'bg-indigo-50/40 [html[data-theme=dark]_&]:bg-indigo-950/20 border-indigo-200/90 [html[data-theme=dark]_&]:border-indigo-900/50 shadow-xs'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`p-2.5 rounded-xl border shrink-0 ${
                        isUrgent
                          ? 'bg-rose-100 [html[data-theme=dark]_&]:bg-rose-950/60 border-rose-300 [html[data-theme=dark]_&]:border-rose-800'
                          : 'bg-white [html[data-theme=dark]_&]:bg-slate-800 border-slate-200 [html[data-theme=dark]_&]:border-slate-700'
                      }`}
                    >
                      {getNotificationIcon(notif)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${getTypeBadgeStyle(
                              notif
                            )}`}
                          >
                            {getTypeBadgeLabel(notif.type)}
                          </span>

                          {notif.subject_name && (
                            <span className="text-[11px] font-semibold text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                              • {notif.subject_name}
                            </span>
                          )}

                          {!notif.is_read && (
                            <span className="inline-block w-2 h-2 rounded-full bg-indigo-600 animate-ping" />
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400 [html[data-theme=dark]_&]:text-slate-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(notif.created_at).toLocaleDateString('es-ES', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>

                          {/* Admin can delete broadcast notifications */}
                          {role === 'admin' && notif.type === 'admin_broadcast' && (
                            <button
                              type="button"
                              onClick={() => deleteAdminNotification(notif.id)}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
                              title="Eliminar notificación institucional"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <h4 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white leading-snug">
                        {notif.title}
                      </h4>

                      <p className="text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-300 mt-1 leading-relaxed">
                        {notif.message}
                      </p>

                      {/* Footer Actions & Metadata */}
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60">
                        <div className="flex items-center gap-2">
                          {notif.author_name && (
                            <span className="text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                              Emisor: <strong>{notif.author_name}</strong>
                            </span>
                          )}

                          {notif.meta?.score !== undefined && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                notif.meta.score >= 3.2
                                  ? 'bg-emerald-100 text-emerald-800 [html[data-theme=dark]_&]:bg-emerald-950/60 [html[data-theme=dark]_&]:text-emerald-300'
                                  : 'bg-rose-100 text-rose-800 [html[data-theme=dark]_&]:bg-rose-950/60 [html[data-theme=dark]_&]:text-rose-300'
                              }`}
                            >
                              Nota: {notif.meta.score.toFixed(1)} / {notif.meta.max_score || 5.0}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {!notif.is_read && (
                            <button
                              type="button"
                              onClick={() => markNotificationAsRead(notif.id)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" />
                              <span>Marcar leída</span>
                            </button>
                          )}

                          {notif.link_tab && (
                            <button
                              type="button"
                              onClick={() => handleActionClick(notif)}
                              className="px-3 py-1 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors flex items-center gap-1"
                            >
                              <span>Ver sección</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ModalPortal>

      {/* Admin Create Notification Modal */}
      {isCreateModalOpen && (
        <CreateNotificationModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
        />
      )}
    </>
  );
};
