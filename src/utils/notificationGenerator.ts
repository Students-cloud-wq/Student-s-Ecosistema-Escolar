import {
  Activity,
  AppNotification,
  CalendarEvent,
  ForumQuestion,
  Grade,
  Meeting,
  StudentProfile,
  Subject,
  Submission,
  UserAccount,
  UserRole,
} from '../types';

interface NotificationGeneratorParams {
  role: UserRole;
  currentStudent: StudentProfile;
  currentUser: UserAccount | null;
  activities: Activity[];
  submissions: Submission[];
  grades: Grade[];
  subjects: Subject[];
  forumQuestions: ForumQuestion[];
  meetings: Meeting[];
  calendarEvents?: CalendarEvent[];
  adminNotifications: AppNotification[];
  readNotificationIds: string[];
}

/**
 * Computes live, personalized notifications for the currently active user role
 * based on real ecosystem data and admin announcements.
 */
export function generateUserNotifications({
  role,
  currentStudent,
  currentUser,
  activities,
  submissions,
  grades,
  subjects,
  forumQuestions,
  meetings,
  calendarEvents = [],
  adminNotifications,
  readNotificationIds,
}: NotificationGeneratorParams): AppNotification[] {
  const result: AppNotification[] = [];
  const readSet = new Set(readNotificationIds);
  const now = new Date('2026-09-23T06:23:00Z'); // Anchored to platform simulation time

  const getSubject = (id?: string) => subjects.find((s) => s.id === id);
  const getActivity = (id?: string) => activities.find((a) => a.id === id);

  // Helper to check if an activity is urgent (within 36 hours or today/tomorrow and unsubmitted)
  const isUrgentActivity = (act: Activity, hasSubmitted: boolean) => {
    if (hasSubmitted) return false;
    const dueDate = new Date(act.due_date);
    const diffHours = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    // Vence hoy o mañana (entre 0 y 48 horas)
    return diffHours >= -4 && diffHours <= 48;
  };

  // -------------------------------------------------------------
  // 1. ESTUDIANTE NOTIFICATIONS
  // -------------------------------------------------------------
  if (role === 'student') {
    // A. Actividad urgente (falta 1 día o es el mismo día y no ha entregado)
    activities.forEach((act) => {
      const studentSub = submissions.find(
        (s) =>
          s.activity_id === act.id &&
          (s.student_id === currentStudent.id ||
            s.student_id === `user-${currentStudent.id}` ||
            s.student_id === currentStudent.id.replace('user-', ''))
      );
      const hasSubmitted = !!studentSub && studentSub.status !== 'pending';

      if (isUrgentActivity(act, hasSubmitted)) {
        const id = `notif-urgent-${currentStudent.id}-${act.id}`;
        const subject = getSubject(act.subject_id);
        const dueFormatted = new Date(act.due_date).toLocaleDateString('es-ES', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        });
        result.push({
          id,
          type: 'activity_urgent',
          title: `⚠️ ¡Actividad Urgente! ${act.title}`,
          message: `Falta 1 día o vence hoy (${dueFormatted}) en ${subject?.name || 'la asignatura'}. Entrega tu actividad a tiempo para evitar reprobación.`,
          created_at: act.created_at || now.toISOString(),
          target: 'students',
          is_read: readSet.has(id),
          priority: 'urgent',
          author_name: act.teacher_name,
          author_role: 'teacher',
          link_tab: 'activities',
          target_id: act.id,
          subject_name: subject?.name,
          meta: {
            due_date: act.due_date,
          },
        });
      }
    });

    // B. Actividad nueva (nuevas tareas asignadas para el grado)
    activities.slice(0, 4).forEach((act) => {
      const id = `notif-new-act-${act.id}`;
      const subject = getSubject(act.subject_id);
      const dueFormatted = new Date(act.due_date).toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
      });
      result.push({
        id,
        type: 'new_activity',
        title: `📚 Actividad Nueva: ${act.title}`,
        message: `${act.teacher_name} ha publicado una nueva actividad en ${subject?.name || 'Materia'}. Fecha de entrega: ${dueFormatted}.`,
        created_at: act.created_at || now.toISOString(),
        target: 'students',
        is_read: readSet.has(id),
        priority: 'normal',
        author_name: act.teacher_name,
        author_role: 'teacher',
        link_tab: 'activities',
        target_id: act.id,
        subject_name: subject?.name,
        meta: {
          due_date: act.due_date,
        },
      });
    });

    // C. Calificada (entregas con nota y retroalimentación)
    const studentSubs = submissions.filter(
      (s) =>
        s.student_id === currentStudent.id ||
        s.student_id === `user-${currentStudent.id}` ||
        s.student_id === currentStudent.id.replace('user-', '')
    );

    studentSubs.forEach((sub) => {
      const grade = grades.find((g) => g.submission_id === sub.id);
      if (grade) {
        const act = getActivity(sub.activity_id);
        const subject = getSubject(act?.subject_id);
        const id = `notif-grade-${grade.id}`;
        const isLow = grade.score < 3.2;

        result.push({
          id,
          type: 'activity_graded',
          title: isLow
            ? `⚠️ Calificación Asignada: ${act?.title || 'Actividad'}`
            : `✨ ¡Actividad Calificada! ${act?.title || 'Actividad'}`,
          message: `Nota oficial: ${grade.score.toFixed(1)} / ${grade.max_score || 5.0} (${
            grade.score >= 3.2 ? 'Aprobada' : 'Por debajo del mínimo 3.2'
          }). Docente ${grade.teacher_name}: "${grade.feedback}"`,
          created_at: grade.graded_at || now.toISOString(),
          target: 'students',
          is_read: readSet.has(id),
          priority: isLow ? 'urgent' : 'highlight',
          author_name: grade.teacher_name,
          author_role: 'teacher',
          link_tab: 'grades',
          target_id: sub.id,
          subject_name: subject?.name,
          meta: {
            score: grade.score,
            max_score: grade.max_score,
          },
        });
      }
    });

    // D. Respuestas del foro (interacciones y soluciones)
    forumQuestions.forEach((q) => {
      if (q.replies && q.replies.length > 0) {
        const latestReply = q.replies[q.replies.length - 1];
        const id = `notif-forum-reply-${latestReply.id}`;
        const subject = getSubject(q.subject_id);

        result.push({
          id,
          type: 'forum_reply',
          title: `💬 Respuesta en el Foro: ${q.title}`,
          message: `${latestReply.author_name} (${
            latestReply.author_role === 'teacher' ? 'Docente' : 'Compañero'
          }) aportó una respuesta: "${latestReply.text.slice(0, 85)}..."`,
          created_at: latestReply.created_at || now.toISOString(),
          target: 'students',
          is_read: readSet.has(id),
          priority: latestReply.author_role === 'teacher' ? 'highlight' : 'normal',
          author_name: latestReply.author_name,
          author_role: latestReply.author_role,
          link_tab: 'forum',
          target_id: q.id,
          subject_name: subject?.name,
          meta: {
            reply_count: q.replies.length,
          },
        });
      }
    });

    // E. Reuniones (clases sincrónicas o sesiones virtuales)
    meetings.forEach((m) => {
      const id = `notif-meeting-${m.id}`;
      const subject = getSubject(m.subject_id);
      const meetDate = new Date(m.date).toLocaleDateString('es-ES', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });

      result.push({
        id,
        type: 'meeting_scheduled',
        title: `📹 Reunión de Clase: ${m.title}`,
        message: `Sesión sincrónica en ${subject?.name || 'materia'} con ${m.teacher_name}. Fecha: ${meetDate}. Enlace disponible.`,
        created_at: m.date || now.toISOString(),
        target: 'students',
        is_read: readSet.has(id),
        priority: 'normal',
        author_name: m.teacher_name,
        author_role: 'teacher',
        link_tab: 'meetings',
        target_id: m.id,
        subject_name: subject?.name,
        meta: {
          meeting_link: m.link,
        },
      });
    });

    // F. Alertas inteligentes de Calendario y Fechas Clave (Exámenes, evaluaciones institucionales próximas)
    calendarEvents.forEach((ev) => {
      const evDate = new Date(`${ev.date}T00:00:00`);
      const diffDays = Math.ceil((evDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      
      // Si la fecha está en el rango de los próximos 7 días o es hoy
      if (diffDays >= 0 && diffDays <= 7) {
        const id = `notif-calevt-${ev.id}`;
        const subject = ev.subject_id ? getSubject(ev.subject_id) : undefined;
        const daysText = diffDays === 0 ? '¡Hoy!' : diffDays === 1 ? '¡Mañana!' : `en ${diffDays} días`;
        const iconPrefix = ev.type === 'exam' ? '📝 Examen' : ev.type === 'holiday' ? '🎉 Festivo' : '📅 Fecha Clave';

        result.push({
          id,
          type: 'calendar_alert',
          title: `⏰ ${iconPrefix} ${daysText}: ${ev.title}`,
          message: `${ev.description || 'Evento institucional agendado en el calendario escolar.'} ${
            subject ? `Materia: ${subject.name}.` : ''
          } Prepárate con anticipación.`,
          created_at: now.toISOString(),
          target: 'students',
          is_read: readSet.has(id),
          priority: diffDays <= 2 ? 'urgent' : 'highlight',
          author_name: ev.author_name || 'Dirección Académica',
          author_role: ev.author_role || 'admin',
          link_tab: 'dashboard',
          target_id: ev.id,
          subject_name: subject?.name,
          meta: {
            date: ev.date,
            event_type: ev.type,
          },
        });
      }
    });

    // G. Notificaciones institucionales emitidas por Administradores
    adminNotifications
      .filter((an) => an.target === 'all' || an.target === 'students')
      .forEach((an) => {
        result.push({
          ...an,
          is_read: readSet.has(an.id),
        });
      });
  }

  // -------------------------------------------------------------
  // 2. PROFESOR NOTIFICATIONS
  // -------------------------------------------------------------
  else if (role === 'teacher') {
    // A. Entregas (trabajos enviados por estudiantes pendientes de revisión o recién entregados)
    submissions.forEach((sub) => {
      const isGraded = grades.some((g) => g.submission_id === sub.id);
      const act = getActivity(sub.activity_id);
      const subject = getSubject(act?.subject_id);
      const id = `notif-sub-${sub.id}`;

      result.push({
        id,
        type: 'submission_received',
        title: isGraded
          ? `📋 Entrega Revisada: ${sub.student_name}`
          : `📥 Nueva Entrega Pendiente: ${sub.student_name}`,
        message: `${sub.student_name} ha enviado su archivo para "${act?.title || 'Actividad'}" (${subject?.name || 'Materia'}). ${
          isGraded ? 'Calificación registrada.' : 'Listo para asentar nota y feedback.'
        }`,
        created_at: sub.submitted_at || now.toISOString(),
        target: 'teachers',
        is_read: readSet.has(id),
        priority: isGraded ? 'normal' : 'highlight',
        author_name: sub.student_name,
        author_role: 'student',
        link_tab: 'grades',
        target_id: sub.id,
        subject_name: subject?.name,
        meta: {
          student_name: sub.student_name,
        },
      });
    });

    // B. Preguntas del foro (consultas formuladas por alumnos que requieren respuesta docente)
    forumQuestions.forEach((q) => {
      const id = `notif-forum-q-${q.id}`;
      const subject = getSubject(q.subject_id);
      const hasTeacherAnswered = q.replies?.some((r) => r.author_role === 'teacher');

      result.push({
        id,
        type: 'forum_question',
        title: `❓ Pregunta en el Foro: ${q.title}`,
        message: `El estudiante ${q.author_name} formuló una consulta en ${subject?.name || 'Área'}: "${q.text.slice(0, 90)}...". ${
          hasTeacherAnswered ? 'Respuesta docente publicada.' : 'Pendiente de orientación.'
        }`,
        created_at: q.created_at || now.toISOString(),
        target: 'teachers',
        is_read: readSet.has(id),
        priority: hasTeacherAnswered ? 'normal' : 'urgent',
        author_name: q.author_name,
        author_role: q.author_role,
        link_tab: 'forum',
        target_id: q.id,
        subject_name: subject?.name,
        meta: {
          reply_count: q.replies?.length || 0,
        },
      });
    });

    // C. Reuniones programadas
    meetings.forEach((m) => {
      const id = `notif-teacher-meet-${m.id}`;
      const subject = getSubject(m.subject_id);
      const meetDate = new Date(m.date).toLocaleDateString('es-ES', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });

      result.push({
        id,
        type: 'meeting_scheduled',
        title: `📅 Sesión Sincrónica Agendada: ${m.title}`,
        message: `Clase virtual de ${subject?.name || 'Materia'} programada para el ${meetDate}. Duración: ${m.duration_mins} min.`,
        created_at: m.date || now.toISOString(),
        target: 'teachers',
        is_read: readSet.has(id),
        priority: 'normal',
        author_name: m.teacher_name,
        author_role: 'teacher',
        link_tab: 'meetings',
        target_id: m.id,
        subject_name: subject?.name,
        meta: {
          meeting_link: m.link,
        },
      });
    });

    // D. Notificaciones institucionales emitidas por Administradores
    adminNotifications
      .filter((an) => an.target === 'all' || an.target === 'teachers')
      .forEach((an) => {
        result.push({
          ...an,
          is_read: readSet.has(an.id),
        });
      });
  }

  // -------------------------------------------------------------
  // 3. ADMINISTRADOR NOTIFICATIONS
  // -------------------------------------------------------------
  else if (role === 'admin') {
    // Admin receives the complete unified stream of institutional events + can manage broadcast notices
    // Broadcast notifications created by admins
    adminNotifications.forEach((an) => {
      result.push({
        ...an,
        is_read: readSet.has(an.id),
      });
    });

    // Recent submissions alert
    submissions.slice(0, 5).forEach((sub) => {
      const act = getActivity(sub.activity_id);
      const id = `notif-admin-sub-${sub.id}`;
      result.push({
        id,
        type: 'submission_received',
        title: `📥 Entrega Registrada: ${sub.student_name}`,
        message: `Estudiante ${sub.student_name} entregó "${act?.title || 'Actividad'}".`,
        created_at: sub.submitted_at || now.toISOString(),
        target: 'all',
        is_read: readSet.has(id),
        priority: 'normal',
        author_name: sub.student_name,
        author_role: 'student',
        link_tab: 'grades',
      });
    });

    // Recent forum activity alert
    forumQuestions.slice(0, 3).forEach((q) => {
      const id = `notif-admin-q-${q.id}`;
      result.push({
        id,
        type: 'forum_question',
        title: `💬 Foro Activo: ${q.title}`,
        message: `${q.author_name} abrió un hilo con ${q.replies?.length || 0} intervenciones.`,
        created_at: q.created_at || now.toISOString(),
        target: 'all',
        is_read: readSet.has(id),
        priority: 'normal',
        author_name: q.author_name,
        author_role: q.author_role,
        link_tab: 'forum',
      });
    });

    // Scheduled meetings alert
    meetings.slice(0, 3).forEach((m) => {
      const id = `notif-admin-meet-${m.id}`;
      result.push({
        id,
        type: 'meeting_scheduled',
        title: `📹 Encuentro Virtual: ${m.title}`,
        message: `Docente ${m.teacher_name} agendó clase para ${new Date(m.date).toLocaleDateString()}.`,
        created_at: m.date || now.toISOString(),
        target: 'all',
        is_read: readSet.has(id),
        priority: 'normal',
        author_name: m.teacher_name,
        author_role: 'teacher',
        link_tab: 'meetings',
      });
    });
  }

  // Sort: unread first, then by priority ('urgent' > 'highlight' > 'normal'), then by date descending
  return result.sort((a, b) => {
    if (a.is_read !== b.is_read) return a.is_read ? 1 : -1;
    const pWeight = { urgent: 3, highlight: 2, normal: 1 };
    const aP = pWeight[a.priority || 'normal'];
    const bP = pWeight[b.priority || 'normal'];
    if (aP !== bP) return bP - aP;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}
