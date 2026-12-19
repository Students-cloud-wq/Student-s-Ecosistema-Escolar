export type UserRole = 'admin' | 'teacher' | 'student';

export type ThemeMode = 'dark' | 'standard';

export interface AcademicYearRecord {
  year: number; // e.g. 2025, 2026
  grade_level: string; // Grade level during that year e.g. "10° Grado - Grupo A"
  final_gpa: number; // Final calculated GPA e.g. 4.2
  status: 'promoted' | 'repeated'; // Promoted if final_gpa >= 3.2, repeated if final_gpa < 3.2
  decision_date: string;
  next_grade_level: string; // Next enrolled grade level
  remarks?: string;
}

export type AcademicStudentStatus = 'excellent' | 'warning' | 'failing' | 'unrated';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  identification_number?: string; // Serie de números que representa su identificación (usado en estudiantes)
  password?: string;
  role: UserRole;
  avatar: string;
  grade_level?: string;
  specialty?: string;
  created_at: string;
  status: 'active' | 'inactive';
  academic_year?: number;
  academic_history?: AcademicYearRecord[];
  last_evaluated_year?: number;
}

export type SubmissionStatus = 'pending' | 'submitted' | 'late' | 'graded';

export interface Subject {
  id: string;
  name: string;
  code: string;
  color: string;
  iconName: string;
  teacherName: string;
  teacherId?: string;
  grade_level?: string;
  description?: string;
  created_at?: string;
}

export interface RubricCriterion {
  id: string;
  title: string;
  description?: string;
  maxPoints: number;
}

export interface ActivityAttachment {
  name: string;
  size: string;
  type: string;
  url?: string;
}

export interface Activity {
  id: string;
  subject_id: string;
  teacher_id: string;
  teacher_name: string;
  title: string;
  description: string;
  instructions?: string;
  grade_level?: string;
  due_date: string; // ISO format: YYYY-MM-DDTHH:mm or YYYY-MM-DD
  max_score: number; // typically 5.0 or 100
  created_at: string;
  rubric?: RubricCriterion[];
  attachments?: ActivityAttachment[];
}

export interface Submission {
  id: string;
  activity_id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  student_identification?: string;
  student_avatar?: string;
  status: SubmissionStatus;
  submitted_at: string;
  text_content: string;
  file_name?: string;
  file_size?: string;
  file_type?: string;
  file_url?: string;
}

export interface Grade {
  id: string;
  submission_id: string;
  score: number;
  max_score: number;
  feedback: string;
  graded_at: string;
  teacher_name: string;
}

export interface ForumAttachment {
  id: string;
  name: string;
  size: string;
  type: string;
  url?: string;
}

export type ForumAllowedRepliers = 'both' | 'teachers_only' | 'students_only';

export interface QuizQuestionItem {
  id: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
  hint?: string;
}

export interface ForumQuiz {
  id: string;
  title: string;
  description: string;
  subject_id?: string;
  subject_name?: string;
  author_id: string;
  author_name: string;
  created_at: string;
  difficulty: 'Fácil' | 'Medio' | 'Avanzado';
  estimated_minutes: number;
  questions: QuizQuestionItem[];
  attempts_count?: number;
}

export interface QuizAttemptResult {
  id: string;
  quiz_id: string;
  student_id: string;
  student_name: string;
  score: number; // 1.0 - 5.0
  correct_count: number;
  total_questions: number;
  completed_at: string;
  user_answers: Record<string, number>;
}

export interface ForumReply {
  id: string;
  author_id: string;
  author_name: string;
  author_role: UserRole;
  author_avatar?: string;
  text: string;
  created_at: string;
  attachments?: ForumAttachment[];
}

export interface ForumQuestion {
  id: string;
  activity_id?: string;
  subject_id?: string;
  author_id: string;
  author_name: string;
  author_role: UserRole;
  author_avatar?: string;
  title: string;
  text: string;
  created_at: string;
  is_pinned?: boolean;
  replies: ForumReply[];
  attachments?: ForumAttachment[];
  mentioned_teacher_id?: string;
  mentioned_teacher_name?: string;
  allowed_repliers?: ForumAllowedRepliers;
  quiz_id?: string;
}

export interface Meeting {
  id: string;
  subject_id: string;
  title: string;
  date: string; // ISO string
  duration_mins: number;
  link: string;
  teacher_name: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  identification_number?: string;
  avatar: string;
  grade_level: string;
  academic_year?: number;
  academic_history?: AcademicYearRecord[];
  last_evaluated_year?: number;
}

export type TabView = 'dashboard' | 'news' | 'activities' | 'library' | 'grades' | 'forum' | 'meetings' | 'users' | 'help' | 'attendance';

export type NewsCategory = 'all' | 'institutional' | 'classes' | 'events' | 'circular' | 'sports';

export interface NewsAttachment {
  name: string;
  size: string;
  type: string;
  url?: string;
}

export interface NewsComment {
  id: string;
  author_id: string;
  author_name: string;
  author_role: UserRole;
  author_avatar?: string;
  text: string;
  created_at: string;
}

export interface InstitutionalNews {
  id: string;
  title?: string;
  content: string;
  category: 'institutional' | 'classes' | 'events' | 'circular' | 'sports';
  author_id: string;
  author_name: string;
  author_role: UserRole;
  author_avatar?: string;
  author_title?: string;
  created_at: string;
  images?: string[];
  attachments?: NewsAttachment[];
  is_pinned?: boolean;
  reactions?: Record<string, number>;
  user_reactions?: Record<string, string>; // userId -> emoji type e.g. 'like' | 'love' | 'clap' | 'celebrate'
  comments: NewsComment[];
}

export type CalendarEventType = 'assignment' | 'holiday' | 'institutional' | 'exam' | 'meeting';

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  type: CalendarEventType;
  subject_id?: string;
  activity_id?: string;
  author_id?: string;
  author_name?: string;
  author_role?: UserRole;
  is_official?: boolean;
}

export type LibraryCategory = 'reading' | 'feedback' | 'long_term_project' | 'study_guide';

export interface LibraryResource {
  id: string;
  title: string;
  description: string;
  category: LibraryCategory;
  subject_id: string;
  grade_level?: string;
  author_id: string;
  author_name: string;
  author_role: UserRole;
  created_at: string;
  file_name: string;
  file_size: string;
  file_type: string; // e.g. 'application/pdf', 'text/markdown', 'image/png', 'text/plain'
  file_url?: string;
  content?: string; // in-app readable text / chapters
  tags?: string[];
  downloads_count?: number;
  featured?: boolean;
}

export type NotificationType =
  | 'new_activity'        // Estudiante: Actividad nueva
  | 'activity_graded'     // Estudiante: Calificada
  | 'activity_urgent'     // Estudiante: Actividad urgente (falta 1 día o es el mismo día)
  | 'forum_reply'         // Estudiante: Respuestas del foro
  | 'meeting_scheduled'   // Estudiante & Profesor: Reuniones
  | 'calendar_alert'      // Estudiante & Docente: Alerta inteligente de fecha clave / examen próximo
  | 'submission_received' // Profesor: Entregas
  | 'forum_question'      // Profesor: Preguntas del foro
  | 'admin_broadcast';    // Administradores: Comunicado oficial

export type NotificationTarget = 'all' | 'students' | 'teachers';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  created_at: string;
  target: NotificationTarget;
  is_read: boolean;
  priority?: 'normal' | 'urgent' | 'highlight';
  author_name?: string;
  author_role?: UserRole;
  link_tab?: TabView;
  target_id?: string;
  subject_name?: string;
  meta?: {
    score?: number;
    max_score?: number;
    due_date?: string;
    student_name?: string;
    reply_count?: number;
    meeting_link?: string;
    date?: string;
    event_type?: CalendarEventType;
  };
}

export type AttendanceStatus = 'present' | 'late' | 'excused' | 'absent';

export interface AttendanceRecord {
  id: string;
  student_id: string;
  subject_id: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  notes?: string;
}
