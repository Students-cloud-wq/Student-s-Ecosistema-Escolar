import React, { useState, useRef } from 'react';
import {
  MessageSquareQuote,
  Plus,
  Search,
  MessageCircle,
  Send,
  GraduationCap,
  X,
  Paperclip,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  File,
  Sparkles,
  Users,
  UserCheck,
  Lock,
  Play,
  Award,
  HelpCircle,
  Lightbulb,
  CheckCircle2,
  Trash2,
  AtSign,
  Eye,
  Download,
  ExternalLink,
  FileCode,
  FileArchive,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ForumAttachment, ForumAllowedRepliers, ForumQuiz } from '../../types';
import { ModalPortal } from '../common/ModalPortal';
import { GeminiQuizCanvasModal } from './GeminiQuizCanvasModal';
import { InteractiveQuizPlayerModal } from './InteractiveQuizPlayerModal';
import { AttachmentPreviewModal } from './AttachmentPreviewModal';

const getAttachmentIcon = (name: string, type: string) => {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf' || type.includes('pdf')) {
    return <FileText className="w-4 h-4 text-rose-500 shrink-0" />;
  }
  if (['xls', 'xlsx', 'csv'].includes(ext) || type.includes('excel') || type.includes('spreadsheet')) {
    return <FileSpreadsheet className="w-4 h-4 text-emerald-500 shrink-0" />;
  }
  if (['png', 'jpg', 'jpeg', 'svg', 'webp', 'gif'].includes(ext) || type.includes('image')) {
    return <ImageIcon className="w-4 h-4 text-sky-500 shrink-0" />;
  }
  if (['ts', 'js', 'py', 'java', 'html', 'css', 'json', 'sql'].includes(ext) || type.includes('text')) {
    return <FileCode className="w-4 h-4 text-purple-500 shrink-0" />;
  }
  if (['zip', 'rar', 'tar', 'gz'].includes(ext) || type.includes('archive') || type.includes('zip')) {
    return <FileArchive className="w-4 h-4 text-amber-500 shrink-0" />;
  }
  return <File className="w-4 h-4 text-slate-500 shrink-0" />;
};

const formatBytes = (bytes: number) => {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const ForumView: React.FC = () => {
  const {
    role,
    currentUser,
    currentStudent,
    questions,
    activities,
    quizzes,
    quizAttempts,
    teachers,
    addForumQuestion,
    addForumReply,
    getActivityById,
  } = useSchool();

  const [activeTabFilter, setActiveTabFilter] = useState<'all' | 'questions' | 'quizzes'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedActivityId, setSelectedActivityId] = useState<string>('all');
  const [isAskModalOpen, setIsAskModalOpen] = useState(false);
  const [isQuizCanvasOpen, setIsQuizCanvasOpen] = useState(false);
  const [selectedQuizForPlayer, setSelectedQuizForPlayer] = useState<ForumQuiz | null>(null);

  // Attachment preview modal state
  const [previewAttachment, setPreviewAttachment] = useState<{
    attachment: ForumAttachment;
    questionTitle?: string;
    questionId?: string;
  } | null>(null);

  // New question form state
  const [newTitle, setNewTitle] = useState('');
  const [newText, setNewText] = useState('');
  const [newActivityId, setNewActivityId] = useState('');
  const [mentionedTeacherId, setMentionedTeacherId] = useState('');
  const [allowedRepliers, setAllowedRepliers] = useState<ForumAllowedRepliers>('both');
  const [attachedFiles, setAttachedFiles] = useState<ForumAttachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reply inputs state map
  const [replyTexts, setReplyTexts] = useState<Record<string, string>>({});

  // Helper to instantly download any attachment
  const handleDownloadAttachment = (att: ForumAttachment, questionTitle?: string) => {
    if (att.url) {
      const a = document.createElement('a');
      a.href = att.url;
      a.download = att.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      const content = `=== DOCUMENTO ADJUNTO INSTITUCIONAL ===\nArchivo: ${att.name}\nTipo: ${att.type}\nTamaño: ${att.size}\nConsulta: ${questionTitle || 'Foro Académico'}\nDescargado el: ${new Date().toLocaleString()}\n\nEste archivo corresponde a la consulta del foro escolar.`;
      const blob = new Blob([content], { type: att.type || 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = att.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  // Handle file uploads in question modal with full DataURL preservation for all types
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    fileList.forEach((file: File, index) => {
      const reader = new FileReader();
      reader.onload = () => {
        const fileUrl = typeof reader.result === 'string' ? reader.result : undefined;
        const newAttachment: ForumAttachment = {
          id: `att-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          size: formatBytes(file.size),
          type: file.type || 'application/octet-stream',
          url: fileUrl,
        };
        setAttachedFiles((prev) => [...prev, newAttachment]);
      };
      reader.onerror = () => {
        const newAttachment: ForumAttachment = {
          id: `att-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          size: formatBytes(file.size),
          type: file.type || 'application/octet-stream',
          url: URL.createObjectURL(file),
        };
        setAttachedFiles((prev) => [...prev, newAttachment]);
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachedFiles((prev) => prev.filter((a) => a.id !== id));
  };

  // Filter questions & quizzes
  const filteredQuestions = questions.filter((q) => {
    if (activeTabFilter === 'quizzes' && !q.quiz_id) return false;
    if (activeTabFilter === 'questions' && q.quiz_id) return false;
    if (selectedActivityId !== 'all' && q.activity_id !== selectedActivityId) return false;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchTitle = q.title.toLowerCase().includes(term);
      const matchText = q.text.toLowerCase().includes(term);
      const matchAuthor = q.author_name.toLowerCase().includes(term);
      const matchTeacher = (q.mentioned_teacher_name || '').toLowerCase().includes(term);
      return matchTitle || matchText || matchAuthor || matchTeacher;
    }
    return true;
  });

  const handleCreateQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newText.trim()) return;

    const activity = activities.find((a) => a.id === newActivityId);
    const targetTeacher = teachers.find((t) => t.id === mentionedTeacherId);

    addForumQuestion(
      newTitle.trim(),
      newText.trim(),
      newActivityId || undefined,
      activity?.subject_id,
      {
        attachments: attachedFiles,
        mentionedTeacherId: targetTeacher?.id,
        mentionedTeacherName: targetTeacher?.name,
        allowedRepliers,
      }
    );

    // Reset state
    setNewTitle('');
    setNewText('');
    setNewActivityId('');
    setMentionedTeacherId('');
    setAllowedRepliers('both');
    setAttachedFiles([]);
    setIsAskModalOpen(false);
  };

  const handleSendReply = (questionId: string) => {
    const text = replyTexts[questionId]?.trim();
    if (!text) return;

    addForumReply(questionId, text);
    setReplyTexts((prev) => ({ ...prev, [questionId]: '' }));
  };

  // Check if current user can reply based on question configuration
  const canUserReply = (q: (typeof questions)[0]): { canReply: boolean; reason?: string } => {
    if (role === 'admin') return { canReply: true }; // Admin can always moderate

    const restriction = q.allowed_repliers || 'both';
    if (restriction === 'both') return { canReply: true };

    if (restriction === 'teachers_only' && role !== 'teacher') {
      return {
        canReply: false,
        reason: 'Esta consulta está configurada para recibir respuestas exclusivamente de profesores.',
      };
    }

    if (restriction === 'students_only' && role !== 'student') {
      return {
        canReply: false,
        reason: 'Esta consulta está configurada para debate exclusivo entre estudiantes.',
      };
    }

    return { canReply: true };
  };

  // Check if current user is the mentioned teacher
  const isUserMentioned = (q: (typeof questions)[0]): boolean => {
    if (role !== 'teacher' || !currentUser) return false;
    return (
      q.mentioned_teacher_id === currentUser.id ||
      (q.mentioned_teacher_name && currentUser.name.toLowerCase().includes(q.mentioned_teacher_name.toLowerCase()))
    );
  };

  return (
    <div className="space-y-6 animate-fadeIn max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800">
              Foro Académico & Quiz Canvas
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
            Foro de Consultas & Quizzes
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-0.5">
            Resuelve dudas con tus profesores y participa en quizzes interactivos asistidos por Gemini Canvas.
          </p>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Quiz Canvas Button: Exclusively for Teachers and Admins */}
          {(role === 'teacher' || role === 'admin') && (
            <button
              id="btn-teacher-quiz-canvas"
              type="button"
              onClick={() => setIsQuizCanvasOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs sm:text-sm shadow-xs transition-all cursor-pointer active:scale-95 min-h-[42px]"
              title="Crear un quiz interactivo para estudiantes basado en el Canvas de Gemini"
            >
              <Sparkles className="w-4 h-4 shrink-0 text-amber-300" />
              <span>Crear Quiz (Canvas)</span>
            </button>
          )}

          <button
            id="btn-ask-forum"
            type="button"
            onClick={() => setIsAskModalOpen(true)}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-xs transition-all cursor-pointer active:scale-95 min-h-[42px]"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Hacer Pregunta</span>
          </button>
        </div>
      </div>

      {/* Tabs Switcher: All, Only Questions, Only Interactive Quizzes */}
      <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100/90 [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 w-full sm:w-fit shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveTabFilter('all')}
          className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTabFilter === 'all'
              ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-slate-900 [html[data-theme=dark]_&]:text-white shadow-xs'
              : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900'
          }`}
        >
          Todo el Foro ({questions.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTabFilter('questions')}
          className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTabFilter === 'questions'
              ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-slate-900 [html[data-theme=dark]_&]:text-white shadow-xs'
              : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900'
          }`}
        >
          Dudas & Consultas
        </button>

        <button
          type="button"
          onClick={() => setActiveTabFilter('quizzes')}
          className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTabFilter === 'quizzes'
              ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-slate-900 [html[data-theme=dark]_&]:text-white shadow-xs'
              : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Quizzes Canvas ({quizzes.length})</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5 shadow-2xs">
        <div className="sm:col-span-8 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por pregunta, profesor mencionado o contenido..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="sm:col-span-4">
          <select
            aria-label="Filtrar por actividad"
            value={selectedActivityId}
            onChange={(e) => setSelectedActivityId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Todas las Asignaturas / Tareas</option>
            {activities.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Questions & Quiz Threads List */}
      {filteredQuestions.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-dashed border-slate-200 [html[data-theme=dark]_&]:border-slate-800">
          <MessageCircle className="w-10 h-10 text-slate-300 [html[data-theme=dark]_&]:text-slate-600 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
            No hay publicaciones en este filtro
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Plantea una consulta o crea un quiz interactivo para iniciar la conversación.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredQuestions.map((q) => {
            const activity = q.activity_id ? getActivityById(q.activity_id) : null;
            const replyStatus = canUserReply(q);
            const isMentioned = isUserMentioned(q);
            const linkedQuiz = q.quiz_id ? quizzes.find((quiz) => quiz.id === q.quiz_id) : null;
            const studentAttempt = linkedQuiz
              ? quizAttempts.find((att) => att.quiz_id === linkedQuiz.id && att.student_id === currentStudent.id)
              : null;

            return (
              <article
                key={q.id}
                id={`forum-question-${q.id}`}
                className={`p-4 sm:p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border transition-all shadow-2xs space-y-3.5 ${
                  isMentioned
                    ? 'border-indigo-400 ring-2 ring-indigo-500/20 [html[data-theme=dark]_&]:border-indigo-500'
                    : 'border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800'
                }`}
              >
                {/* Mention alert banner for targeted teacher */}
                {isMentioned && (
                  <div className="p-2.5 rounded-xl bg-indigo-50/80 [html[data-theme=dark]_&]:bg-indigo-950/60 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800/80 flex items-center justify-between text-xs text-indigo-800 [html[data-theme=dark]_&]:text-indigo-300 font-semibold">
                    <div className="flex items-center gap-2">
                      <AtSign className="w-4 h-4 text-indigo-600" />
                      <span>¡Profesor, has sido mencionado directamente en esta consulta!</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                      Prioridad
                    </span>
                  </div>
                )}

                {/* Top Info Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={
                        q.author_avatar ||
                        'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
                      }
                      alt={q.author_name}
                      className="w-8 h-8 rounded-xl object-cover ring-1 ring-slate-200 [html[data-theme=dark]_&]:ring-slate-800 shrink-0"
                    />
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                          {q.author_name}
                        </strong>
                        {q.author_role === 'teacher' && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-300 flex items-center gap-1">
                            <GraduationCap className="w-3 h-3" />
                            Docente
                          </span>
                        )}
                        <span className="text-[11px] text-slate-400">
                          {new Date(q.created_at).toLocaleDateString('es-CO', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Badges: Mention, Replier restriction, Activity */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {/* Mentioned teacher badge */}
                    {q.mentioned_teacher_name && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 [html[data-theme=dark]_&]:bg-purple-950/80 [html[data-theme=dark]_&]:text-purple-300 border border-purple-200/80 [html[data-theme=dark]_&]:border-purple-800">
                        <AtSign className="w-3 h-3" />
                        <span>Para: {q.mentioned_teacher_name}</span>
                      </span>
                    )}

                    {/* Repliers permission badge */}
                    {q.allowed_repliers === 'teachers_only' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-300 border border-blue-200/80 [html[data-theme=dark]_&]:border-blue-800">
                        <GraduationCap className="w-3 h-3" />
                        <span>Solo Profesores</span>
                      </span>
                    )}

                    {q.allowed_repliers === 'students_only' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-300 border border-amber-200/80 [html[data-theme=dark]_&]:border-amber-800">
                        <Users className="w-3 h-3" />
                        <span>Solo Estudiantes</span>
                      </span>
                    )}

                    {activity && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-300 line-clamp-1 max-w-[180px]">
                        {activity.title}
                      </span>
                    )}
                  </div>
                </div>

                {/* Question Body */}
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                    {q.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 [html[data-theme=dark]_&]:text-slate-300 mt-1 leading-relaxed whitespace-pre-line">
                    {q.text}
                  </p>
                </div>

                {/* Attached Files Section */}
                {q.attachments && q.attachments.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Archivos Adjuntos ({q.attachments.length}):
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {q.attachments.map((att) => (
                        <div
                          key={att.id}
                          className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-slate-50 hover:bg-indigo-50/50 [html[data-theme=dark]_&]:bg-slate-900 [html[data-theme=dark]_&]:hover:bg-slate-800/80 border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 hover:border-indigo-300 [html[data-theme=dark]_&]:hover:border-indigo-500/60 transition-all max-w-sm group shadow-2xs"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewAttachment({
                                attachment: att,
                                questionTitle: q.title,
                                questionId: q.id,
                              })
                            }
                            className="flex items-center gap-2.5 min-w-0 text-left flex-1 cursor-pointer focus:outline-hidden"
                            title={`Haz clic para abrir y revisar "${att.name}"`}
                          >
                            {att.url && att.type.startsWith('image/') ? (
                              <img
                                src={att.url}
                                alt={att.name}
                                className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 group-hover:scale-105 transition-transform"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-white [html[data-theme=dark]_&]:bg-slate-800 flex items-center justify-center shrink-0 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 group-hover:scale-105 transition-transform shadow-2xs">
                                {getAttachmentIcon(att.name, att.type)}
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 truncate group-hover:text-indigo-600 [html[data-theme=dark]_&]:group-hover:text-indigo-400 transition-colors">
                                {att.name}
                              </p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {att.size}
                                </span>
                                <span className="text-[9px] font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 opacity-80 group-hover:opacity-100 flex items-center gap-0.5">
                                  • Abrir
                                </span>
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-1 shrink-0 pl-1 border-l border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800">
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewAttachment({
                                  attachment: att,
                                  questionTitle: q.title,
                                  questionId: q.id,
                                })
                              }
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-white [html[data-theme=dark]_&]:hover:bg-slate-800 [html[data-theme=dark]_&]:hover:text-indigo-400 transition-colors cursor-pointer"
                              title="Previsualizar archivo"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadAttachment(att, q.title)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-white [html[data-theme=dark]_&]:hover:bg-slate-800 [html[data-theme=dark]_&]:hover:text-indigo-400 transition-colors cursor-pointer"
                              title="Descargar archivo directamente"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Linked Quiz Canvas Card (if this thread features a quiz) */}
                {linkedQuiz && (
                  <div className="p-4 rounded-2xl bg-linear-to-r from-indigo-500/10 via-purple-500/10 to-blue-500/10 border-2 border-indigo-300/80 [html[data-theme=dark]_&]:border-indigo-500/40 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-xs shrink-0">
                        <Sparkles className="w-5 h-5 text-amber-300" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                            Quiz Canvas
                          </span>
                          <span className="text-xs text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 font-bold">
                            {linkedQuiz.difficulty} • {linkedQuiz.questions.length} preguntas
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white mt-0.5">
                          {linkedQuiz.title}
                        </h4>
                        <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                          {linkedQuiz.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 sm:self-center">
                      {studentAttempt ? (
                        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2.5">
                          <div className="text-right">
                            <span className="block text-[10px] uppercase font-bold text-slate-400">
                              Calificación Oficial:
                            </span>
                            <span className="text-sm font-black font-mono text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400">
                              {studentAttempt.score.toFixed(1)} / 5.0
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedQuizForPlayer(linkedQuiz)}
                            className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-800 [html[data-theme=dark]_&]:text-slate-200 text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700"
                            title="Ver respuestas del intento oficial (no repetible)"
                          >
                            <Lock className="w-3.5 h-3.5 text-amber-500" />
                            <span>Ver Resultado (No Repetible)</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedQuizForPlayer(linkedQuiz)}
                          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Iniciar Quiz Interactivo</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Replies Thread */}
                {q.replies.length > 0 && (
                  <div className="pl-3 sm:pl-4 border-l-2 border-slate-100 [html[data-theme=dark]_&]:border-slate-800 space-y-2 pt-1">
                    {q.replies.map((rep) => (
                      <div
                        key={rep.id}
                        className={`p-3 rounded-xl text-xs ${
                          rep.author_role === 'teacher'
                            ? 'bg-indigo-50/70 [html[data-theme=dark]_&]:bg-indigo-950/30 border border-indigo-200/50 [html[data-theme=dark]_&]:border-indigo-900/50'
                            : 'bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-1.5">
                            <strong className="font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                              {rep.author_name}
                            </strong>
                            {rep.author_role === 'teacher' && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-indigo-600 text-white flex items-center gap-0.5">
                                <GraduationCap className="w-2.5 h-2.5" /> Docente
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400">
                            {new Date(rep.created_at).toLocaleDateString('es-CO', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-slate-700 [html[data-theme=dark]_&]:text-slate-300 leading-relaxed">
                          {rep.text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Reply Input Box or Permission Banner */}
                {replyStatus.canReply ? (
                  <div className="pt-1 flex items-center gap-2">
                    <input
                      type="text"
                      value={replyTexts[q.id] || ''}
                      onChange={(e) =>
                        setReplyTexts((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleSendReply(q.id);
                        }
                      }}
                      placeholder={
                        role === 'teacher'
                          ? 'Escribe una respuesta pedagógica como docente...'
                          : 'Escribe tu respuesta o aporte a esta duda...'
                      }
                      className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700/80 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[38px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendReply(q.id)}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs min-h-[38px] cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Responder</span>
                    </button>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60 border border-slate-200/70 [html[data-theme=dark]_&]:border-slate-800 text-xs text-slate-500 flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{replyStatus.reason}</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* ==================== MODAL: HACER PREGUNTA (CON ADJUNTOS, MENCIÓN Y PERMISOS) ==================== */}
      <ModalPortal
        isOpen={isAskModalOpen}
        onClose={() => setIsAskModalOpen(false)}
        maxWidthClass="max-w-xl"
        ariaLabel="Nueva Consulta en el Foro"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/70 [html[data-theme=dark]_&]:bg-slate-900/50">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-400">
              <MessageSquareQuote className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                Nueva Consulta Académica
              </h2>
              <p className="text-[11px] text-slate-400">
                Formula tu duda, adjunta archivos y menciona a un profesor específico.
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsAskModalOpen(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 [html[data-theme=dark]_&]:hover:text-white"
            aria-label="Cerrar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleCreateQuestion} className="p-5 space-y-4 overflow-y-auto max-h-[calc(85vh-8rem)]">
          {/* Linked Activity & Direct Teacher Mention */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1">
                Actividad Vinculada (Opcional)
              </label>
              <select
                value={newActivityId}
                onChange={(e) => setNewActivityId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Consulta general</option>
                {activities.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Direct Teacher Mention Selector */}
            <div>
              <label className="text-xs font-bold text-purple-700 [html[data-theme=dark]_&]:text-purple-400 flex items-center gap-1 mb-1">
                <AtSign className="w-3.5 h-3.5" />
                <span>Mencionar a un Profesor</span>
              </label>
              <select
                value={mentionedTeacherId}
                onChange={(e) => setMentionedTeacherId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-purple-50/50 [html[data-theme=dark]_&]:bg-purple-950/20 border border-purple-200 [html[data-theme=dark]_&]:border-purple-800 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:ring-2 focus:ring-purple-500 font-medium"
              >
                <option value="">Ninguno (Abierta al público)</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.specialty || 'Docente'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1">
              Título de la Consulta *
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ej.: Duda con el procedimiento del ejercicio 3"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Message Text */}
          <div>
            <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1">
              Mensaje Detallado *
            </label>
            <textarea
              required
              rows={3}
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="Describe detalladamente en qué parte del taller o concepto tienes la dificultad..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Who can reply selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
              ¿Quiénes pueden responder a esta consulta?
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setAllowedRepliers('both')}
                className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                  allowedRepliers === 'both'
                    ? 'border-indigo-600 bg-indigo-50/70 [html[data-theme=dark]_&]:bg-indigo-950/50 text-indigo-900 [html[data-theme=dark]_&]:text-indigo-200 font-bold'
                    : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-50'
                }`}
              >
                <Users className="w-4 h-4 text-indigo-600" />
                <span className="text-[11px] leading-tight">Todos (Ambos)</span>
              </button>

              <button
                type="button"
                onClick={() => setAllowedRepliers('teachers_only')}
                className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                  allowedRepliers === 'teachers_only'
                    ? 'border-blue-600 bg-blue-50/70 [html[data-theme=dark]_&]:bg-blue-950/50 text-blue-900 [html[data-theme=dark]_&]:text-blue-200 font-bold'
                    : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-50'
                }`}
              >
                <GraduationCap className="w-4 h-4 text-blue-600" />
                <span className="text-[11px] leading-tight">Solo Profesores</span>
              </button>

              <button
                type="button"
                onClick={() => setAllowedRepliers('students_only')}
                className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                  allowedRepliers === 'students_only'
                    ? 'border-amber-600 bg-amber-50/70 [html[data-theme=dark]_&]:bg-amber-950/50 text-amber-900 [html[data-theme=dark]_&]:text-amber-200 font-bold'
                    : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-50'
                }`}
              >
                <UserCheck className="w-4 h-4 text-amber-600" />
                <span className="text-[11px] leading-tight">Solo Estudiantes</span>
              </button>
            </div>
          </div>

          {/* Attachments Section */}
          <div className="space-y-2 pt-1 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-indigo-600" />
                <span>Adjuntar Archivos (Imágenes, PDF, Documentos)</span>
              </label>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Archivo</span>
              </button>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              multiple
              onChange={handleFileUpload}
              className="hidden"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.zip"
            />

            {/* List of currently attached files in modal */}
            {attachedFiles.length > 0 && (
              <div className="space-y-1.5">
                {attachedFiles.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between p-2 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {getAttachmentIcon(att.name, att.type)}
                      <span className="font-semibold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 truncate">
                        {att.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        ({att.size})
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveAttachment(att.id)}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsAskModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-all cursor-pointer active:scale-95"
            >
              Publicar Consulta
            </button>
          </div>
        </form>
      </ModalPortal>

      {/* ==================== MODAL: GEMINI QUIZ CANVAS (DOCENTES) ==================== */}
      <GeminiQuizCanvasModal
        isOpen={isQuizCanvasOpen}
        onClose={() => setIsQuizCanvasOpen(false)}
      />

      {/* ==================== MODAL: REPRODUCTOR DE QUIZ INTERACTIVO (ESTUDIANTES) ==================== */}
      <InteractiveQuizPlayerModal
        isOpen={!!selectedQuizForPlayer}
        onClose={() => setSelectedQuizForPlayer(null)}
        quiz={selectedQuizForPlayer}
      />

      {/* ==================== MODAL: VISOR Y DESCARGA DE ADJUNTOS ==================== */}
      <AttachmentPreviewModal
        isOpen={!!previewAttachment}
        onClose={() => setPreviewAttachment(null)}
        attachment={previewAttachment?.attachment || null}
        questionTitle={previewAttachment?.questionTitle}
      />
    </div>
  );
};
