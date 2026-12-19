import React, { useState, useEffect } from 'react';
import {
  X,
  UploadCloud,
  FileText,
  AlertTriangle,
  CheckCircle,
  FileCode,
  FileArchive,
  FileCheck2,
  Trash2,
  Calendar,
  Clock,
  Award,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { Activity } from '../../types';
import { ModalPortal } from '../common/ModalPortal';

interface SubmissionModalProps {
  activity: Activity | null;
  isOpen: boolean;
  onClose: () => void;
}

export const SubmissionModal: React.FC<SubmissionModalProps> = ({
  activity,
  isOpen,
  onClose,
}) => {
  const { currentStudent, getSubmissionForStudentAndActivity, submitAssignment, getSubjectById } =
    useSchool();

  const [textContent, setTextContent] = useState('');
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size: string;
    type: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Load existing submission if already submitted
  useEffect(() => {
    if (activity && currentStudent) {
      const existing = getSubmissionForStudentAndActivity(currentStudent.id, activity.id);
      if (existing) {
        setTextContent(existing.text_content || '');
        if (existing.file_name) {
          setSelectedFile({
            name: existing.file_name,
            size: existing.file_size || '2.4 MB',
            type: existing.file_type || 'application/pdf',
          });
        } else {
          setSelectedFile(null);
        }
      } else {
        setTextContent('');
        setSelectedFile(null);
      }
    }
  }, [activity, currentStudent, isOpen]);

  if (!isOpen || !activity) return null;

  const subject = getSubjectById(activity.subject_id);
  const isPastDue = new Date() > new Date(activity.due_date);
  const existingSubmission = getSubmissionForStudentAndActivity(currentStudent.id, activity.id);

  const handleSimulateFileUpload = (type: 'pdf' | 'docx' | 'zip') => {
    const files = {
      pdf: {
        name: `${currentStudent.name.replace(/\s+/g, '_')}_${activity.title.slice(0, 15).replace(/\s+/g, '_')}.pdf`,
        size: '3.2 MB',
        type: 'application/pdf',
      },
      docx: {
        name: `Informe_${currentStudent.name.split(' ')[0]}_Final.docx`,
        size: '1.8 MB',
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      },
      zip: {
        name: `Proyecto_Codigo_${currentStudent.name.split(' ')[0]}.zip`,
        size: '4.7 MB',
        type: 'application/zip',
      },
    };
    setSelectedFile(files[type]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setSelectedFile({
        name: file.name,
        size: `${sizeMb} MB`,
        type: file.type || 'document',
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textContent.trim() && !selectedFile) return;

    submitAssignment(activity.id, textContent.trim(), selectedFile || undefined);
    onClose();
  };

  const getFileIcon = (filename: string) => {
    if (filename.endsWith('.zip') || filename.endsWith('.rar')) {
      return <FileArchive className="w-6 h-6 text-amber-400" />;
    }
    if (filename.endsWith('.py') || filename.endsWith('.js') || filename.endsWith('.ts')) {
      return <FileCode className="w-6 h-6 text-purple-400" />;
    }
    return <FileText className="w-6 h-6 text-sky-400" />;
  };

  return (
    <ModalPortal
      isOpen={isOpen && !!activity}
      onClose={onClose}
      maxWidthClass="max-w-xl"
      ariaLabel={existingSubmission ? 'Editar Entrega' : 'Entregar Actividad'}
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between bg-slate-50/80 [html[data-theme=dark]_&]:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-400 border border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                {existingSubmission ? 'Editar Entrega' : 'Entregar Actividad'}
              </h2>
              <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                Estudiante: <span className="font-bold text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400">{currentStudent.name}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 [html[data-theme=dark]_&]:hover:text-white hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Activity Summary Capsule */}
        <div className="px-6 py-3 bg-slate-50/80 [html[data-theme=dark]_&]:bg-slate-900/80 border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 text-xs">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="font-bold text-slate-900 [html[data-theme=dark]_&]:text-white line-clamp-1">
              {activity.title}
            </span>
            <span
              className="px-2 py-0.5 rounded-full font-bold text-[10px] text-white flex-shrink-0"
              style={{ backgroundColor: subject?.color || '#4f46e5' }}
            >
              {subject?.name || 'Materia'}
            </span>
          </div>

          <div className="flex items-center gap-4 text-slate-500 [html[data-theme=dark]_&]:text-slate-400 text-[11px]">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-indigo-500" />
              Límite: {new Date(activity.due_date).toLocaleDateString('es-CO', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </span>
            <span className="flex items-center gap-1 font-semibold text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400">
              <Award className="w-3.5 h-3.5" />
              Máx: {activity.max_score} pts
            </span>
          </div>

          {/* Late alert banner if applicable */}
          {isPastDue && (
            <div className="mt-2.5 p-2 rounded-lg bg-amber-50 [html[data-theme=dark]_&]:bg-amber-950/50 border border-amber-200 [html[data-theme=dark]_&]:border-amber-800 text-amber-800 [html[data-theme=dark]_&]:text-amber-300 text-[11px] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-600" />
              <span>
                <strong>Atención:</strong> La fecha límite ya ha vencido. Tu entrega se registrará como <em>"Entregada con retraso"</em>.
              </span>
            </div>
          )}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar">
          {/* File Upload Box */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1.5">
              Archivo Adjunto
            </label>

            {!selectedFile ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    const file = e.dataTransfer.files[0];
                    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
                    setSelectedFile({
                      name: file.name,
                      size: `${sizeMb} MB`,
                      type: file.type,
                    });
                  }
                }}
                className={`relative border-2 border-dashed rounded-2xl p-5 text-center transition-all ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-50/50 [html[data-theme=dark]_&]:bg-indigo-950/20'
                    : 'border-slate-300 [html[data-theme=dark]_&]:border-slate-700 bg-slate-50/70 [html[data-theme=dark]_&]:bg-slate-900/60 hover:border-indigo-500'
                }`}
              >
                <input
                  type="file"
                  id="assignment-file-input"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  aria-label="Subir archivo para entrega"
                />
                <UploadCloud className="w-8 h-8 mx-auto mb-2 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
                <p className="text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                  Haz clic o arrastra tu archivo aquí
                </p>
                <p className="text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-1">
                  PDF, DOCX, ZIP, JPG o TXT (hasta 25 MB)
                </p>

                {/* Quick Simulation Chips */}
                <div className="mt-3 pt-3 border-t border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-slate-400">O adjuntar demo:</span>
                  <button
                    type="button"
                    onClick={() => handleSimulateFileUpload('pdf')}
                    className="px-2 py-0.5 rounded-full bg-indigo-50 [html[data-theme=dark]_&]:bg-slate-800 text-[10px] font-semibold text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 border border-indigo-200 [html[data-theme=dark]_&]:border-slate-700 hover:bg-indigo-100"
                  >
                    📄 Demo PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateFileUpload('docx')}
                    className="px-2 py-0.5 rounded-full bg-indigo-50 [html[data-theme=dark]_&]:bg-slate-800 text-[10px] font-semibold text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 border border-indigo-200 [html[data-theme=dark]_&]:border-slate-700 hover:bg-indigo-100"
                  >
                    📝 Demo Word
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateFileUpload('zip')}
                    className="px-2 py-0.5 rounded-full bg-indigo-50 [html[data-theme=dark]_&]:bg-slate-800 text-[10px] font-semibold text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 border border-indigo-200 [html[data-theme=dark]_&]:border-slate-700 hover:bg-indigo-100"
                  >
                    📦 Demo ZIP
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  {getFileIcon(selectedFile.name)}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate">
                      {selectedFile.name}
                    </p>
                    <span className="text-[11px] text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                      {selectedFile.size} • Listo para enviar
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 [html[data-theme=dark]_&]:hover:bg-rose-950/30 transition-colors"
                  title="Quitar archivo"
                  aria-label="Quitar archivo adjunto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Text commentary or URL */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 [html[data-theme=dark]_&]:text-slate-300 mb-1.5">
              Comentarios, Enlaces o Texto de Entrega
            </label>
            <textarea
              rows={4}
              required={!selectedFile}
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder="Escribe tus conclusiones, enlace de GitHub / Google Drive o cualquier observación para tu profesor..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Footer buttons */}
          <div className="pt-4 border-t border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!textContent.trim() && !selectedFile}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle className="w-4 h-4" />
              {existingSubmission ? 'Guardar Cambios' : 'Confirmar y Enviar Entrega'}
            </button>
          </div>
        </form>
    </ModalPortal>
  );
};
