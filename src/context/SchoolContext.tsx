import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_ACTIVITIES,
  INITIAL_FORUM_QUESTIONS,
  INITIAL_GRADES,
  INITIAL_MEETINGS,
  INITIAL_SUBJECTS,
  INITIAL_SUBMISSIONS,
  INITIAL_USERS,
  INITIAL_QUIZZES,
  STUDENTS_LIST,
} from '../data/initialData';
import { INITIAL_LIBRARY_RESOURCES } from '../data/initialLibrary';
import { INITIAL_NEWS } from '../data/initialNews';
import { INITIAL_CALENDAR_EVENTS } from '../data/initialCalendar';
import { INITIAL_ADMIN_NOTIFICATIONS } from '../data/initialNotifications';
import { INITIAL_ATTENDANCE } from '../data/initialAttendance';
import { generateUserNotifications } from '../utils/notificationGenerator';
import {
  Activity,
  AppNotification,
  AttendanceRecord,
  AttendanceStatus,
  CalendarEvent,
  ForumAttachment,
  ForumAllowedRepliers,
  ForumQuestion,
  ForumQuiz,
  QuizAttemptResult,
  ForumReply,
  Grade,
  InstitutionalNews,
  LibraryResource,
  Meeting,
  NewsAttachment,
  NewsComment,
  NotificationTarget,
  NotificationType,
  StudentProfile,
  Subject,
  Submission,
  TabView,
  ThemeMode,
  UserAccount,
  UserRole,
  AcademicYearRecord,
  AcademicStudentStatus,
} from '../types';
import {
  calculateGPA,
  determineNextGradeLevel,
  evaluateAnnualLifecycleRecord,
  getAcademicPerformanceStatus,
  MINIMUM_PASSING_GPA,
} from '../utils/academicLifecycle';

interface ToastInfo {
  id: string;
  message: string;
  type?: 'success' | 'info' | 'warning' | 'error';
}

interface SchoolContextType {
  // Auth state
  currentUser: UserAccount | null;
  isAuthenticated: boolean;
  users: UserAccount[];
  login: (identifier: string, password?: string) => { success: boolean; message?: string };
  logout: () => void;
  registerUser: (userData: Omit<UserAccount, 'id' | 'created_at'>) => { success: boolean; message?: string };
  updateUser: (id: string, userData: Partial<UserAccount>) => void;
  deleteUser: (id: string) => { success: boolean; message?: string };
  toggleUserStatus: (id: string) => void;

  role: UserRole;
  setRole: (role: UserRole) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  activeTab: TabView;
  setActiveTab: (tab: TabView) => void;
  currentStudent: StudentProfile;
  setCurrentStudentId: (id: string) => void;
  students: StudentProfile[];
  subjects: Subject[];
  activities: Activity[];
  submissions: Submission[];
  grades: Grade[];
  questions: ForumQuestion[];
  meetings: Meeting[];
  libraryResources: LibraryResource[];
  newsList: InstitutionalNews[];
  calendarEvents: CalendarEvent[];

  // Academic Lifecycle Tracking (Seguimiento de Vida Académica Automatizado)
  academicYear: number;
  passingThreshold: number;
  getStudentSubmissions: (studentId: string) => Submission[];
  getStudentGrades: (studentId: string) => Grade[];
  getStudentGPA: (studentId: string) => number | null;
  getStudentStatus: (studentId: string) => ReturnType<typeof getAcademicPerformanceStatus>;
  evaluateStudentAnnualPromotion: (studentId: string, evalYear?: number) => {
    isPromoted: boolean;
    finalGpa: number;
    newGradeLevel: string;
    record: AcademicYearRecord;
  } | null;
  advanceAnnualCycleAllStudents: () => void;

  // Institutional Calendar Actions
  createCalendarEvent: (eventData: Omit<CalendarEvent, 'id'>) => void;
  deleteCalendarEvent: (id: string) => void;

  // Institutional News Actions (Facebook-style wall)
  createNews: (newsData: Omit<InstitutionalNews, 'id' | 'created_at' | 'comments' | 'reactions' | 'user_reactions'>) => void;
  deleteNews: (id: string) => void;
  togglePinNews: (id: string) => void;
  reactToNews: (newsId: string, reactionType: string) => void;
  addNewsComment: (newsId: string, text: string) => void;
  deleteNewsComment: (newsId: string, commentId: string) => void;
  
  // Activities actions
  createActivity: (activity: Omit<Activity, 'id' | 'created_at'>) => void;
  updateActivity: (id: string, activity: Partial<Activity>) => void;
  deleteActivity: (id: string) => void;

  // School Library actions
  addLibraryResource: (resource: Omit<LibraryResource, 'id' | 'created_at' | 'downloads_count'>) => void;
  deleteLibraryResource: (id: string) => void;
  downloadLibraryResource: (resource: LibraryResource) => void;

  // Subjects & Áreas actions
  createSubject: (subject: Omit<Subject, 'id'>) => void;
  deleteSubject: (id: string) => void;
  
  // Submissions & Grades actions
  submitAssignment: (
    activityId: string,
    textContent: string,
    file?: { name: string; size: string; type: string }
  ) => void;
  toggleTaskChecklist: (activityId: string) => void;
  gradeSubmission: (
    submissionId: string,
    score: number,
    feedback: string,
    teacherName?: string
  ) => void;
  loadStudentGrade: (data: {
    studentId?: string;
    subjectId: string;
    activityTitle: string;
    score: number;
    feedback?: string;
    dueDate?: string;
  }) => void;
  batchLoadStudentGrades: (
    subjectId: string,
    gradesList: Array<{ title: string; score: number }>,
    studentId?: string
  ) => void;
  deleteStudentGrade: (gradeId: string) => void;
  
  // Forum actions
  addForumQuestion: (
    title: string,
    text: string,
    activityId?: string,
    subjectId?: string,
    extra?: {
      attachments?: ForumAttachment[];
      mentionedTeacherId?: string;
      mentionedTeacherName?: string;
      allowedRepliers?: ForumAllowedRepliers;
      quizId?: string;
    }
  ) => void;
  addForumReply: (questionId: string, text: string) => void;
  
  // Quizzes (Canvas)
  quizzes: ForumQuiz[];
  quizAttempts: QuizAttemptResult[];
  createQuiz: (quizData: Omit<ForumQuiz, 'id' | 'created_at' | 'attempts_count'>) => ForumQuiz;
  recordQuizAttempt: (attempt: Omit<QuizAttemptResult, 'id' | 'completed_at'>) => QuizAttemptResult;
  teachers: UserAccount[];
  
  // Meetings actions
  createMeeting: (meeting: Omit<Meeting, 'id'>) => void;
  deleteMeeting: (id: string) => void;
  
  // Helpers
  getActivityById: (id: string) => Activity | undefined;
  getSubjectById: (id: string) => Subject | undefined;
  getGradeBySubmissionId: (submissionId: string) => Grade | undefined;
  getSubmissionForStudentAndActivity: (studentId: string, activityId: string) => Submission | undefined;
  resetToDemoData: () => void;
  
  // Notifications
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  adminNotifications: AppNotification[];
  createAdminNotification: (notifData: Omit<AppNotification, 'id' | 'created_at' | 'is_read'>) => void;
  deleteAdminNotification: (id: string) => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;

  // Attendance actions
  attendanceRecords: AttendanceRecord[];
  recordAttendance: (studentId: string, subjectId: string, date: string, status: AttendanceStatus, notes?: string) => void;
  markAllAttendance: (subjectId: string, date: string, status: AttendanceStatus) => void;

  // Toast
  toasts: ToastInfo[];
  showToast: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  dismissToast: (id: string) => void;
}

const STORAGE_KEY = 'students-ecosystem-prod-state-v1';
const THEME_KEY = 'students-ecosystem-prod-theme-v1';
const AUTH_KEY = 'students-ecosystem-prod-auth-v1';

const SchoolContext = createContext<SchoolContextType | undefined>(undefined);

export const SchoolProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<UserAccount[]>(INITIAL_USERS);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null); // Always start on login screen
  const [role, setRoleState] = useState<UserRole>('student');
  const [theme, setThemeState] = useState<ThemeMode>('standard');
  const [activeTab, setActiveTab] = useState<TabView>('dashboard');
  const [currentStudentId, setCurrentStudentId] = useState<string>(STUDENTS_LIST[0].id);
  const [academicYear, setAcademicYear] = useState<number>(() => {
    try {
      const savedYear = localStorage.getItem('students-ecosystem-prod-year-v1');
      if (savedYear) return parseInt(savedYear, 10);
    } catch {}
    return 2026;
  });
  const [subjects, setSubjects] = useState<Subject[]>(() => {
    try {
      const saved = localStorage.getItem('students-ecosystem-prod-subjects-v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((s: Subject) => s.id));
          const missing = INITIAL_SUBJECTS.filter((s) => !existingIds.has(s.id));
          return [...parsed, ...missing];
        }
      }
    } catch {}
    return INITIAL_SUBJECTS;
  });
  
  const [activities, setActivities] = useState<Activity[]>(INITIAL_ACTIVITIES);
  const [submissions, setSubmissions] = useState<Submission[]>(INITIAL_SUBMISSIONS);
  const [grades, setGrades] = useState<Grade[]>(INITIAL_GRADES);
  const [questions, setQuestions] = useState<ForumQuestion[]>(INITIAL_FORUM_QUESTIONS);
  const [quizzes, setQuizzes] = useState<ForumQuiz[]>(() => {
    try {
      const saved = localStorage.getItem('students-ecosystem-prod-quizzes-v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_QUIZZES;
  });
  const [quizAttempts, setQuizAttempts] = useState<QuizAttemptResult[]>(() => {
    try {
      const saved = localStorage.getItem('students-ecosystem-prod-quiz-attempts-v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [
      {
        id: 'qa-lucas-1',
        quiz_id: 'quiz-mat-trig',
        student_id: 'student-7058563',
        student_name: 'Lucas Ramírez',
        score: 5.0,
        correct_count: 3,
        total_questions: 3,
        completed_at: '2026-10-25T15:20:00Z',
        user_answers: { q1: 0, q2: 2, q3: 1 },
      },
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem('students-ecosystem-prod-quizzes-v1', JSON.stringify(quizzes));
    } catch {}
  }, [quizzes]);

  useEffect(() => {
    try {
      localStorage.setItem('students-ecosystem-prod-quiz-attempts-v1', JSON.stringify(quizAttempts));
    } catch {}
  }, [quizAttempts]);

  const [meetings, setMeetings] = useState<Meeting[]>(INITIAL_MEETINGS);
  const [libraryResources, setLibraryResources] = useState<LibraryResource[]>(INITIAL_LIBRARY_RESOURCES);
  const [newsList, setNewsList] = useState<InstitutionalNews[]>(INITIAL_NEWS);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(INITIAL_CALENDAR_EVENTS);
  const [toasts, setToasts] = useState<ToastInfo[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(() => {
    try {
      const saved = localStorage.getItem('students-ecosystem-prod-attendance-v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return INITIAL_ATTENDANCE;
  });

  useEffect(() => {
    try {
      localStorage.setItem('students-ecosystem-prod-attendance-v1', JSON.stringify(attendanceRecords));
    } catch {}
  }, [attendanceRecords]);

  // Notifications State & Persistence
  const [adminNotifications, setAdminNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = localStorage.getItem('students-ecosystem-prod-admin-notifs-v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return INITIAL_ADMIN_NOTIFICATIONS;
  });

  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('students-ecosystem-prod-read-notifs-v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('students-ecosystem-prod-admin-notifs-v1', JSON.stringify(adminNotifications));
    } catch {}
  }, [adminNotifications]);

  useEffect(() => {
    try {
      localStorage.setItem('students-ecosystem-prod-read-notifs-v1', JSON.stringify(readNotificationIds));
    } catch {}
  }, [readNotificationIds]);

  // Load from local storage on mount and purge obsolete legacy demo cache
  useEffect(() => {
    try {
      // Purge obsolete demo cache keys from prior testing
      const legacyKeys = [
        'students-ecosystem-state-v3',
        'students-ecosystem-quizzes-v3',
        'students-ecosystem-quiz-attempts-v3',
        'students-ecosystem-attendance-v3',
        'students-ecosystem-admin-notifs-v3',
        'students-ecosystem-read-notifs-v3',
        'students-ecosystem-year-v3',
        'students-ecosystem-subjects-v3',
        'students-ecosystem-users-v3',
        'students-ecosystem-auth-v3',
        'students-ecosystem-theme-v3',
      ];
      legacyKeys.forEach((key) => {
        try {
          localStorage.removeItem(key);
        } catch {}
      });

      const savedTheme = localStorage.getItem(THEME_KEY) as ThemeMode | null;
      if (savedTheme === 'standard' || savedTheme === 'dark') {
        setThemeState(savedTheme);
        document.documentElement.dataset.theme = savedTheme;
      } else {
        document.documentElement.dataset.theme = 'standard';
      }

      const savedUsers = localStorage.getItem('students-ecosystem-prod-users-v1');
      if (savedUsers) {
        try {
          const parsedUsers = JSON.parse(savedUsers);
          if (Array.isArray(parsedUsers) && parsedUsers.length > 0) {
            // Keep ONLY authentic valid users and prune removed demo teachers/students
            const validInitIds = new Set(INITIAL_USERS.map((u) => u.id));
            const validInitEmails = new Set(INITIAL_USERS.map((u) => u.email.toLowerCase()));
            const validInitIdentifications = new Set(
              INITIAL_USERS.map((u) => u.identification_number).filter(Boolean)
            );

            const sanitizedUsers = INITIAL_USERS.map((initUser) => {
              const existing = parsedUsers.find(
                (u: UserAccount) =>
                  u.id === initUser.id ||
                  (initUser.email && u.email?.toLowerCase() === initUser.email.toLowerCase()) ||
                  (initUser.identification_number && u.identification_number === initUser.identification_number)
              );
              return existing
                ? {
                    ...existing,
                    ...initUser,
                    status: 'active' as const,
                  }
                : initUser;
            });

            // Keep any dynamically created user registered by admin that wasn't a removed demo profile
            const dynamicallyRegistered = parsedUsers.filter(
              (u: UserAccount) =>
                !validInitIds.has(u.id) &&
                !validInitEmails.has(u.email?.toLowerCase()) &&
                (!u.identification_number || !validInitIdentifications.has(u.identification_number)) &&
                !['clara.silva@students.edu', 'gabriel.martinez@students.edu', 'ana.rodriguez@students.edu', 'carlos.mendoza@students.edu', 'sofia.gomez@students.edu', 'mateo.v@students.edu'].includes(u.email?.toLowerCase()) &&
                !['1098726541', '1087654321', '1076543219', '1065432198'].includes(u.identification_number || '')
            );

            setUsers([...sanitizedUsers, ...dynamicallyRegistered]);
          }
        } catch (err) {
          console.warn('Failed to parse saved users:', err);
        }
      }

      // Always require login on initial load
      localStorage.removeItem(AUTH_KEY);

      const savedState = localStorage.getItem(STORAGE_KEY);
      if (savedState) {
        const parsed = JSON.parse(savedState);
        if (parsed.currentStudentId) setCurrentStudentId(parsed.currentStudentId);
        if (parsed.activities && Array.isArray(parsed.activities)) setActivities(parsed.activities);
        if (parsed.submissions && Array.isArray(parsed.submissions)) setSubmissions(parsed.submissions);
        if (parsed.grades && Array.isArray(parsed.grades)) setGrades(parsed.grades);
        if (parsed.questions && Array.isArray(parsed.questions)) setQuestions(parsed.questions);
        if (parsed.meetings && Array.isArray(parsed.meetings)) setMeetings(parsed.meetings);
        if (parsed.libraryResources && Array.isArray(parsed.libraryResources)) {
          setLibraryResources(parsed.libraryResources);
        }
        if (parsed.newsList && Array.isArray(parsed.newsList)) {
          setNewsList(parsed.newsList);
        }
        if (parsed.calendarEvents && Array.isArray(parsed.calendarEvents)) {
          setCalendarEvents(parsed.calendarEvents);
        }
      }
    } catch (e) {
      console.warn('Failed to load local storage state:', e);
    }
  }, []);

  // Sync users to local storage
  useEffect(() => {
    try {
      localStorage.setItem('students-ecosystem-prod-users-v1', JSON.stringify(users));
    } catch (e) {
      console.warn('Failed to save users:', e);
    }
  }, [users]);

  // Sync subjects to local storage
  useEffect(() => {
    try {
      localStorage.setItem('students-ecosystem-prod-subjects-v1', JSON.stringify(subjects));
    } catch (e) {
      console.warn('Failed to save subjects:', e);
    }
  }, [subjects]);

  // Sync general state to local storage
  useEffect(() => {
    try {
      const stateToSave = {
        role,
        currentStudentId,
        activities,
        submissions,
        grades,
        questions,
        meetings,
        libraryResources,
        newsList,
        calendarEvents,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch (e) {
      console.warn('Failed to save state to localStorage:', e);
    }
  }, [role, currentStudentId, activities, submissions, grades, questions, meetings, libraryResources, newsList, calendarEvents]);

  const setTheme = (newTheme: ThemeMode) => {
    setThemeState(newTheme);
    document.documentElement.dataset.theme = newTheme;
    try {
      localStorage.setItem(THEME_KEY, newTheme);
    } catch {}
    showToast(`Tema cambiado a ${newTheme === 'dark' ? 'Oscuro Ecosistema' : 'Estándar Claro'}.`, 'info');
  };

  const setRole = (newRole: UserRole) => {
    if (currentUser && newRole !== currentUser.role) {
      showToast(
        'Operación denegada: El perfil está definido de forma estricta por tu inicio de sesión. Para acceder con otro perfil debes cerrar sesión e ingresar con las credenciales correspondientes.',
        'error'
      );
      return;
    }
    setRoleState(newRole);
  };

  const showToast = (message: string, type: 'success' | 'info' | 'warning' | 'error' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      dismissToast(id);
    }, 3500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Auth operations: Supports login via institutional email OR student numeric identification
  const login = (identifier: string, password?: string) => {
    const raw = identifier.trim();
    const normalized = raw.toLowerCase();
    const user = users.find(
      (u) =>
        u.email.toLowerCase() === normalized ||
        (u.identification_number && u.identification_number === raw) ||
        u.id.toLowerCase() === normalized
    );

    if (!user) {
      return {
        success: false,
        message: 'No existe una cuenta registrada con este correo o número de identificación.',
      };
    }

    if (user.status === 'inactive') {
      return { success: false, message: 'Esta cuenta se encuentra inactiva. Contacta al Administrador.' };
    }

    if (password !== undefined && user.password && user.password !== password) {
      return { success: false, message: 'La contraseña ingresada es incorrecta.' };
    }

    setCurrentUser(user);
    setRoleState(user.role);
    if (user.role === 'student') {
      setCurrentStudentId(user.id);
    }
    setActiveTab('dashboard');
    showToast(`¡Bienvenido de nuevo, ${user.name}!`, 'success');
    return { success: true };
  };

  const logout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem(AUTH_KEY);
    } catch {}
    showToast('Has cerrado sesión correctamente.', 'info');
  };

  const registerUser = (userData: Omit<UserAccount, 'id' | 'created_at'>) => {
    // Only teachers and directivos can register users; students are blocked
    if (role === 'student' && currentUser?.role === 'student') {
      return {
        success: false,
        message: 'Los estudiantes no tienen permisos para registrar nuevos usuarios.',
      };
    }

    // Directivo authority requires admin credentials AND active admin role
    const isCallerDirectivo = currentUser?.role === 'admin' && role === 'admin';

    // STRICT: Only directivos can register directivos. Blocked for teachers.
    if (userData.role === 'admin' && !isCallerDirectivo) {
      return {
        success: false,
        message: 'Bloqueado para profesores: Únicamente el personal directivo puede registrar directivos.',
      };
    }

    // For students: check duplicate identification number
    if (userData.role === 'student' && userData.identification_number) {
      const cleanId = userData.identification_number.trim();
      const existingWithId = users.find((u) => u.identification_number === cleanId);
      if (existingWithId) {
        return {
          success: false,
          message: `Ya existe un estudiante registrado con el documento/ID N° ${cleanId}.`,
        };
      }
    }

    // Determine normalized email: for students without explicit email, assign identification-based alias
    const finalEmail =
      userData.email?.trim() ||
      (userData.role === 'student' && userData.identification_number
        ? `${userData.identification_number.trim()}@estudiante.edu`
        : '');

    const normalizedEmail = finalEmail.toLowerCase();
    if (normalizedEmail) {
      const existing = users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (existing) {
        return { success: false, message: 'Ya existe un usuario con este correo electrónico.' };
      }
    }

    const newUser: UserAccount = {
      ...userData,
      email: finalEmail || userData.email || '',
      id: `user-${Date.now()}`,
      created_at: new Date().toISOString(),
      status: 'active',
      avatar:
        userData.avatar?.trim() ||
        (userData.role === 'admin'
          ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
          : userData.role === 'teacher'
          ? 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
          : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'),
    };

    setUsers((prev) => [newUser, ...prev]);
    showToast(
      `Usuario ${newUser.name} registrado exitosamente como ${
        newUser.role === 'admin' ? 'Directivo' : newUser.role === 'teacher' ? 'Docente' : 'Estudiante'
      }.`,
      'success'
    );
    return { success: true };
  };

  const updateUser = (id: string, updatedFields: Partial<UserAccount>) => {
    const isCallerDirectivo = currentUser?.role === 'admin' && role === 'admin';
    const isCallerTeacher = (role === 'teacher' || currentUser?.role === 'teacher') && !isCallerDirectivo;

    if (!isCallerDirectivo && !isCallerTeacher) {
      showToast('Los estudiantes no tienen permisos para modificar usuarios.', 'error');
      return;
    }

    const target = users.find((u) => u.id === id);
    if (!target) return;

    // A teacher cannot modify an admin account nor promote anyone to admin
    if (isCallerTeacher) {
      if (target.role === 'admin') {
        showToast('No tienes permisos para modificar cuentas de directivos o administradores.', 'error');
        return;
      }
      if (updatedFields.role === 'admin') {
        showToast('Bloqueado para profesores: Únicamente los directivos pueden asignar el rol de Directivo.', 'error');
        return;
      }
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, ...updatedFields } : u))
    );
    if (currentUser?.id === id) {
      setCurrentUser((prev) => (prev ? { ...prev, ...updatedFields } : null));
    }
    showToast('Datos de usuario actualizados.', 'success');
  };

  const deleteUser = (id: string) => {
    // Directivo can delete ANY user regardless of role, except the primary admin
    const isCallerDirectivo = currentUser?.role === 'admin' || role === 'admin';
    const isCallerTeacher = (role === 'teacher' || currentUser?.role === 'teacher') && !isCallerDirectivo;

    if (!isCallerDirectivo && !isCallerTeacher) {
      showToast('Los estudiantes no tienen permisos para eliminar usuarios.', 'error');
      return { success: false, message: 'Sin permisos' };
    }

    const target = users.find((u) => u.id === id);
    if (!target) return { success: false, message: 'Usuario no encontrado' };

    // The primary admin is STRICTLY protected from deletion
    if (target.email.toLowerCase() === 'jtorrealba2608@gmail.com' || target.id === 'user-admin-1') {
      showToast('No se puede eliminar la cuenta del Administrador Principal.', 'error');
      return { success: false, message: 'No se puede eliminar el administrador principal.' };
    }

    // Teachers cannot delete directivos
    if (isCallerTeacher && target.role === 'admin') {
      showToast('Los docentes no pueden eliminar cuentas de directivos o administradores.', 'error');
      return { success: false, message: 'Solo directivos pueden eliminar administradores' };
    }

    // Directivos have full authority to delete any user (student, teacher, or other directivo)
    setUsers((prev) => prev.filter((u) => u.id !== id));
    showToast(`Usuario "${target.name}" eliminado del sistema exitosamente.`, 'success');
    return { success: true };
  };

  const toggleUserStatus = (id: string) => {
    const callerIsAdmin = role === 'admin' || currentUser?.role === 'admin';
    const callerIsTeacher = (role === 'teacher' || currentUser?.role === 'teacher') && !callerIsAdmin;

    if (!callerIsAdmin && !callerIsTeacher) {
      showToast('Los estudiantes no tienen permisos para alterar el estado de usuarios.', 'error');
      return;
    }

    const target = users.find((u) => u.id === id);
    if (!target) return;

    if (callerIsTeacher && target.role === 'admin') {
      showToast('Los docentes no pueden modificar el estado de directivos o administradores.', 'error');
      return;
    }

    if (target.email === 'jtorrealba2608@gmail.com') {
      showToast('No se puede desactivar al Administrador Principal.', 'error');
      return;
    }

    const newStatus = target.status === 'active' ? 'inactive' : 'active';
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, status: newStatus } : u))
    );
    showToast(
      `Usuario ${target.name} ${newStatus === 'active' ? 'activado' : 'desactivado'}.`,
      'info'
    );
  };

  // Combine static student list with dynamically registered students
  const registeredStudents: StudentProfile[] = users
    .filter((u) => u.role === 'student' && u.status === 'active')
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      identification_number: u.identification_number,
      avatar: u.avatar,
      grade_level: u.grade_level || '10° Grado - Grupo A',
      academic_year: u.academic_year || academicYear,
      academic_history: u.academic_history || [],
      last_evaluated_year: u.last_evaluated_year,
    }));

  const allStudents = registeredStudents.length > 0 ? registeredStudents : STUDENTS_LIST;

  const currentStudent =
    allStudents.find((s) => s.id === currentStudentId) ||
    allStudents.find(
      (s) =>
        (currentUser?.identification_number && s.identification_number === currentUser.identification_number) ||
        (currentUser?.email && s.email.toLowerCase() === currentUser?.email?.toLowerCase())
    ) ||
    allStudents[0] ||
    STUDENTS_LIST[0];

  // Helper to query all submissions for a student (supporting both user-student-X and student-X ID conventions, plus identification numbers)
  const getStudentSubmissions = (studentId: string): Submission[] => {
    const student = allStudents.find((s) => s.id === studentId) || users.find((u) => u.id === studentId);
    const targetEmail = student?.email?.toLowerCase();
    const targetIdNum = student?.identification_number;
    const cleanId = studentId.replace(/^user-/, '');

    return submissions.filter((s) => {
      if (s.student_id === studentId) return true;
      if (cleanId && (s.student_id === cleanId || s.student_id === `user-${cleanId}`)) return true;
      if (targetEmail && s.student_email?.toLowerCase() === targetEmail) return true;
      if (targetIdNum && s.student_identification === targetIdNum) return true;
      return false;
    });
  };

  // Helper to query all grades for a student
  const getStudentGrades = (studentId: string): Grade[] => {
    const studentSubs = getStudentSubmissions(studentId);
    const subIds = new Set(studentSubs.map((s) => s.id));
    return grades.filter((g) => subIds.has(g.submission_id));
  };

  // Real GPA calculation for any student on a 5.0 scale
  const getStudentGPA = (studentId: string): number | null => {
    const studentGradesList = getStudentGrades(studentId);
    return calculateGPA(studentGradesList);
  };

  // Student academic performance status for "mis notas"
  // Returns { status: 'excellent' | 'warning' | 'failing' | 'unrated', headline, message, badge... }
  const getStudentStatus = (studentId: string) => {
    const gpa = getStudentGPA(studentId);
    return getAcademicPerformanceStatus(gpa);
  };

  // Invisible Annual Promotion Engine:
  // Evaluates a student against minimum GPA (3.2).
  // If >= 3.2: automatically enrolls student in next grade level.
  // If < 3.2: keeps student in current grade level (repite el año).
  const evaluateStudentAnnualPromotion = (studentId: string, evalYear: number = academicYear) => {
    const targetUser = users.find(
      (u) =>
        u.id === studentId ||
        u.id === `user-${studentId}` ||
        u.id === studentId.replace(/^user-/, '') ||
        (currentUser && u.email.toLowerCase() === currentUser.email.toLowerCase())
    );
    if (!targetUser) return null;

    const studentGradesList = getStudentGrades(targetUser.id);
    const result = evaluateAnnualLifecycleRecord(targetUser, studentGradesList, evalYear);

    const existingHistory = targetUser.academic_history || [];
    const updatedHistory: AcademicYearRecord[] = [
      result.record,
      ...existingHistory.filter((h) => h.year !== evalYear),
    ];

    const updatedUser: UserAccount = {
      ...targetUser,
      grade_level: result.newGradeLevel,
      academic_year: evalYear + 1,
      last_evaluated_year: evalYear,
      academic_history: updatedHistory,
    };

    setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? updatedUser : u)));
    if (currentUser?.id === targetUser.id) {
      setCurrentUser(updatedUser);
    }

    if (result.isPromoted) {
      showToast(
        `¡Promoción confirmada! ${targetUser.name} superó el promedio mínimo de 3.2 (Nota: ${result.finalGpa.toFixed(1)}) y fue matriculado(a) automáticamente en ${result.newGradeLevel}.`,
        'success'
      );
    } else {
      showToast(
        `${targetUser.name} obtuvo promedio de ${result.finalGpa.toFixed(1)} (< 3.2). Permanece en ${result.newGradeLevel} para el siguiente año lectivo.`,
        'warning'
      );
    }

    return result;
  };

  // Invisible annual closing function:
  // Evaluates all enrolled active students at the end of the year.
  // If >= 3.2: promoted to next grade. If < 3.2: stays in same grade.
  const advanceAnnualCycleAllStudents = () => {
    const nextYear = academicYear + 1;
    let promotedCount = 0;
    let repeatedCount = 0;

    setUsers((prevUsers) => {
      return prevUsers.map((user) => {
        if (user.role !== 'student' || user.status !== 'active') return user;

        const studentGradesList = getStudentGrades(user.id);
        const result = evaluateAnnualLifecycleRecord(user, studentGradesList, academicYear);

        if (result.isPromoted) {
          promotedCount++;
        } else {
          repeatedCount++;
        }

        const existingHistory = user.academic_history || [];
        const updatedHistory: AcademicYearRecord[] = [
          result.record,
          ...existingHistory.filter((h) => h.year !== academicYear),
        ];

        return {
          ...user,
          grade_level: result.newGradeLevel,
          academic_year: nextYear,
          last_evaluated_year: academicYear,
          academic_history: updatedHistory,
        };
      });
    });

    setAcademicYear(nextYear);
    try {
      localStorage.setItem('students-ecosystem-year-v3', nextYear.toString());
    } catch {}

    showToast(
      `Cierre del ciclo lectivo ${academicYear} completado: ${promotedCount} promovidos al siguiente grado, ${repeatedCount} repiten grado. Nuevo ciclo lectivo activo: ${nextYear}.`,
      'info'
    );
  };

  const getActivityById = (id: string) => activities.find((a) => a.id === id);
  const getSubjectById = (id: string) => subjects.find((s) => s.id === id);
  const getGradeBySubmissionId = (subId: string) => grades.find((g) => g.submission_id === subId);
  const getSubmissionForStudentAndActivity = (studentId: string, actId: string) => {
    const student = allStudents.find((s) => s.id === studentId) || users.find((u) => u.id === studentId);
    const targetEmail = student?.email?.toLowerCase();
    const cleanId = studentId.replace(/^user-/, '');

    return submissions.find((s) => {
      if (s.activity_id !== actId) return false;
      if (s.student_id === studentId) return true;
      if (cleanId && (s.student_id === cleanId || s.student_id === `user-${cleanId}`)) return true;
      if (targetEmail && s.student_email?.toLowerCase() === targetEmail) return true;
      return false;
    });
  };

  const createActivity = (data: Omit<Activity, 'id' | 'created_at'>) => {
    if (role === 'student') {
      showToast('Acceso denegado: Los estudiantes no tienen permisos para crear actividades.', 'error');
      return;
    }
    const newActivity: Activity = {
      ...data,
      id: `act-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    setActivities((prev) => [newActivity, ...prev]);
    showToast('Actividad publicada exitosamente.', 'success');
  };

  const updateActivity = (id: string, updatedFields: Partial<Activity>) => {
    setActivities((prev) =>
      prev.map((act) => (act.id === id ? { ...act, ...updatedFields } : act))
    );
    showToast('Actividad actualizada.', 'success');
  };

  const deleteActivity = (id: string) => {
    setActivities((prev) => prev.filter((act) => act.id !== id));
    setSubmissions((prev) => prev.filter((s) => s.activity_id !== id));
    showToast('Actividad eliminada.', 'info');
  };

  const createSubject = (subjectData: Omit<Subject, 'id'>) => {
    if (role === 'student') {
      showToast('Acceso denegado: Los estudiantes no tienen permisos para registrar asignaturas.', 'error');
      return;
    }
    const newSubject: Subject = {
      ...subjectData,
      id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      created_at: new Date().toISOString(),
    };
    setSubjects((prev) => [newSubject, ...prev]);
    showToast(`Asignatura "${newSubject.name}" registrada con éxito en el ecosistema.`, 'success');
  };

  const deleteSubject = (id: string) => {
    if (role === 'student') {
      showToast('Acceso denegado: Los estudiantes no tienen permisos para eliminar asignaturas.', 'error');
      return;
    }
    const hasActivities = activities.some((a) => a.subject_id === id);
    if (hasActivities) {
      showToast('No se puede eliminar una asignatura que contiene actividades académicas.', 'warning');
      return;
    }
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    showToast('Asignatura eliminada del plan de estudios.', 'info');
  };

  const addLibraryResource = (resourceData: Omit<LibraryResource, 'id' | 'created_at' | 'downloads_count'>) => {
    const newResource: LibraryResource = {
      ...resourceData,
      id: `lib-${Date.now()}`,
      created_at: new Date().toISOString(),
      downloads_count: 0,
    };
    setLibraryResources((prev) => [newResource, ...prev]);
    showToast(`"${newResource.title}" se ha publicado en la Biblioteca Escolar.`, 'success');
  };

  const deleteLibraryResource = (id: string) => {
    setLibraryResources((prev) => prev.filter((r) => r.id !== id));
    showToast('Recurso eliminado de la Biblioteca Escolar.', 'info');
  };

  const downloadLibraryResource = (resource: LibraryResource) => {
    try {
      let url = resource.file_url;
      let createdBlobUrl = false;

      if (!url) {
        const fileContent =
          resource.content ||
          `# ${resource.title}\n\n${resource.description}\n\nAutor: ${resource.author_name}\nFecha de publicación: ${new Date(resource.created_at).toLocaleDateString()}\n\n---\nDocumento oficial de la Biblioteca Escolar Activa.`;
        const blob = new Blob([fileContent], {
          type: resource.file_type || 'text/markdown;charset=utf-8',
        });
        url = URL.createObjectURL(blob);
        createdBlobUrl = true;
      }

      const a = document.createElement('a');
      a.href = url;
      a.download = resource.file_name || `${resource.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      if (createdBlobUrl) {
        setTimeout(() => URL.revokeObjectURL(url!), 2000);
      }

      setLibraryResources((prev) =>
        prev.map((r) =>
          r.id === resource.id ? { ...r, downloads_count: (r.downloads_count || 0) + 1 } : r
        )
      );

      showToast(`Descargando archivo: "${resource.file_name}"`, 'success');
    } catch (err) {
      console.error('Error al descargar archivo de biblioteca:', err);
      showToast('No se pudo procesar la descarga del archivo.', 'error');
    }
  };

  const submitAssignment = (
    activityId: string,
    textContent: string,
    file?: { name: string; size: string; type: string }
  ) => {
    const existing = getSubmissionForStudentAndActivity(currentStudent.id, activityId);
    const activity = getActivityById(activityId);
    
    // Check if late
    const isLate = activity ? new Date() > new Date(activity.due_date) : false;
    const initialStatus = isLate ? 'late' : 'submitted';

    if (existing) {
      const updated: Submission = {
        ...existing,
        submitted_at: new Date().toISOString(),
        text_content: textContent,
        file_name: file?.name || existing.file_name,
        file_size: file?.size || existing.file_size,
        file_type: file?.type || existing.file_type,
        status: existing.status === 'graded' ? 'graded' : initialStatus,
      };
      setSubmissions((prev) => prev.map((s) => (s.id === existing.id ? updated : s)));
      showToast('Entrega actualizada con éxito.', 'success');
    } else {
      const newSubmission: Submission = {
        id: `subm-${Date.now()}`,
        activity_id: activityId,
        student_id: currentStudent.id,
        student_name: currentStudent.name,
        student_email: currentStudent.email,
        student_identification: currentStudent.identification_number,
        student_avatar: currentStudent.avatar,
        status: initialStatus,
        submitted_at: new Date().toISOString(),
        text_content: textContent,
        file_name: file?.name,
        file_size: file?.size,
        file_type: file?.type,
      };
      setSubmissions((prev) => [newSubmission, ...prev]);
      showToast('¡Tarea entregada correctamente!', 'success');
    }
  };

  // Checklist interactivo: Marcar/Desmarcar como completada una tarea con estímulo visual
  const toggleTaskChecklist = (activityId: string) => {
    const existing = submissions.find(
      (s) => s.activity_id === activityId && s.student_id === currentStudent.id
    );

    if (existing) {
      if (existing.status === 'graded') {
        showToast('Esta actividad ya cuenta con nota oficial asentada.', 'info');
        return;
      }
      // Si ya estaba enviada/marcada, la desmarcamos
      setSubmissions((prev) => prev.filter((s) => s.id !== existing.id));
      showToast('Actividad desmarcada. Queda como pendiente en tu lista.', 'info');
    } else {
      // Marcar como completada
      const act = getActivityById(activityId);
      const isLate = act ? new Date() > new Date(act.due_date) : false;
      const newSubmission: Submission = {
        id: `subm-${Date.now()}`,
        activity_id: activityId,
        student_id: currentStudent.id,
        student_name: currentStudent.name,
        student_email: currentStudent.email,
        student_identification: currentStudent.identification_number,
        student_avatar: currentStudent.avatar,
        status: isLate ? 'late' : 'submitted',
        submitted_at: new Date().toISOString(),
        text_content: 'Marcada como completada desde el checklist interactivo de actividades.',
      };
      setSubmissions((prev) => [newSubmission, ...prev]);
      showToast('¡Tarea completada! 🎉 Buen trabajo manteniéndote al día.', 'success');
    }
  };

  const gradeSubmission = (
    submissionId: string,
    score: number,
    feedback: string,
    teacherName: string = 'Profesor Responsable'
  ) => {
    const submission = submissions.find((s) => s.id === submissionId);
    if (!submission) return;

    const activity = getActivityById(submission.activity_id);
    const maxScore = activity?.max_score || 5.0;

    const existingGrade = getGradeBySubmissionId(submissionId);
    if (existingGrade) {
      const updatedGrade: Grade = {
        ...existingGrade,
        score,
        max_score: maxScore,
        feedback,
        graded_at: new Date().toISOString(),
        teacher_name: teacherName,
      };
      setGrades((prev) => prev.map((g) => (g.id === existingGrade.id ? updatedGrade : g)));
    } else {
      const newGrade: Grade = {
        id: `grd-${Date.now()}`,
        submission_id: submissionId,
        score,
        max_score: maxScore,
        feedback,
        graded_at: new Date().toISOString(),
        teacher_name: teacherName,
      };
      setGrades((prev) => [newGrade, ...prev]);
    }

    // Mark submission status as graded
    setSubmissions((prev) =>
      prev.map((s) => (s.id === submissionId ? { ...s, status: 'graded' } : s))
    );

    showToast(`Calificación (${score}/${maxScore}) y retroalimentación guardadas.`, 'success');
  };

  // Carga nativa de notas por asignatura (permite al estudiante o docente cargar notas directamente)
  const loadStudentGrade = (data: {
    studentId?: string;
    subjectId: string;
    activityTitle: string;
    score: number;
    feedback?: string;
    dueDate?: string;
  }) => {
    const studentToUse = data.studentId
      ? allStudents.find((s) => s.id === data.studentId) || currentStudent
      : currentStudent;
    const targetSubject = subjects.find((s) => s.id === data.subjectId);
    const now = new Date();
    const clampedScore = Math.min(Math.max(Number(data.score) || 1.0, 1.0), 5.0);
    const roundedScore = parseFloat(clampedScore.toFixed(1));

    // 1. Verificar o crear actividad para la asignatura
    const trimmedTitle = data.activityTitle.trim() || 'Evaluación de Asignatura';
    let activity = activities.find(
      (a) =>
        a.subject_id === data.subjectId &&
        a.title.trim().toLowerCase() === trimmedTitle.toLowerCase()
    );

    let activityId = activity?.id;
    if (!activity) {
      activityId = `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const newActivity: Activity = {
        id: activityId,
        subject_id: data.subjectId,
        teacher_id: targetSubject?.teacher_id || 'teacher-main',
        teacher_name: targetSubject?.teacher_name || 'Profesor Titular',
        title: trimmedTitle,
        description: `Evaluación registrada en ${targetSubject?.name || 'la asignatura'}.`,
        grade_level: studentToUse.grade_level || '10° Grado - Grupo A',
        due_date: data.dueDate || now.toISOString().split('T')[0],
        max_score: 5.0,
        created_at: now.toISOString(),
      };
      setActivities((prev) => [newActivity, ...prev]);
    }

    // 2. Verificar o crear entrega calificada para el estudiante
    let submission = submissions.find(
      (s) => s.activity_id === activityId && s.student_id === studentToUse.id
    );

    let submissionId = submission?.id;
    if (!submission) {
      submissionId = `subm-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const newSubmission: Submission = {
        id: submissionId,
        activity_id: activityId!,
        student_id: studentToUse.id,
        student_name: studentToUse.name,
        student_email: studentToUse.email,
        student_identification: studentToUse.identification_number,
        student_avatar: studentToUse.avatar,
        status: 'graded',
        submitted_at: now.toISOString(),
        text_content: `Calificación registrada para ${trimmedTitle}.`,
      };
      setSubmissions((prev) => [newSubmission, ...prev]);
    } else {
      setSubmissions((prev) =>
        prev.map((s) => (s.id === submissionId ? { ...s, status: 'graded' } : s))
      );
    }

    // 3. Crear o actualizar la nota
    const existingGrade = grades.find((g) => g.submission_id === submissionId);
    if (existingGrade) {
      const updatedGrade: Grade = {
        ...existingGrade,
        score: roundedScore,
        feedback: data.feedback || 'Nota registrada directamente en la asignatura',
        graded_at: now.toISOString(),
      };
      setGrades((prev) => prev.map((g) => (g.id === existingGrade.id ? updatedGrade : g)));
    } else {
      const newGrade: Grade = {
        id: `grd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        submission_id: submissionId!,
        score: roundedScore,
        max_score: 5.0,
        feedback: data.feedback || 'Nota asentada en la materia',
        graded_at: now.toISOString(),
        teacher_name: targetSubject?.teacher_name || 'Profesor de Asignatura',
      };
      setGrades((prev) => [newGrade, ...prev]);
    }

    showToast(
      `Nota "${trimmedTitle}" (${roundedScore.toFixed(1)}/5.0) cargada en ${targetSubject?.name || 'la asignatura'}.`,
      'success'
    );
  };

  const batchLoadStudentGrades = (
    subjectId: string,
    gradesList: Array<{ title: string; score: number }>,
    studentId?: string
  ) => {
    const studentToUse = studentId
      ? allStudents.find((s) => s.id === studentId) || currentStudent
      : currentStudent;
    const targetSubject = subjects.find((s) => s.id === subjectId);
    const now = new Date();

    const newActs: Activity[] = [];
    const newSubs: Submission[] = [];
    const newGrds: Grade[] = [];

    gradesList.forEach((item, index) => {
      const uniqueSuffix = `${Date.now()}-${index}-${Math.floor(Math.random() * 1000)}`;
      const actId = `act-${uniqueSuffix}`;
      const subId = `subm-${uniqueSuffix}`;
      const grdId = `grd-${uniqueSuffix}`;
      const clampedScore = Math.min(Math.max(Number(item.score) || 1.0, 1.0), 5.0);
      const roundedScore = parseFloat(clampedScore.toFixed(1));

      newActs.push({
        id: actId,
        subject_id: subjectId,
        teacher_id: targetSubject?.teacher_id || 'teacher-main',
        teacher_name: targetSubject?.teacher_name || 'Profesor Titular',
        title: item.title.trim() || `Evaluación ${index + 1}`,
        description: `Evaluación registrada en ${targetSubject?.name || 'la materia'}.`,
        grade_level: studentToUse.grade_level || '10° Grado - Grupo A',
        due_date: now.toISOString().split('T')[0],
        max_score: 5.0,
        created_at: now.toISOString(),
      });

      newSubs.push({
        id: subId,
        activity_id: actId,
        student_id: studentToUse.id,
        student_name: studentToUse.name,
        student_email: studentToUse.email,
        student_identification: studentToUse.identification_number,
        student_avatar: studentToUse.avatar,
        status: 'graded',
        submitted_at: now.toISOString(),
        text_content: `Calificación masiva de ${item.title}.`,
      });

      newGrds.push({
        id: grdId,
        submission_id: subId,
        score: roundedScore,
        max_score: 5.0,
        feedback: 'Nota cargada masivamente en la asignatura',
        graded_at: now.toISOString(),
        teacher_name: targetSubject?.teacher_name || 'Profesor de Asignatura',
      });
    });

    setActivities((prev) => [...newActs, ...prev]);
    setSubmissions((prev) => [...newSubs, ...prev]);
    setGrades((prev) => [...newGrds, ...prev]);

    showToast(
      `¡Se cargaron ${gradesList.length} notas exitosamente en ${targetSubject?.name || 'la materia'}!`,
      'success'
    );
  };

  const deleteStudentGrade = (gradeId: string) => {
    const targetGrade = grades.find((g) => g.id === gradeId);
    if (!targetGrade) return;

    setGrades((prev) => prev.filter((g) => g.id !== gradeId));
    setSubmissions((prev) => prev.filter((s) => s.id !== targetGrade.submission_id));
    showToast('Calificación eliminada correctamente de la asignatura.', 'info');
  };

  const teachers = useMemo(() => {
    return users.filter((u) => u.role === 'teacher');
  }, [users]);

  const addForumQuestion = (
    title: string,
    text: string,
    activityId?: string,
    subjectId?: string,
    extra?: {
      attachments?: ForumAttachment[];
      mentionedTeacherId?: string;
      mentionedTeacherName?: string;
      allowedRepliers?: ForumAllowedRepliers;
      quizId?: string;
    }
  ) => {
    const authorName = currentUser ? currentUser.name : role === 'teacher' ? 'Prof. Edaiker Tomás' : currentStudent.name;
    const authorAvatar = currentUser ? currentUser.avatar : role === 'teacher' ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80' : currentStudent.avatar;

    const newQ: ForumQuestion = {
      id: `q-${Date.now()}`,
      activity_id: activityId,
      subject_id: subjectId,
      author_id: currentUser ? currentUser.id : role === 'teacher' ? 'teacher-main' : currentStudent.id,
      author_name: authorName,
      author_role: role,
      author_avatar: authorAvatar,
      title,
      text,
      created_at: new Date().toISOString(),
      replies: [],
      attachments: extra?.attachments || [],
      mentioned_teacher_id: extra?.mentionedTeacherId,
      mentioned_teacher_name: extra?.mentionedTeacherName,
      allowed_repliers: extra?.allowedRepliers || 'both',
      quiz_id: extra?.quizId,
    };
    setQuestions((prev) => [newQ, ...prev]);
    showToast('Tu consulta ha sido publicada en el foro.', 'success');
  };

  const createQuiz = (quizData: Omit<ForumQuiz, 'id' | 'created_at' | 'attempts_count'>): ForumQuiz => {
    // REGLA: Los quizes no se pueden repetir (verificar título idéntico en la misma asignatura)
    const normalizedTitle = quizData.title.trim().toLowerCase();
    const existing = quizzes.find(
      (q) =>
        q.title.trim().toLowerCase() === normalizedTitle &&
        (q.subject_id === quizData.subject_id || !quizData.subject_id)
    );
    if (existing) {
      showToast(`Los quizes no se pueden repetir: Ya existe un quiz publicado con el título "${quizData.title}".`, 'error');
      throw new Error(`Los quizes no se pueden repetir: Ya existe un quiz con el título "${quizData.title}".`);
    }

    const newQuiz: ForumQuiz = {
      ...quizData,
      id: `quiz-${Date.now()}`,
      created_at: new Date().toISOString(),
      attempts_count: 0,
    };
    setQuizzes((prev) => [newQuiz, ...prev]);
    showToast(`¡Quiz interactivo "${newQuiz.title}" publicado con éxito!`, 'success');
    return newQuiz;
  };

  const recordQuizAttempt = (attempt: Omit<QuizAttemptResult, 'id' | 'completed_at'>): QuizAttemptResult => {
    // REGLA: Los quizes no se pueden repetir por el estudiante una vez calificados
    const existingAttempt = quizAttempts.find(
      (att) => att.quiz_id === attempt.quiz_id && att.student_id === attempt.student_id
    );
    if (existingAttempt) {
      showToast(`Los quizes no se pueden repetir: Ya completaste esta evaluación con calificación de ${existingAttempt.score.toFixed(1)}/5.0.`, 'info');
      return existingAttempt;
    }

    const result: QuizAttemptResult = {
      ...attempt,
      id: `att-res-${Date.now()}`,
      completed_at: new Date().toISOString(),
    };
    setQuizAttempts((prev) => [result, ...prev]);
    setQuizzes((prev) =>
      prev.map((q) => (q.id === attempt.quiz_id ? { ...q, attempts_count: (q.attempts_count || 0) + 1 } : q))
    );

    // Coordinar la calificación del quiz directamente con el boletín de notas del estudiante
    const targetQuiz = quizzes.find((q) => q.id === attempt.quiz_id);
    const targetSubjectId = targetQuiz?.subject_id || subjects[0]?.id;
    if (targetSubjectId) {
      loadStudentGrade({
        studentId: attempt.student_id,
        subjectId: targetSubjectId,
        activityTitle: `Quiz: ${targetQuiz?.title || 'Evaluación Formativa'}`,
        score: attempt.score,
        feedback: `Evaluación completada en Quiz Canvas: ${attempt.correct_count} de ${attempt.total_questions} preguntas correctas. Intento único asentado en el boletín de notas.`,
      });
    }

    showToast(`¡Quiz completado y asentado en tu boletín de notas! Calificación: ${result.score.toFixed(1)}/5.0 (${result.correct_count}/${result.total_questions})`, 'success');
    return result;
  };

  const addForumReply = (questionId: string, text: string) => {
    const authorName = currentUser ? currentUser.name : role === 'teacher' ? 'Prof. Edaiker Tomás' : currentStudent.name;
    const authorAvatar = currentUser ? currentUser.avatar : role === 'teacher' ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80' : currentStudent.avatar;

    const reply: ForumReply = {
      id: `rep-${Date.now()}`,
      author_id: currentUser ? currentUser.id : role === 'teacher' ? 'teacher-main' : currentStudent.id,
      author_name: authorName,
      author_role: role,
      author_avatar: authorAvatar,
      text,
      created_at: new Date().toISOString(),
    };

    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, replies: [...q.replies, reply] } : q))
    );
    showToast('Respuesta agregada.', 'success');
  };

  const createMeeting = (data: Omit<Meeting, 'id'>) => {
    const newMeeting: Meeting = {
      ...data,
      id: `meet-${Date.now()}`,
    };
    setMeetings((prev) => [...prev, newMeeting]);
    showToast('Reunión programada.', 'success');
  };

  const deleteMeeting = (id: string) => {
    setMeetings((prev) => prev.filter((m) => m.id !== id));
    showToast('Reunión eliminada.', 'info');
  };

  // Attendance Management
  const recordAttendance = (
    studentId: string,
    subjectId: string,
    date: string,
    status: AttendanceStatus,
    notes?: string
  ) => {
    setAttendanceRecords((prev) => {
      const existingIdx = prev.findIndex(
        (r) => r.student_id === studentId && r.subject_id === subjectId && r.date === date
      );
      if (existingIdx !== -1) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          status,
          notes: notes !== undefined ? notes : updated[existingIdx].notes,
        };
        return updated;
      } else {
        const newRecord: AttendanceRecord = {
          id: `att-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          student_id: studentId,
          subject_id: subjectId,
          date,
          status,
          notes,
        };
        return [newRecord, ...prev];
      }
    });
  };

  const markAllAttendance = (subjectId: string, date: string, status: AttendanceStatus) => {
    setAttendanceRecords((prev) => {
      const studentIds = STUDENTS_LIST.map((s) => s.id);
      const remaining = prev.filter(
        (r) => !(r.subject_id === subjectId && r.date === date)
      );
      const newRecords: AttendanceRecord[] = studentIds.map((sId) => ({
        id: `att-${Date.now()}-${sId}`,
        student_id: sId,
        subject_id: subjectId,
        date,
        status,
      }));
      return [...newRecords, ...remaining];
    });
    showToast(`Asistencia de la sesión registrada como: ${status === 'present' ? 'Todos presentes' : status}`, 'success');
  };

  // Institutional News Handlers (Facebook-style feed)
  const createNews = (newsData: Omit<InstitutionalNews, 'id' | 'created_at' | 'comments' | 'reactions' | 'user_reactions'>) => {
    const newPost: InstitutionalNews = {
      ...newsData,
      id: `news-${Date.now()}`,
      created_at: new Date().toISOString(),
      reactions: { like: 0, love: 0, celebrate: 0, clap: 0 },
      user_reactions: {},
      comments: [],
    };
    setNewsList((prev) => [newPost, ...prev]);
    showToast('Novedad institucional publicada con éxito en el muro.', 'success');
  };

  const deleteNews = (id: string) => {
    setNewsList((prev) => prev.filter((n) => n.id !== id));
    showToast('Publicación eliminada del muro.', 'info');
  };

  const togglePinNews = (id: string) => {
    setNewsList((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_pinned: !n.is_pinned } : n))
    );
    showToast('Prioridad de publicación actualizada.', 'info');
  };

  const reactToNews = (newsId: string, reactionType: string) => {
    const userId = currentUser?.id || currentStudent.id;
    setNewsList((prev) =>
      prev.map((n) => {
        if (n.id !== newsId) return n;
        const userReactions = { ...(n.user_reactions || {}) };
        const reactions = { ...(n.reactions || { like: 0, love: 0, celebrate: 0, clap: 0 }) };
        const previousReaction = userReactions[userId];

        if (previousReaction === reactionType) {
          // Desactivar reacción si hace clic en la misma
          delete userReactions[userId];
          reactions[reactionType] = Math.max(0, (reactions[reactionType] || 1) - 1);
        } else {
          // Si tenía otra reacción, descontar la anterior
          if (previousReaction && reactions[previousReaction]) {
            reactions[previousReaction] = Math.max(0, reactions[previousReaction] - 1);
          }
          userReactions[userId] = reactionType;
          reactions[reactionType] = (reactions[reactionType] || 0) + 1;
        }

        return {
          ...n,
          reactions,
          user_reactions: userReactions,
        };
      })
    );
  };

  const addNewsComment = (newsId: string, text: string) => {
    if (!text.trim()) return;
    const newComment: NewsComment = {
      id: `comm-${Date.now()}`,
      author_id: currentUser?.id || currentStudent.id,
      author_name: currentUser?.name || currentStudent.name,
      author_role: role,
      author_avatar: currentUser?.avatar || currentStudent.avatar,
      text: text.trim(),
      created_at: new Date().toISOString(),
    };
    setNewsList((prev) =>
      prev.map((n) =>
        n.id === newsId ? { ...n, comments: [...n.comments, newComment] } : n
      )
    );
    showToast('Comentario publicado.', 'success');
  };

  const deleteNewsComment = (newsId: string, commentId: string) => {
    setNewsList((prev) =>
      prev.map((n) =>
        n.id === newsId
          ? { ...n, comments: n.comments.filter((c) => c.id !== commentId) }
          : n
      )
    );
    showToast('Comentario eliminado.', 'info');
  };

  const createCalendarEvent = (eventData: Omit<CalendarEvent, 'id'>) => {
    const newEvent: CalendarEvent = {
      ...eventData,
      id: `cal-evt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    };
    setCalendarEvents((prev) => [newEvent, ...prev]);
    showToast(`Fecha institucional asignada: "${eventData.title}"`, 'success');
  };

  const deleteCalendarEvent = (id: string) => {
    setCalendarEvents((prev) => prev.filter((ev) => ev.id !== id));
    showToast('Fecha eliminada del calendario institucional.', 'info');
  };

  // -------------------------------------------------------------
  // NOTIFICATIONS SYSTEM (DYNAMIC FOR STUDENT / TEACHER / ADMIN)
  // -------------------------------------------------------------
  const notifications = useMemo(() => {
    return generateUserNotifications({
      role,
      currentStudent,
      currentUser,
      activities,
      submissions,
      grades,
      subjects,
      forumQuestions: questions,
      meetings,
      calendarEvents,
      adminNotifications,
      readNotificationIds,
    });
  }, [
    role,
    currentStudent,
    currentUser,
    activities,
    submissions,
    grades,
    subjects,
    questions,
    meetings,
    calendarEvents,
    adminNotifications,
    readNotificationIds,
  ]);

  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter((n) => !n.is_read).length;
  }, [notifications]);

  const markNotificationAsRead = (id: string) => {
    setReadNotificationIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const markAllNotificationsAsRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadNotificationIds((prev) => Array.from(new Set([...prev, ...allIds])));
    showToast('Todas las notificaciones han sido marcadas como leídas.', 'info');
  };

  const createAdminNotification = (notifData: Omit<AppNotification, 'id' | 'created_at' | 'is_read'>) => {
    const newNotif: AppNotification = {
      ...notifData,
      id: `notif-admin-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      created_at: new Date().toISOString(),
      is_read: false,
    };
    setAdminNotifications((prev) => [newNotif, ...prev]);
    showToast(`Notificación institucional "${newNotif.title}" emitida con éxito.`, 'success');
  };

  const deleteAdminNotification = (id: string) => {
    setAdminNotifications((prev) => prev.filter((n) => n.id !== id));
    showToast('Notificación eliminada.', 'info');
  };

  const resetToDemoData = () => {
    setUsers(INITIAL_USERS);
    setSubjects(INITIAL_SUBJECTS);
    setActivities(INITIAL_ACTIVITIES);
    setSubmissions(INITIAL_SUBMISSIONS);
    setGrades(INITIAL_GRADES);
    setQuestions(INITIAL_FORUM_QUESTIONS);
    setMeetings(INITIAL_MEETINGS);
    setLibraryResources(INITIAL_LIBRARY_RESOURCES);
    setNewsList(INITIAL_NEWS);
    setCalendarEvents(INITIAL_CALENDAR_EVENTS);
    setAdminNotifications(INITIAL_ADMIN_NOTIFICATIONS);
    setReadNotificationIds([]);
    try {
      localStorage.removeItem('students-ecosystem-prod-admin-notifs-v1');
      localStorage.removeItem('students-ecosystem-prod-read-notifs-v1');
    } catch {}
    setCurrentStudentId(STUDENTS_LIST[0].id);
    setAcademicYear(2026);
    try {
      localStorage.removeItem('students-ecosystem-prod-year-v1');
    } catch {}
    setCurrentUser(null);
    setRoleState('student');
    showToast('Plataforma reiniciada a su estado base limpio.', 'info');
  };

  return (
    <SchoolContext.Provider
      value={{
        currentUser,
        isAuthenticated: !!currentUser,
        users,
        login,
        logout,
        registerUser,
        updateUser,
        deleteUser,
        toggleUserStatus,
        role,
        setRole,
        theme,
        setTheme,
        activeTab,
        setActiveTab,
        currentStudent,
        setCurrentStudentId,
        students: allStudents,
        subjects,
        activities,
        submissions,
        grades,
        questions,
        meetings,
        libraryResources,
        newsList,
        calendarEvents,
        createCalendarEvent,
        deleteCalendarEvent,
        createNews,
        deleteNews,
        togglePinNews,
        reactToNews,
        addNewsComment,
        deleteNewsComment,
        createActivity,
        updateActivity,
        deleteActivity,
        createSubject,
        deleteSubject,
        addLibraryResource,
        deleteLibraryResource,
        downloadLibraryResource,
        submitAssignment,
        toggleTaskChecklist,
        gradeSubmission,
        loadStudentGrade,
        batchLoadStudentGrades,
        deleteStudentGrade,
        addForumQuestion,
        addForumReply,
        quizzes,
        quizAttempts,
        createQuiz,
        recordQuizAttempt,
        teachers,
        createMeeting,
        deleteMeeting,
        getActivityById,
        getSubjectById,
        getGradeBySubmissionId,
        getSubmissionForStudentAndActivity,
        academicYear,
        passingThreshold: MINIMUM_PASSING_GPA,
        getStudentSubmissions,
        getStudentGrades,
        getStudentGPA,
        getStudentStatus,
        evaluateStudentAnnualPromotion,
        advanceAnnualCycleAllStudents,
        notifications,
        unreadNotificationsCount,
        adminNotifications,
        createAdminNotification,
        deleteAdminNotification,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        attendanceRecords,
        recordAttendance,
        markAllAttendance,
        resetToDemoData,
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </SchoolContext.Provider>
  );
};

export const useSchool = () => {
  const context = useContext(SchoolContext);
  if (!context) {
    throw new Error('useSchool must be used within a SchoolProvider');
  }
  return context;
};

