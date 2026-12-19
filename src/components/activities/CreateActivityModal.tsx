import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  BookOpen,
  Plus,
  Trash2,
  Calendar,
  FileText,
  Award,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  UploadCloud,
  Paperclip,
  FileSpreadsheet,
  Presentation,
  Archive,
  Image as ImageIcon,
  File,
  Sparkles,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { RubricCriterion, ActivityAttachment } from '../../types';
import { ModalPortal } from '../common/ModalPortal';

interface CreateActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSubjectId?: string;
}

const getAttachmentIcon = (name: string, type: string) => {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf' || type.includes('pdf')) {
    return <FileText className="w-4 h-4 text-rose-500 shrink-0" />;
  }
  if (['doc', 'docx'].includes(ext) || type.includes('word') || type.includes('officedocument')) {
    return <FileText className="w-4 h-4 text-blue-500 shrink-0" />;
  }
  if (['xls', 'xlsx', 'csv'].includes(ext) || type.includes('excel') || type.includes('spreadsheet')) {
    return <FileSpreadsheet className="w-4 h-4 text-emerald-500 shrink-0" />;
  }
  if (['ppt', 'pptx'].includes(ext) || type.includes('presentation') || type.includes('powerpoint')) {
    return <Presentation className="w-4 h-4 text-amber-500 shrink-0" />;
  }
  if (['zip', 'rar', '7z', 'tar'].includes(ext) || type.includes('zip') || type.includes('compressed')) {
    return <Archive className="w-4 h-4 text-purple-500 shrink-0" />;
  }
  if (['png', 'jpg', 'jpeg', 'svg', 'webp', 'gif'].includes(ext) || type.includes('image')) {
    return <ImageIcon className="w-4 h-4 text-teal-500 shrink-0" />;
  }
  return <File className="w-4 h-4 text-slate-500 shrink-0" />;
};

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const CreateActivityModal: React.FC<CreateActivityModalProps> = ({ isOpen, onClose, defaultSubjectId }) => {
  const { subjects, createActivity, role, currentUser } = useSchool();

  // Primary fields (always visible)
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(defaultSubjectId || subjects[0]?.id || '');
  const [gradeLevel, setGradeLevel] = useState('10° Grado');

  useEffect(() => {
    if (defaultSubjectId) {
      setSubjectId(defaultSubjectId);
    } else if (subjects[0]?.id && !subjectId) {
      setSubjectId(subjects[0].id);
    }
  }, [defaultSubjectId, isOpen]);

  // File attachments state
  const [attachments, setAttachments] = useState<ActivityAttachment[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mini module "Más ajustes" fields
  const [showMoreSettings, setShowMoreSettings] = useState(false);
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 16);
  });
  const [maxScore, setMaxScore] = useState<number>(5.0);
  const [rubrics, setRubrics] = useState<RubricCriterion[]>([
    { id: 'r-1', title: 'Rigor conceptual y desarrollo', maxPoints: 2.5 },
    { id: 'r-2', title: 'Claridad en la presentación y ortografía', maxPoints: 1.5 },
    { id: 'r-3', title: 'Conclusiones y análisis crítico', maxPoints: 1.0 },
  ]);

  if (!isOpen || role === 'student') return null;

  const processUploadedFiles = (files: FileList | File[]) => {
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setAttachments((prev) => [
          ...prev,
          {
            name: file.name,
            size: formatFileSize(file.size),
            type: file.type || 'application/octet-stream',
            url: dataUrl,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processUploadedFiles(e.target.files);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processUploadedFiles(e.dataTransfer.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleRemoveAttachment = (indexToRemove: number) => {
    setAttachments((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleAddTemplateAttachment = (template: { name: string; size: string; type: string }) => {
    if (attachments.some((a) => a.name === template.name)) return;
    setAttachments((prev) => [...prev, template]);
  };

  const handleAddCriterion = () => {
    setRubrics((prev) => [
      ...prev,
      { id: `r-${Date.now()}`, title: 'Nuevo criterio de evaluación', maxPoints: 1.0 },
    ]);
  };

  const handleRemoveCriterion = (id: string) => {
    setRubrics((prev) => prev.filter((r) => r.id !== id));
  };

  const handleUpdateCriterion = (id: string, field: 'title' | 'maxPoints', value: any) => {
    setRubrics((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setInstructions('');
    setAttachments([]);
    setRubrics([
      { id: 'r-1', title: 'Rigor conceptual y desarrollo', maxPoints: 2.5 },
      { id: 'r-2', title: 'Claridad en la presentación y ortografía', maxPoints: 1.5 },
      { id: 'r-3', title: 'Conclusiones y análisis crítico', maxPoints: 1.0 },
    ]);
    setShowMoreSettings(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const selectedSubject = subjects.find((s) => s.id === subjectId);
    const finalDescription =
      description.trim() ||
      `Actividad escolar para ${selectedSubject?.name || 'la asignatura'} (${gradeLevel}).`;
    const finalDueDate =
      dueDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);

    createActivity({
      subject_id: subjectId,
      teacher_id: currentUser?.id || selectedSubject?.teacherId || 'user-teacher-edaiker',
      teacher_name: currentUser?.name || selectedSubject?.teacherName || 'Prof. Edaiker Tomás',
      title: title.trim(),
      description: finalDescription,
      instructions: instructions.trim() || undefined,
      grade_level: gradeLevel,
      due_date: finalDueDate,
      max_score: Number(maxScore) || 5.0,
      rubric: rubrics.length > 0 ? rubrics : undefined,
      attachments: attachments.length > 0 ? attachments : undefined,
    });

    resetForm();
    onClose();
  };

  return (
    <ModalPortal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      ariaLabel="Nueva Actividad Escolar"
    >
      {/* Header */}
      <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between bg-slate-50/80 [html[data-theme=dark]_&]:bg-slate-900/50 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-400 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
              Nueva Actividad Escolar
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
              Completa nombre, asignatura y grado. Configura más opciones si lo deseas.
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 [html[data-theme=dark]_&]:hover:text-white hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors"
          aria-label="Cerrar modal"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Form Body */}
      <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar">
          {/* Primary Section: Nombre, Asignatura y Grado */}
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1.5">
                Nombre de la Actividad *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej.: Taller Práctico: Funciones Cuadráticas"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1.5">
                  Asignatura / Materia *
                </label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1.5 flex items-center justify-between">
                  <span>Grado / Nivel *</span>
                  <span className="text-[10px] font-normal text-slate-400">Grupo o año</span>
                </label>
                <select
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="6° Grado">6° Grado - Básica</option>
                  <option value="7° Grado">7° Grado - Básica</option>
                  <option value="8° Grado">8° Grado - Básica</option>
                  <option value="9° Grado">9° Grado - Secundaria</option>
                  <option value="10° Grado">10° Grado - Bachillerato</option>
                  <option value="11° Grado">11° Grado - Bachillerato</option>
                  <option value="Ciclo General">Ciclo General / Todos los grupos</option>
                </select>
              </div>
            </div>
          </div>

          {/* File Upload Section: Subida de Archivos y Materiales de Apoyo */}
          <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 bg-white [html[data-theme=dark]_&]:bg-slate-900/50 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-xl bg-indigo-50 text-indigo-600 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-400 border border-indigo-200/60 [html[data-theme=dark]_&]:border-indigo-800/60">
                  <Paperclip className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                    Archivos y Material de Apoyo (Opcional)
                  </h3>
                  <p className="text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                    Adjunta guías, lecturas, talleres o rúbricas para los estudiantes
                  </p>
                </div>
              </div>
              {attachments.length > 0 && (
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-300 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800/80">
                  {attachments.length} {attachments.length === 1 ? 'adjunto' : 'adjuntos'}
                </span>
              )}
            </div>

            {/* Drag & Drop Upload Zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-2xl p-4 sm:p-5 text-center cursor-pointer transition-all duration-200 ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50/70 [html[data-theme=dark]_&]:bg-indigo-950/40 scale-[0.99]'
                  : 'border-slate-300 [html[data-theme=dark]_&]:border-slate-700 bg-slate-50/70 [html[data-theme=dark]_&]:bg-slate-900/40 hover:border-indigo-400 [html[data-theme=dark]_&]:hover:border-indigo-500 hover:bg-indigo-50/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.rar,.txt,.png,.jpg,.jpeg"
                onChange={handleFilesChange}
                className="hidden"
              />
              <div className="flex flex-col items-center justify-center gap-2 pointer-events-none">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 [html[data-theme=dark]_&]:bg-indigo-950 [html[data-theme=dark]_&]:text-indigo-400 flex items-center justify-center shadow-xs">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                    Arrastra tus archivos aquí o <span className="text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 font-bold underline">explora tu equipo</span>
                  </p>
                  <p className="text-[11px] text-slate-400 [html[data-theme=dark]_&]:text-slate-500 mt-0.5">
                    Admite PDF, Word, Excel, PowerPoint, ZIP e imágenes (puedes seleccionar múltiples archivos)
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Templates Buttons */}
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400 [html[data-theme=dark]_&]:text-slate-500 mb-1.5 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                O agrega una plantilla pedagógica recomendada:
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAddTemplateAttachment({
                      name: 'Guía_Práctica_Taller.pdf',
                      size: '1.4 MB',
                      type: 'application/pdf',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 hover:bg-indigo-50 [html[data-theme=dark]_&]:hover:bg-indigo-950/60 hover:text-indigo-600 transition-colors border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-rose-500" />
                  <span>+ Guía de Taller (.pdf)</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAddTemplateAttachment({
                      name: 'Rúbrica_Analítica_Criterios.docx',
                      size: '850 KB',
                      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 hover:bg-indigo-50 [html[data-theme=dark]_&]:hover:bg-indigo-950/60 hover:text-indigo-600 transition-colors border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-500" />
                  <span>+ Rúbrica de Criterios (.docx)</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAddTemplateAttachment({
                      name: 'Material_Lectura_Complementaria.pdf',
                      size: '2.1 MB',
                      type: 'application/pdf',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 hover:bg-indigo-50 [html[data-theme=dark]_&]:hover:bg-indigo-950/60 hover:text-indigo-600 transition-colors border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-indigo-500" />
                  <span>+ Lectura de Apoyo (.pdf)</span>
                </button>
              </div>
            </div>

            {/* Uploaded Files Stacked List */}
            {attachments.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                  Archivos preparados para publicación ({attachments.length}):
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-1">
                  {attachments.map((att, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 sm:p-3 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-800/80 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700/80 group hover:border-indigo-300 transition-all"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {getAttachmentIcon(att.name, att.type)}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 [html[data-theme=dark]_&]:text-white truncate" title={att.name}>
                            {att.name}
                          </p>
                          <span className="text-[10px] text-slate-400 [html[data-theme=dark]_&]:text-slate-500">
                            {att.size}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(idx)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 [html[data-theme=dark]_&]:hover:bg-rose-950/50 transition-colors shrink-0 cursor-pointer"
                        title="Eliminar archivo"
                        aria-label={`Eliminar archivo ${att.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Mini módulo: Más ajustes */}
          <div className="rounded-2xl border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50/70 [html[data-theme=dark]_&]:bg-slate-900/40 overflow-hidden transition-all">
            <button
              type="button"
              onClick={() => setShowMoreSettings((prev) => !prev)}
              className="w-full flex items-center justify-between p-3.5 sm:p-4 text-left hover:bg-slate-100/80 [html[data-theme=dark]_&]:hover:bg-slate-800/50 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-1.5 rounded-xl bg-indigo-100 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950 [html[data-theme=dark]_&]:text-indigo-300 shrink-0">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                    Más ajustes
                  </h3>
                  <p className="text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400 truncate">
                    Descripción, instrucciones, fecha de entrega, puntaje y rúbrica
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-300 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700">
                  {showMoreSettings ? 'Cerrar' : 'Abrir'}
                </span>
                {showMoreSettings ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </div>
            </button>

            {showMoreSettings && (
              <div className="p-4 sm:p-5 border-t border-slate-200 [html[data-theme=dark]_&]:border-slate-800 space-y-4 animate-fadeIn">
                {/* Description & Objective */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1.5">
                    Descripción / Objetivo General
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Resume el propósito de la actividad y qué aprenderán los estudiantes..."
                    className="w-full px-3.5 py-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500 resize-none"
                  />
                </div>

                {/* Detailed Instructions */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1.5">
                    Instrucciones y Pasos de Entrega
                  </label>
                  <textarea
                    rows={3}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="1. Descarga el material adjunto.&#10;2. Resuelve los ejercicios paso a paso.&#10;3. Sube tu archivo en formato PDF o ZIP."
                    className="w-full px-3.5 py-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Due Date & Max Score */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1.5">
                      Fecha y Hora Límite
                    </label>
                    <input
                      type="datetime-local"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1.5">
                      Puntaje Máximo
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.1"
                        min="1"
                        max="100"
                        value={maxScore}
                        onChange={(e) => setMaxScore(parseFloat(e.target.value) || 5.0)}
                        className="w-full px-3 py-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                      />
                      <span className="text-xs font-bold text-slate-600 [html[data-theme=dark]_&]:text-slate-400 px-2.5 py-2 rounded-xl bg-slate-200/80 [html[data-theme=dark]_&]:bg-slate-800 shrink-0">
                        pts
                      </span>
                    </div>
                  </div>
                </div>

                {/* Evaluation Rubrics / Criteria */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
                      Rúbrica de Evaluación (Opcional)
                    </label>
                    <button
                      type="button"
                      onClick={handleAddCriterion}
                      className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700 [html[data-theme=dark]_&]:text-indigo-400"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Agregar Criterio
                    </button>
                  </div>

                  <div className="space-y-2">
                    {rubrics.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center gap-2 p-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700"
                      >
                        <input
                          type="text"
                          value={r.title}
                          onChange={(e) => handleUpdateCriterion(r.id, 'title', e.target.value)}
                          placeholder="Descripción del criterio..."
                          className="flex-1 bg-transparent text-xs text-slate-900 [html[data-theme=dark]_&]:text-white px-2 py-1 focus:outline-hidden"
                        />
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step="0.5"
                            min="0.5"
                            value={r.maxPoints}
                            onChange={(e) =>
                              handleUpdateCriterion(r.id, 'maxPoints', parseFloat(e.target.value) || 0)
                            }
                            className="w-14 px-2 py-1 text-xs rounded bg-slate-100 [html[data-theme=dark]_&]:bg-slate-700 border border-slate-200 [html[data-theme=dark]_&]:border-slate-600 text-slate-900 [html[data-theme=dark]_&]:text-white text-center"
                          />
                          <span className="text-[10px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                            pts
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveCriterion(r.id)}
                            className="p-1 text-rose-500 hover:text-rose-600"
                            aria-label="Eliminar criterio"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer buttons */}
          <div className="pt-3 border-t border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-all flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              Publicar Actividad
            </button>
          </div>
        </form>
    </ModalPortal>
  );
};
