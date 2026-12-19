import React, { useState, useEffect } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  FileCode,
  FileArchive,
  File,
  Copy,
  Check,
  X,
  Eye,
  FileCheck,
} from 'lucide-react';
import { ForumAttachment } from '../../types';
import { ModalPortal } from '../common/ModalPortal';

interface AttachmentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  attachment: ForumAttachment | null;
  questionTitle?: string;
  onReadyToReply?: () => void;
}

export const AttachmentPreviewModal: React.FC<AttachmentPreviewModalProps> = ({
  isOpen,
  onClose,
  attachment,
  questionTitle,
  onReadyToReply,
}) => {
  const [copied, setCopied] = useState(false);
  const [textContent, setTextContent] = useState<string | null>(null);

  const isImage = Boolean(
    attachment &&
      (attachment.type.startsWith('image/') ||
        /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(attachment.name))
  );

  const isPdf = Boolean(
    attachment &&
      (attachment.type.includes('pdf') || /\.pdf$/i.test(attachment.name))
  );

  const isTextOrCode = Boolean(
    attachment &&
      (attachment.type.startsWith('text/') ||
        /\.(txt|json|js|ts|tsx|jsx|css|html|md|py|java|c|cpp|sql|sh|yml|yaml|xml)$/i.test(
          attachment.name
        ))
  );

  const isSpreadsheet = Boolean(
    attachment &&
      (attachment.type.includes('sheet') ||
        attachment.type.includes('excel') ||
        attachment.type.includes('csv') ||
        /\.(xlsx|xls|csv)$/i.test(attachment.name))
  );

  const isArchive = Boolean(
    attachment &&
      (attachment.type.includes('zip') ||
        attachment.type.includes('tar') ||
        attachment.type.includes('rar') ||
        /\.(zip|rar|7z|tar|gz)$/i.test(attachment.name))
  );

  // Extract text if it is text/code and in data URL
  useEffect(() => {
    if (!isOpen || !attachment) {
      setTextContent(null);
      return;
    }

    if (isTextOrCode && attachment.url && attachment.url.startsWith('data:')) {
      try {
        const parts = attachment.url.split(',');
        if (parts[1]) {
          const raw = atob(parts[1]);
          setTextContent(raw);
          return;
        }
      } catch {
        setTextContent(null);
      }
    } else {
      setTextContent(null);
    }
  }, [isOpen, attachment, isTextOrCode]);

  if (!attachment) return null;

  const handleDownload = () => {
    if (attachment.url) {
      const a = document.createElement('a');
      a.href = attachment.url;
      a.download = attachment.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      // Fallback for simulated initial attachments
      const content = `=== DOCUMENTO INSTITUCIONAL ===\nArchivo: ${attachment.name}\nTipo: ${attachment.type}\nTamaño: ${attachment.size}\nConsulta: ${questionTitle || 'Foro Académico'}\nFecha: ${new Date().toLocaleString()}\n\nEste archivo fue adjuntado a la consulta académica para su revisión y respuesta pedagógica.`;
      const blob = new Blob([content], { type: attachment.type || 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = attachment.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  const handleOpenExternal = () => {
    if (!attachment.url) {
      handleDownload();
      return;
    }
    const win = window.open();
    if (win) {
      if (isImage) {
        win.document.write(
          `<title>${attachment.name}</title><body style="margin:0;background:#090d16;display:flex;align-items:center;justify-content:center;height:100vh;"><img src="${attachment.url}" style="max-width:100%;max-height:100%;object-fit:contain;" /></body>`
        );
      } else {
        win.location.href = attachment.url;
      }
    }
  };

  const handleCopyText = () => {
    if (!textContent) return;
    navigator.clipboard.writeText(textContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getFileBadge = () => {
    if (isImage) return { label: 'Imagen', color: 'bg-blue-500/10 text-blue-600 border-blue-200' };
    if (isPdf) return { label: 'Documento PDF', color: 'bg-rose-500/10 text-rose-600 border-rose-200' };
    if (isSpreadsheet) return { label: 'Hoja de Cálculo', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-200' };
    if (isTextOrCode) return { label: 'Código / Texto', color: 'bg-purple-500/10 text-purple-600 border-purple-200' };
    if (isArchive) return { label: 'Archivo Comprimido', color: 'bg-amber-500/10 text-amber-600 border-amber-200' };
    return { label: 'Archivo Adjunto', color: 'bg-slate-500/10 text-slate-600 border-slate-200' };
  };

  const badge = getFileBadge();

  return (
    <ModalPortal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      ariaLabel={`Previsualización de ${attachment.name}`}
    >
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/80 [html[data-theme=dark]_&]:bg-slate-900/60 backdrop-blur-xs">
        <div className="flex items-center gap-3 min-w-0 pr-3">
          <div className="p-2 rounded-xl bg-white [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 shadow-xs shrink-0">
            {isPdf ? (
              <FileText className="w-5 h-5 text-rose-500" />
            ) : isImage ? (
              <ImageIcon className="w-5 h-5 text-blue-500" />
            ) : isSpreadsheet ? (
              <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
            ) : isTextOrCode ? (
              <FileCode className="w-5 h-5 text-purple-500" />
            ) : isArchive ? (
              <FileArchive className="w-5 h-5 text-amber-500" />
            ) : (
              <File className="w-5 h-5 text-indigo-500" />
            )}
          </div>
          <div className="min-w-0">
            <h2
              className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate"
              title={attachment.name}
            >
              {attachment.name}
            </h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.color}`}
              >
                {badge.label}
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                {attachment.size}
              </span>
              {questionTitle && (
                <span className="text-[11px] text-slate-400 truncate max-w-[200px] hidden sm:inline">
                  • De: &ldquo;{questionTitle}&rdquo;
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {attachment.url && (
            <button
              type="button"
              onClick={handleOpenExternal}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-200 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="Abrir en pestaña nueva"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Abrir</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownload}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
            title="Descargar archivo en el dispositivo"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 [html[data-theme=dark]_&]:hover:text-white hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors"
            aria-label="Cerrar visor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body Content */}
      <div className="p-4 sm:p-6 max-h-[75vh] overflow-y-auto">
        {/* IMAGE PREVIEW */}
        {isImage && (
          <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-950/5 [html[data-theme=dark]_&]:bg-slate-950/50 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800">
            {attachment.url ? (
              <img
                src={attachment.url}
                alt={attachment.name}
                className="max-h-[60vh] max-w-full rounded-xl object-contain shadow-lg"
              />
            ) : (
              <div className="py-12 text-center text-slate-400">
                <ImageIcon className="w-12 h-12 mx-auto mb-2 text-slate-300 opacity-60" />
                <p className="text-xs">Vista previa no disponible para este archivo de muestra.</p>
              </div>
            )}
          </div>
        )}

        {/* PDF PREVIEW */}
        {isPdf && (
          <div className="space-y-3">
            {attachment.url ? (
              <div className="w-full h-[62vh] rounded-xl overflow-hidden border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-slate-100 [html[data-theme=dark]_&]:bg-slate-900 shadow-inner">
                <iframe
                  src={attachment.url}
                  title={attachment.name}
                  className="w-full h-full border-0"
                />
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl bg-rose-50/50 [html[data-theme=dark]_&]:bg-rose-950/20 border-2 border-dashed border-rose-200 [html[data-theme=dark]_&]:border-rose-900/50 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-100 [html[data-theme=dark]_&]:bg-rose-900/50 text-rose-600 [html[data-theme=dark]_&]:text-rose-300 flex items-center justify-center shadow-xs">
                  <FileText className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                    {attachment.name}
                  </h3>
                  <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 max-w-md mx-auto mt-1">
                    Documento PDF adjunto a la consulta. Puedes descargarlo directamente para revisar el planteamiento completo del estudiante.
                  </p>
                </div>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Descargar PDF para Revisar</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TEXT OR CODE PREVIEW */}
        {isTextOrCode && (
          <div className="space-y-2">
            {textContent ? (
              <div className="rounded-xl overflow-hidden border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-slate-950 text-slate-100 text-xs font-mono shadow-inner">
                <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{attachment.name}</span>
                  <button
                    type="button"
                    onClick={handleCopyText}
                    className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar código</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 overflow-x-auto max-h-[55vh] leading-relaxed select-text whitespace-pre-wrap">
                  {textContent}
                </pre>
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl bg-purple-50/50 [html[data-theme=dark]_&]:bg-purple-950/20 border-2 border-dashed border-purple-200 [html[data-theme=dark]_&]:border-purple-900/50 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-purple-100 [html[data-theme=dark]_&]:bg-purple-900/50 text-purple-600 [html[data-theme=dark]_&]:text-purple-300 flex items-center justify-center shadow-xs">
                  <FileCode className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                    {attachment.name}
                  </h3>
                  <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 max-w-md mx-auto mt-1">
                    Archivo de código / texto adjunto a la duda. Descárgalo para examinar la sintaxis y responder al usuario.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2 mx-auto cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar Archivo</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* GENERIC / OFFICE / SPREADSHEET / ZIP PREVIEW */}
        {!isImage && !isPdf && !isTextOrCode && (
          <div className="p-8 text-center rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60 border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/60 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 flex items-center justify-center shadow-xs">
              {isSpreadsheet ? (
                <FileSpreadsheet className="w-8 h-8 text-emerald-500" />
              ) : isArchive ? (
                <FileArchive className="w-8 h-8 text-amber-500" />
              ) : (
                <File className="w-8 h-8" />
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                {attachment.name}
              </h3>
              <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 max-w-md mx-auto mt-1">
                Documento adjunto en formato {badge.label} ({attachment.size}). Descárgalo en tu dispositivo para abrirlo en tu aplicación local y dar una respuesta precisa.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleDownload}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Descargar y Abrir {attachment.name}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer Helper */}
      <div className="px-5 py-3 border-t border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          <FileCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Archivo revisado. Ya puedes proceder a redactar tu respuesta en el hilo.</span>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onReadyToReply) onReadyToReply();
            }}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white [html[data-theme=dark]_&]:bg-white [html[data-theme=dark]_&]:text-slate-900 [html[data-theme=dark]_&]:hover:bg-slate-100 font-bold transition-all cursor-pointer shadow-xs"
          >
            Cerrar e Ir a Responder
          </button>
        </div>
      </div>
    </ModalPortal>
  );
};
