import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Clock,
  BookOpen,
  AlertCircle,
  X,
  CheckCircle2,
  Users,
  GraduationCap,
  Landmark,
  PartyPopper,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { CalendarEventType, TabView } from '../../types';
import { ModalPortal } from '../common/ModalPortal';

interface InstitutionalCalendarProps {
  onNavigate?: (tab: TabView) => void;
  isCompact?: boolean;
  onCloseMobileDrawer?: () => void;
}

export const InstitutionalCalendar: React.FC<InstitutionalCalendarProps> = ({
  onNavigate,
  isCompact = false,
  onCloseMobileDrawer,
}) => {
  const {
    role,
    currentUser,
    calendarEvents,
    createCalendarEvent,
    deleteCalendarEvent,
    activities,
    meetings,
    getSubjectById,
    subjects,
  } = useSchool();

  // ONLY teachers and directivos/admins can assign dates.
  // Students are strictly forbidden from adding or modifying institutional dates.
  const canAssignDates = role === 'teacher' || role === 'admin';

  // Navigation state for month & year - always synchronized with current real date
  const [currentDate, setCurrentDate] = useState(() => new Date());
  
  // Real-time formatted date string for today (YYYY-MM-DD)
  const todayStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }, []);

  // Selected date is null initially so NO activities are displayed by default on open
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);
  const [isDayDetailOpen, setIsDayDetailOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  // New Event Form State - defaults to today's date
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });
  const [newType, setNewType] = useState<CalendarEventType>('exam');
  const [newSubjectId, setNewSubjectId] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [formError, setFormError] = useState('');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Aggregate all events: Automatically combine Activities due dates + Holiday dates + Assigned Institutional Dates
  const combinedEvents = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      date: string; // YYYY-MM-DD
      type: CalendarEventType;
      description?: string;
      subject_id?: string;
      activity_id?: string;
      author_name?: string;
      author_role?: string;
      is_automated_assignment?: boolean;
      canDelete?: boolean;
    }> = [];

    // 1. Automatically import activity due dates
    activities.forEach((act) => {
      if (!act) return;
      const dueDateRaw = typeof act.due_date === 'string' ? act.due_date : '';
      if (!dueDateRaw) return;
      const datePart = dueDateRaw.includes('T') ? dueDateRaw.split('T')[0] : dueDateRaw;
      const timePart = dueDateRaw.includes('T') ? dueDateRaw.split('T')[1].substring(0, 5) : '';
      list.push({
        id: `auto-act-${act.id}`,
        title: `Entrega: ${act.title || 'Actividad Escolar'}`,
        date: datePart,
        type: 'assignment',
        description: `Fecha límite de entrega (${timePart ? `${timePart} hrs` : 'cierre del día'}). Materia: ${
          getSubjectById(act.subject_id)?.name || 'General'
        }`,
        subject_id: act.subject_id,
        activity_id: act.id,
        author_name: act.teacher_name || 'Profesor Titular',
        author_role: 'teacher',
        is_automated_assignment: true,
        canDelete: false, // Managed via activities module
      });
    });

    // 2. Add institutional events and holidays from context
    calendarEvents.forEach((ev) => {
      if (!ev || !ev.date) return;
      const isAuthor =
        (currentUser && ev.author_id === currentUser.id) ||
        (role === 'admin' || currentUser?.role === 'admin') ||
        (role === 'teacher' && ev.author_role === 'teacher');

      list.push({
        id: ev.id,
        title: ev.title || 'Evento Institucional',
        date: ev.date,
        type: ev.type || 'institutional',
        description: ev.description,
        subject_id: ev.subject_id,
        activity_id: ev.activity_id,
        author_name: ev.author_name || (ev.is_official ? 'Directiva Institucional' : 'Docente'),
        author_role: ev.author_role,
        is_automated_assignment: false,
        canDelete: canAssignDates && ev.type !== 'holiday' && isAuthor,
      });
    });

    // 3. Add virtual meetings (Google Meet) to the calendar
    (meetings || []).forEach((m) => {
      if (!m || !m.date) return;
      const datePart = m.date.includes('T') ? m.date.split('T')[0] : m.date;
      const timePart = m.date.includes('T') ? m.date.split('T')[1].substring(0, 5) : '';
      list.push({
        id: `meet-${m.id}`,
        title: `Reunión Meet: ${m.title}`,
        date: datePart,
        type: 'meeting',
        description: `Sesión sincrónica en vivo (${timePart ? `${timePart} UTC` : 'horario programado'}). Docente: ${m.teacher_name}`,
        subject_id: m.subject_id,
        author_name: m.teacher_name,
        author_role: 'teacher',
        is_automated_assignment: false,
        canDelete: false,
      });
    });

    // Sort chronologically
    return list.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  }, [activities, meetings, calendarEvents, currentUser, role, getSubjectById, canAssignDates]);

  // Group events by date string (YYYY-MM-DD)
  const eventsByDate = useMemo(() => {
    const map: Record<string, typeof combinedEvents> = {};
    combinedEvents.forEach((ev) => {
      if (!ev.date) return;
      if (!map[ev.date]) {
        map[ev.date] = [];
      }
      map[ev.date].push(ev);
    });
    return map;
  }, [combinedEvents]);

  // Events on currently selected date
  const eventsOnSelectedDate = useMemo(() => {
    if (!selectedDateStr) return [];
    return combinedEvents.filter((e) => e.date === selectedDateStr);
  }, [combinedEvents, selectedDateStr]);

  // Month navigation
  const prevMonth = () => {
    setCurrentDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDateStr(todayStr);
  };

  // Calendar matrix calculation (Monday = 0, Sunday = 6)
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7; // Convert to Mon-first (0=Mon, 6=Sun)

  const monthName = new Intl.DateTimeFormat('es-CO', { month: 'long' }).format(currentDate);
  const formattedMonthYear = `${monthName.charAt(0).toUpperCase() + monthName.slice(1)} ${year}`;

  const formattedSelectedDate = useMemo(() => {
    if (!selectedDateStr) return '';
    const d = new Date(selectedDateStr + 'T12:00:00');
    return new Intl.DateTimeFormat('es-CO', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
  }, [selectedDateStr]);

  // Click on a day: opens the activities view for THAT day only
  const handleDayClick = (dayNumber: number) => {
    const formatted = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`;
    setSelectedDateStr(formatted);
    setIsDayDetailOpen(true);
  };

  const openAssignModalForDate = (dateStr?: string) => {
    if (dateStr) {
      setNewDate(dateStr);
    } else if (selectedDateStr) {
      setNewDate(selectedDateStr);
    } else {
      setNewDate(`${year}-${String(month + 1).padStart(2, '0')}-15`);
    }
    setFormError('');
    setIsAssignModalOpen(true);
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAssignDates) {
      setFormError('Los estudiantes no tienen permisos para asignar fechas institucionales.');
      return;
    }
    if (!newTitle.trim()) {
      setFormError('Por favor ingresa un título para la fecha institucional.');
      return;
    }
    if (!newDate) {
      setFormError('Por favor selecciona la fecha.');
      return;
    }

    const authorName =
      currentUser?.name || (role === 'admin' ? 'Dirección Académica' : 'Docente Titular');

    createCalendarEvent({
      title: newTitle.trim(),
      date: newDate,
      type: newType,
      subject_id: newSubjectId || undefined,
      description: newDescription.trim() || undefined,
      author_id: currentUser?.id,
      author_name: authorName,
      author_role: role,
      is_official: true,
    });

    setSelectedDateStr(newDate);
    setNewTitle('');
    setNewDescription('');
    setNewSubjectId('');
    setIsAssignModalOpen(false);
    setIsDayDetailOpen(true);
  };

  // Badge stylings by event type
  const getTypeBadge = (type: CalendarEventType) => {
    switch (type) {
      case 'assignment':
        return {
          label: 'Entrega de Tarea',
          bg: 'bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300 border-indigo-200/80',
          dot: 'bg-indigo-600',
          icon: BookOpen,
        };
      case 'holiday':
        return {
          label: 'Festivo / Receso',
          bg: 'bg-rose-50 text-rose-700 [html[data-theme=dark]_&]:bg-rose-950/80 [html[data-theme=dark]_&]:text-rose-300 border-rose-200/80',
          dot: 'bg-rose-500',
          icon: PartyPopper,
        };
      case 'exam':
        return {
          label: 'Evaluación / Examen',
          bg: 'bg-amber-50 text-amber-700 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-300 border-amber-200/80',
          dot: 'bg-amber-500',
          icon: GraduationCap,
        };
      case 'meeting':
        return {
          label: 'Reunión',
          bg: 'bg-sky-50 text-sky-700 [html[data-theme=dark]_&]:bg-sky-950/80 [html[data-theme=dark]_&]:text-sky-300 border-sky-200/80',
          dot: 'bg-sky-500',
          icon: Users,
        };
      case 'institutional':
      default:
        return {
          label: 'Institucional',
          bg: 'bg-sky-50 text-sky-700 [html[data-theme=dark]_&]:bg-sky-950/80 [html[data-theme=dark]_&]:text-sky-300 border-sky-200/80',
          dot: 'bg-sky-500',
          icon: Landmark,
        };
    }
  };

  return (
    <div
      id="institutional-calendar-card"
      className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs flex flex-col gap-4 select-none"
    >
      {/* Month Switcher & Controls Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80">
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800/80 rounded-xl p-1 border border-slate-200/60 [html[data-theme=dark]_&]:border-slate-700/60">
            <button
              id="btn-cal-prev-month"
              type="button"
              onClick={prevMonth}
              className="p-1.5 rounded-lg hover:bg-white [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-200 transition-all cursor-pointer shadow-2xs"
              title="Mes anterior"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white px-3 min-w-[140px] text-center font-['Outfit']">
              {formattedMonthYear}
            </span>
            <button
              id="btn-cal-next-month"
              type="button"
              onClick={nextMonth}
              className="p-1.5 rounded-lg hover:bg-white [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-200 transition-all cursor-pointer shadow-2xs"
              title="Mes siguiente"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            id="btn-cal-today"
            type="button"
            onClick={goToToday}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 [html[data-theme=dark]_&]:text-blue-400 px-3 py-2 rounded-xl hover:bg-blue-50 [html[data-theme=dark]_&]:hover:bg-blue-950/60 border border-blue-200/60 [html[data-theme=dark]_&]:border-blue-900/60 transition-colors cursor-pointer"
          >
            Hoy
          </button>
        </div>

        <div className="flex items-center gap-2">
          {canAssignDates && (
            <button
              id="btn-assign-date-header"
              type="button"
              onClick={() => openAssignModalForDate()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-all shadow-xs cursor-pointer"
              title="Asignar fecha para los estudiantes"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Asignar Fecha</span>
            </button>
          )}

          {onCloseMobileDrawer && (
            <button
              id="btn-close-calendar-drawer"
              type="button"
              onClick={onCloseMobileDrawer}
              className="p-2 rounded-xl hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 text-slate-400 hover:text-slate-600 [html[data-theme=dark]_&]:hover:text-slate-200 transition-colors cursor-pointer"
              title="Cerrar calendario"
              aria-label="Cerrar calendario"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Weekday Labels (Lun - Dom) */}
      <div className="grid grid-cols-7 text-center text-xs font-bold uppercase tracking-wider text-slate-400 [html[data-theme=dark]_&]:text-slate-500 py-1 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80">
        <span>Lun</span>
        <span>Mar</span>
        <span>Mié</span>
        <span>Jue</span>
        <span>Vie</span>
        <span className="text-blue-500/80">Sáb</span>
        <span className="text-blue-500/80">Dom</span>
      </div>

      {/* Days Grid - Clean, spacious month matrix */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {/* Empty slots for previous month offset */}
        {Array.from({ length: firstDayIndex }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className={`${
              isCompact ? 'h-11 sm:h-12' : 'h-14 sm:h-20'
            } rounded-xl sm:rounded-2xl bg-slate-50/30 [html[data-theme=dark]_&]:bg-slate-900/20 border border-transparent pointer-events-none opacity-20`}
          />
        ))}

        {/* Days in Month */}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const dayNum = i + 1;
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
          const isSelected = selectedDateStr === dateStr;
          const isToday = dateStr === todayStr;
          const dayEvents = eventsByDate[dateStr] || [];

          const hasAssignment = dayEvents.some((e) => e.type === 'assignment');
          const hasHoliday = dayEvents.some((e) => e.type === 'holiday');
          const hasExam = dayEvents.some((e) => e.type === 'exam');
          const hasInstitutional = dayEvents.some((e) => e.type === 'institutional' || e.type === 'meeting');

          return (
            <button
              key={`day-${dayNum}`}
              id={`cal-day-${dateStr}`}
              type="button"
              onClick={() => handleDayClick(dayNum)}
              className={`${
                isCompact ? 'h-11 sm:h-12 p-1' : 'h-14 sm:h-20 p-1.5 sm:p-2'
              } rounded-xl sm:rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer relative group ${
                isSelected
                  ? 'bg-blue-600 text-white font-bold shadow-md ring-2 ring-blue-500 border-blue-600 scale-[1.02]'
                  : isToday
                  ? 'bg-blue-50/90 [html[data-theme=dark]_&]:bg-blue-950/70 border-2 border-blue-400 text-blue-900 [html[data-theme=dark]_&]:text-blue-100 font-bold shadow-2xs'
                  : 'bg-white [html[data-theme=dark]_&]:bg-slate-900/60 border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800/80 hover:border-blue-400 [html[data-theme=dark]_&]:hover:border-blue-500 hover:bg-blue-50/40 [html[data-theme=dark]_&]:hover:bg-blue-950/30 text-slate-800 [html[data-theme=dark]_&]:text-slate-200'
              }`}
            >
              {/* Top: Day Number + Today Pill */}
              <div className="flex items-center justify-between w-full">
                <span
                  className={`text-xs sm:text-sm font-extrabold ${
                    isSelected ? 'text-white' : isToday ? 'text-blue-700 [html[data-theme=dark]_&]:text-blue-300' : ''
                  }`}
                >
                  {dayNum}
                </span>

                {isToday && (
                  <span
                    className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded-md uppercase tracking-wider ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-blue-100 [html[data-theme=dark]_&]:bg-blue-900 text-blue-700 [html[data-theme=dark]_&]:text-blue-300'
                    }`}
                  >
                    Hoy
                  </span>
                )}
              </div>

              {/* Event indicators (Clean color dots) */}
              <div className="flex items-center gap-1 flex-wrap mt-auto pt-1">
                {hasAssignment && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isSelected ? 'bg-white ring-1 ring-white/50' : 'bg-indigo-600 shadow-2xs'
                    }`}
                    title="Entrega de tarea programada"
                  />
                )}
                {hasExam && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isSelected ? 'bg-amber-200 ring-1 ring-white/50' : 'bg-amber-500 shadow-2xs'
                    }`}
                    title="Evaluación / Examen programado"
                  />
                )}
                {hasHoliday && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isSelected ? 'bg-rose-200 ring-1 ring-white/50' : 'bg-rose-500 shadow-2xs'
                    }`}
                    title="Día Festivo / Receso escolar"
                  />
                )}
                {hasInstitutional && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isSelected ? 'bg-sky-200 ring-1 ring-white/50' : 'bg-sky-500 shadow-2xs'
                    }`}
                    title="Evento institucional o reunión"
                  />
                )}

                {/* Day events counter if 2 or more */}
                {dayEvents.length > 1 && !isCompact && (
                  <span
                    className={`text-[10px] font-bold ml-auto hidden sm:inline ${
                      isSelected
                        ? 'text-white/90'
                        : 'text-slate-400 group-hover:text-blue-600 [html[data-theme=dark]_&]:group-hover:text-blue-400'
                    }`}
                  >
                    {dayEvents.length}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Legend & Hint - Visual guidance without showing activities list */}
      <div className="pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
        <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-medium">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 shrink-0" />
            <span>Entrega de tareas</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
            <span>Evaluaciones</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
            <span>Festivos / Receso</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shrink-0" />
            <span>Institucional</span>
          </div>
        </div>

        <p className="text-[11px] text-blue-600 [html[data-theme=dark]_&]:text-blue-400 font-semibold flex items-center gap-1 text-center">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Haz clic en un día para ver sus actividades</span>
        </p>
      </div>

      {/* POPUP / MODAL DE ACTIVIDADES DEL DÍA SELECCIONADO */}
      {/* Appears ONLY when the user clicks on a day */}
      <ModalPortal
        isOpen={isDayDetailOpen && !!selectedDateStr}
        onClose={() => setIsDayDetailOpen(false)}
        maxWidthClass="max-w-xl"
        ariaLabel={`Actividades del ${formattedSelectedDate}`}
      >
        <div className="p-5 sm:p-6 space-y-4">
          {/* Header of Selected Day */}
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-blue-50 text-blue-600 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-400 shrink-0">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit'] capitalize">
                  {formattedSelectedDate}
                </h3>
                <p className="text-xs text-slate-400">
                  {eventsOnSelectedDate.length === 0
                    ? 'Sin actividades programadas'
                    : `${eventsOnSelectedDate.length} ${
                        eventsOnSelectedDate.length === 1
                          ? 'actividad o evento registrado'
                          : 'actividades o eventos registrados'
                      }`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsDayDetailOpen(false)}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 text-slate-500 hover:text-slate-800 [html[data-theme=dark]_&]:text-slate-300 [html[data-theme=dark]_&]:hover:text-white transition-colors cursor-pointer"
              title="Cerrar vista de actividades"
              aria-label="Cerrar vista de actividades"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Activities List for Selected Day */}
          {eventsOnSelectedDate.length > 0 ? (
            <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1 custom-scrollbar">
              {eventsOnSelectedDate.map((ev) => {
                const badge = getTypeBadge(ev.type);
                const BadgeIcon = badge.icon;
                const subject = ev.subject_id ? getSubjectById(ev.subject_id) : undefined;

                return (
                  <div
                    key={ev.id}
                    className="p-3.5 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/70 border border-slate-200/70 [html[data-theme=dark]_&]:border-slate-800/80 space-y-2 hover:border-blue-300 [html[data-theme=dark]_&]:hover:border-blue-700 transition-all shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${badge.bg}`}
                        >
                          <BadgeIcon className="w-3 h-3" />
                          <span>{badge.label}</span>
                        </span>

                        {subject && (
                          <span
                            className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold text-white shadow-2xs"
                            style={{ backgroundColor: subject.color || '#2563eb' }}
                          >
                            {subject.name}
                          </span>
                        )}
                      </div>

                      {ev.canDelete && (
                        <button
                          type="button"
                          onClick={() => deleteCalendarEvent(ev.id)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 [html[data-theme=dark]_&]:hover:bg-rose-950/60 transition-colors cursor-pointer"
                          title="Eliminar evento institucional"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                      {ev.title}
                    </h4>

                    {ev.description && (
                      <p className="text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-300 leading-relaxed bg-white/60 [html[data-theme=dark]_&]:bg-slate-800/40 p-2 rounded-xl border border-slate-100 [html[data-theme=dark]_&]:border-slate-800/60">
                        {ev.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-200/50 [html[data-theme=dark]_&]:border-slate-800/50">
                      <span>Asignado por: {ev.author_name}</span>

                      {ev.is_automated_assignment && onNavigate && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsDayDetailOpen(false);
                            if (onCloseMobileDrawer) onCloseMobileDrawer();
                            onNavigate('activities');
                          }}
                          className="font-bold text-blue-600 hover:text-blue-700 [html[data-theme=dark]_&]:text-blue-400 flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <span>Ver Tarea Completa</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-slate-50/70 [html[data-theme=dark]_&]:bg-slate-900/50 border border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60 text-center space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-400 flex items-center justify-center mx-auto">
                <CalendarIcon className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                Sin actividades programadas
              </h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                No hay entregas de tareas, exámenes ni eventos institucionales agendados para este día.
              </p>

              {canAssignDates && selectedDateStr && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDayDetailOpen(false);
                      openAssignModalForDate(selectedDateStr);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-all shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Programar Actividad / Evaluación en este día</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Modal Footer Controls */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
            {canAssignDates && selectedDateStr ? (
              <button
                type="button"
                onClick={() => {
                  setIsDayDetailOpen(false);
                  openAssignModalForDate(selectedDateStr);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agendar en este día</span>
              </button>
            ) : (
              <div />
            )}

            <button
              type="button"
              onClick={() => setIsDayDetailOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Volver al Calendario
            </button>
          </div>
        </div>
      </ModalPortal>

      {/* Modal / Dialog to Assign Date (Available ONLY for Teachers & Admins) */}
      <ModalPortal
        isOpen={isAssignModalOpen && canAssignDates}
        onClose={() => setIsAssignModalOpen(false)}
        maxWidthClass="max-w-lg"
        ariaLabel="Asignar Fecha Institucional"
      >
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-400">
                <CalendarIcon className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                  Asignar Fecha Institucional
                </h3>
                <p className="text-[11px] text-slate-400">
                  Visible automáticamente para los estudiantes del ecosistema
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsAssignModalOpen(false)}
              className="p-1.5 rounded-lg hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 text-slate-400 hover:text-slate-600 [html[data-theme=dark]_&]:hover:text-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 text-rose-700 [html[data-theme=dark]_&]:bg-rose-950/80 [html[data-theme=dark]_&]:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleCreateEvent} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1">
                Título del Evento o Actividad *
              </label>
              <input
                type="text"
                required
                placeholder="Ej: Evaluación Bimestral de Ciencias, Entrega de Proyecto..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1">
                  Fecha *
                </label>
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1">
                  Tipo de Evento
                </label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as CalendarEventType)}
                  className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="exam">Evaluación / Examen</option>
                  <option value="institutional">Evento Institucional</option>
                  <option value="meeting">Reunión de Padres / Directiva</option>
                  <option value="assignment">Entrega Especial</option>
                  <option value="holiday">Día Festivo / Jornada Pedagógica</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1">
                Materia Asociada (Opcional)
              </label>
              <select
                value={newSubjectId}
                onChange={(e) => setNewSubjectId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-xs bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Ninguna / Toda la institución</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name} ({sub.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1">
                Descripción o Instrucciones para Estudiantes
              </label>
              <textarea
                rows={3}
                placeholder="Detalles sobre temas a evaluar, salón, materiales requeridos, etc."
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsAssignModalOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 [html[data-theme=dark]_&]:text-slate-300 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-all shadow-xs cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Publicar en Calendario</span>
              </button>
            </div>
          </form>
        </div>
      </ModalPortal>
    </div>
  );
};
