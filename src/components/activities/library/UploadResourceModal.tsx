import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  FileText,
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Trash2,
  Paperclip,
  Sparkles,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
} from 'lucide-react';
import { LibraryCategory, LibraryResource } from '../../../types';
import { useSchool } from '../../../context/SchoolContext';
import { ModalPortal } from '../../common/ModalPortal';

interface UploadResourceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UploadResourceModal: React.FC<UploadResourceModalProps> = ({ isOpen, onClose }) => {
  const { subjects, currentUser, addLibraryResource, showToast } = useSchool();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<LibraryCategory>('reading');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || 'sub-mat');
  const [gradeLevel, setGradeLevel] = useState('10° Grado');
  const [tagsInput, setTagsInput] = useState('');
  const [content, setContent] = useState('');
  const [showMoreSettings, setShowMoreSettings] = useState(false);

  // Automated File Reader state
  const [readerStats, setReaderStats] = useState<{
    wordsCount: number;
    charsCount: number;
    fileExt: string;
  } | null>(null);
  const [showContentEditor, setShowContentEditor] = useState(false);

  // Uploaded file states
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size: string;
    type: string;
    dataUrl?: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  // Intelligent text extraction from PDF ArrayBuffer
  const extractReadableTextFromPdf = (buffer: ArrayBuffer): string => {
    try {
      const bytes = new Uint8Array(buffer);
      let binaryStr = '';
      const step = 8192;
      for (let i = 0; i < Math.min(bytes.length, 250000); i += step) {
        binaryStr += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + step)));
      }

      const segments: string[] = [];
      const tjRegex = /\(([^)]+)\)\s*Tj/g;
      let match: RegExpExecArray | null;
      while ((match = tjRegex.exec(binaryStr)) !== null) {
        const clean = match[1].replace(/\\([()\\])/g, '$1').trim();
        if (clean.length > 2 && !clean.includes('Font') && !clean.includes('Obj') && !clean.includes('/')) {
          segments.push(clean);
        }
      }

      if (segments.length > 10) {
        return segments.join(' ');
      }
    } catch {
      // Fallback
    }
    return '';
  };

  const handleFile = async (file: File) => {
    setError('');

    // Format size
    const sizeInMB = file.size / (1024 * 1024);
    const sizeString =
      sizeInMB >= 1 ? `${sizeInMB.toFixed(1)} MB` : `${Math.round(file.size / 1024)} KB`;

    const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
    const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
    const formattedTitle = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);

    // Read file as DataURL for native in-app preview & download
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;

      setSelectedFile({
        name: file.name,
        size: sizeString,
        type: file.type || 'application/octet-stream',
        dataUrl,
      });

      // Auto-prepopulate Title & Description if empty
      if (!title) {
        setTitle(formattedTitle);
      }
      if (!description) {
        setDescription(
          `Documento oficial adjuntado para lectura, retroalimentación y desarrollo académico (${file.name}).`
        );
      }

      // Automated File Reader: Extract text content so user doesn't have to write anything manually
      let extracted = '';

      if (
        file.type.startsWith('text/') ||
        ['txt', 'md', 'markdown', 'json', 'csv', 'tsv', 'html', 'xml', 'log', 'js', 'ts', 'py'].includes(fileExt)
      ) {
        try {
          extracted = await file.text();
        } catch {
          extracted = '';
        }
      } else if (fileExt === 'pdf' || file.type === 'application/pdf') {
        try {
          const buffer = await file.arrayBuffer();
          const parsed = extractReadableTextFromPdf(buffer);
          if (parsed && parsed.length > 50) {
            extracted = `# ${formattedTitle}\n\n**Archivo:** \`${file.name}\` (${sizeString})\n\n---\n\n## Contenido Extraído del Documento\n\n${parsed}`;
          } else {
            extracted = `# ${formattedTitle}\n\n**Documento PDF Adjunto:** \`${file.name}\` (${sizeString})\n\n> 💡 **Lector de Archivos Activo:** Este documento se visualiza directamente en la app a través del **Visor PDF Integrado** o mediante descarga a tu dispositivo.\n\n### Propósito Académico\nMaterial educativo publicado para lectura crítica, estudio autónomo y retroalimentación en el aula.`;
          }
        } catch {
          extracted = `# ${formattedTitle}\n\n**Archivo:** \`${file.name}\` (${sizeString})\n\nListo para lectura directa en pantalla o descarga local.`;
        }
      } else if (['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'].includes(fileExt)) {
        extracted = `# ${formattedTitle}\n\n**Archivo Digital:** \`${file.name}\` (${sizeString})\n\n> 📑 **Documento de Trabajo Escolar:** Archivo adjunto disponible para visualización, consulta pedagógica y descarga en tu equipo.`;
      } else if (file.type.startsWith('image/')) {
        extracted = `# ${formattedTitle}\n\n**Imagen / Esquema Pedagógico:** \`${file.name}\` (${sizeString})\n\nIlustración o diagrama de consulta para el seguimiento de la materia.`;
      }

      if (extracted) {
        setContent(extracted);
        const words = extracted.trim().split(/\s+/).filter(Boolean).length;
        setReaderStats({
          wordsCount: words,
          charsCount: extracted.length,
          fileExt: fileExt.toUpperCase() || 'FILE',
        });
        showToast(`⚡ ¡Lector de archivos!: Se extrajeron ${words} palabras de "${file.name}".`, 'success');
      }
    };

    reader.onerror = () => {
      setError('Error al leer el archivo. Intenta con otro archivo.');
    };

    reader.readAsDataURL(file);
  };

  const loadSampleTemplate = (type: 'reading' | 'feedback' | 'project') => {
    if (type === 'reading') {
      setTitle('Guía de Comprensión y Análisis Literario');
      setDescription('Dossier institucional para el análisis temático, contexto sociohistórico y figuras retóricas de la lectura.');
      setCategory('reading');
      setContent(
        `# Guía de Comprensión y Análisis Literario\n**Asignatura:** Lengua y Literatura\n**Nivel:** 10° Grado\n\n---\n\n## 1. Objetivos de Aprendizaje\n* Analizar la estructura narrativa y el desarrollo de personajes.\n* Identificar el subtexto social y político de la obra.\n* Elaborar argumentos fundamentados en el texto original.\n\n## 2. Preguntas Guía para la Lectura\n1. ¿Cuál es el conflicto central que motiva las decisiones de los personajes?\n2. ¿Cómo influye el entorno geográfico en el desenlace de la historia?\n3. Comenta la cita: *"El destino se construye con cada decisión silenciada."*\n\n## 3. Entregables\nRedacta una reflexión crítica de 400 palabras en tu cuaderno de notas o súbela al módulo de tareas.`
      );
      setReaderStats({ wordsCount: 110, charsCount: 720, fileExt: 'DOC' });
      showToast('Plantilla de lectura cargada en el lector.', 'info');
    } else if (type === 'feedback') {
      setTitle('Solucionario y Matriz de Evaluación: Taller de Geometría');
      setDescription('Pauta oficial de corrección con procedimientos paso a paso, errores comunes y puntajes asignados.');
      setCategory('feedback');
      setContent(
        `# Solucionario y Matriz de Evaluación\n**Asignatura:** Matemáticas\n**Tema:** Teorema de Pitágoras y Geometría en el Espacio\n\n---\n\n### Pregunta 1: Triángulos Rectángulos\n* **Cálculo:** $a^2 + b^2 = c^2$\n* **Procedimiento:** $6^2 + 8^2 = 36 + 64 = 100 \\implies c = 10\\text{ cm}$.\n* **Criterio de Evaluación:** 2 pts por planteamiento, 2 pts por despeje, 1 pto por unidades.\n\n### Errores Comunes Identificados\n* Olvidar colocar las unidades métricas en la respuesta final.\n* Confundir los catetos con la hipotenusa.`
      );
      setReaderStats({ wordsCount: 75, charsCount: 510, fileExt: 'FEEDBACK' });
      showToast('Plantilla de retroalimentación cargada.', 'info');
    } else {
      setTitle('Manual y Rúbrica: Proyecto de Investigación Científica');
      setDescription('Lineamientos para el desarrollo del trabajo a largo plazo: etapas, bitácoras y presentación final.');
      setCategory('long_term_project');
      setContent(
        `# Manual Institucional de Proyecto Anual\n**Materia:** Ciencias Naturales & Física\n**Modalidad:** Proyecto a Largo Plazo\n\n---\n\n### Cronograma de Avance\n* **Semana 4:** Planteamiento del problema e hipótesis.\n* **Semana 8:** Marco teórico y diseño experimental.\n* **Semana 12:** Recolección de datos y gráficas estadísticas.\n* **Semana 16:** Conclusiones y defensa oral en panel docente.\n\n### Normas de Citación\nUtilizar formato APA 7ma edición para todas las referencias bibliográficas.`
      );
      setReaderStats({ wordsCount: 82, charsCount: 540, fileExt: 'PROYECTO' });
      showToast('Plantilla de proyecto anual cargada.', 'info');
    }
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setError('Por favor indica un título o nombre para el recurso.');
      return;
    }

    const finalDescription =
      description.trim() ||
      `Material pedagógico oficial de ${
        subjects.find((s) => s.id === subjectId)?.name || 'la materia'
      } asignado a ${gradeLevel}.`;

    if (!selectedFile && !content.trim()) {
      setError('Debes adjuntar un archivo o seleccionar una plantilla de lectura.');
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const fileName = selectedFile?.name || `${title.replace(/\s+/g, '_')}.pdf`;
    const fileSize = selectedFile?.size || '450 KB';
    const fileType = selectedFile?.type || 'application/pdf';

    addLibraryResource({
      title: title.trim(),
      description: finalDescription,
      category,
      subject_id: subjectId,
      grade_level: gradeLevel,
      author_id: currentUser?.id || 'prof-1',
      author_name: currentUser?.name || 'Profesor Titular',
      author_role: currentUser?.role || 'teacher',
      file_name: fileName,
      file_size: fileSize,
      file_type: fileType,
      file_url: selectedFile?.dataUrl,
      content: content.trim() || undefined,
      tags: tags.length > 0 ? tags : ['Biblioteca Escolar', 'Material de Apoyo'],
      featured: false,
    });

    onClose();
  };

  return (
    <ModalPortal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      ariaLabel="Subir Archivo a la Biblioteca Escolar"
    >
      {/* Header */}
      <header className="px-5 sm:px-6 py-3.5 border-b border-slate-200 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between bg-slate-50 [html[data-theme=dark]_&]:bg-[#0b1322] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Upload className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                Subir Archivo a la Biblioteca Escolar
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                Lecturas, retroalimentación y guías con lector automático incorporado.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 [html[data-theme=dark]_&]:hover:text-slate-200 hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 custom-scrollbar">
          {error && (
            <div className="p-3 rounded-2xl bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/50 border border-rose-200 [html[data-theme=dark]_&]:border-rose-900 text-xs text-rose-700 [html[data-theme=dark]_&]:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Nombre / Título */}
          <div>
            <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider mb-1.5">
              Nombre / Título del Archivo *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Guía de Lectura Crítica: Cien Años de Soledad"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 [html[data-theme=dark]_&]:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          {/* Asignatura y Grado */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider mb-1.5">
                Asignatura / Materia *
              </label>
              <select
                aria-label="Asignatura asignada al recurso"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-xs font-semibold text-slate-900 [html[data-theme=dark]_&]:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider mb-1.5">
                Grado / Nivel Escolar *
              </label>
              <input
                type="text"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                placeholder="Ej. 10° Grado, 11° Bachillerato"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-xs text-slate-900 [html[data-theme=dark]_&]:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Archivo Digital a Subir */}
          <div>
            <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider mb-2">
              Archivo Digital a Subir (PDF, Word, Guía, Presentación)
            </label>

            {!selectedFile ? (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-4 sm:p-5 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-indigo-600 bg-indigo-50/50 [html[data-theme=dark]_&]:bg-indigo-950/40'
                    : 'border-slate-300 [html[data-theme=dark]_&]:border-slate-700 hover:border-indigo-400 bg-slate-50/50 [html[data-theme=dark]_&]:bg-slate-900/30'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={onFileInputChange}
                  className="hidden"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.md,.png,.jpg,.jpeg"
                />
                <div className="w-10 h-10 mx-auto rounded-xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/70 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 flex items-center justify-center mb-2 shadow-2xs">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-xs sm:text-sm font-semibold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                  Arrastra tu archivo aquí, o{' '}
                  <span className="text-indigo-600 underline">haz clic para examinar</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  El lector procesará el archivo automáticamente para que no tengas que escribirlo a mano.
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-indigo-50/60 [html[data-theme=dark]_&]:bg-indigo-950/40 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-900/60 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-100 truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-[11px] text-indigo-600 font-mono font-medium">
                      {selectedFile.size} • {selectedFile.type}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setReaderStats(null);
                  }}
                  className="p-2 rounded-xl text-rose-500 hover:bg-rose-100/60 [html[data-theme=dark]_&]:hover:bg-rose-950/60 transition-colors"
                  title="Quitar archivo"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Mini Módulo Colapsable: Más ajustes */}
          <div className="rounded-2xl border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800 overflow-hidden bg-slate-50/60 [html[data-theme=dark]_&]:bg-slate-900/40 transition-all">
            <button
              type="button"
              onClick={() => setShowMoreSettings((prev) => !prev)}
              className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-100/70 [html[data-theme=dark]_&]:hover:bg-slate-800/60 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
                    Más ajustes
                  </span>
                  <p className="text-[10px] text-slate-500">
                    Categoría, descripción, instrucciones, contenido del lector y etiquetas
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-indigo-600 font-semibold">
                <span className="text-[11px]">{showMoreSettings ? 'Ocultar' : 'Configurar'}</span>
                {showMoreSettings ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {showMoreSettings && (
              <div className="p-4 pt-3 space-y-4 border-t border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 bg-white [html[data-theme=dark]_&]:bg-slate-900/60 animate-fadeIn">
                {/* Module Category Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider mb-2">
                    Tipo de Módulo en Biblioteca
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setCategory('reading')}
                      className={`p-3 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                        category === 'reading'
                          ? 'border-blue-500 bg-blue-50/70 [html[data-theme=dark]_&]:bg-blue-950/40 shadow-xs ring-1 ring-blue-500'
                          : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-600 flex items-center justify-center shrink-0">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                          📖 Lectura y Material
                        </h4>
                        <p className="text-[10px] text-slate-500 leading-snug mt-0.5">
                          Libros de texto, antologías y dossiers de lectura crítica.
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCategory('feedback')}
                      className={`p-3 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                        category === 'feedback'
                          ? 'border-emerald-500 bg-emerald-50/70 [html[data-theme=dark]_&]:bg-emerald-950/40 shadow-xs ring-1 ring-emerald-500'
                          : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                          🎯 Retroalimentación
                        </h4>
                        <p className="text-[10px] text-slate-500 leading-snug mt-0.5">
                          Solucionarios comentados, guías de corrección y matrices.
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCategory('long_term_project')}
                      className={`p-3 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                        category === 'long_term_project'
                          ? 'border-purple-500 bg-purple-50/70 [html[data-theme=dark]_&]:bg-purple-950/40 shadow-xs ring-1 ring-purple-500'
                          : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-purple-500/15 text-purple-600 flex items-center justify-center shrink-0">
                        <Paperclip className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                          🏗️ Trabajos a Largo Plazo
                        </h4>
                        <p className="text-[10px] text-slate-500 leading-snug mt-0.5">
                          Proyectos anuales, monografías, tesis y bitácoras continuas.
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCategory('study_guide')}
                      className={`p-3 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                        category === 'study_guide'
                          ? 'border-amber-500 bg-amber-50/70 [html[data-theme=dark]_&]:bg-amber-950/40 shadow-xs ring-1 ring-amber-500'
                          : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                          📑 Guía Metodológica
                        </h4>
                        <p className="text-[10px] text-slate-500 leading-snug mt-0.5">
                          Formularios, normas de presentación y fichas de apoyo.
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Quick Preset Template Bar */}
                <div className="p-3 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/80 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                      Cargar Plantilla Rápida
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => loadSampleTemplate('reading')}
                      className="px-2.5 py-1 rounded-xl bg-blue-50 [html[data-theme=dark]_&]:bg-blue-950/60 text-blue-700 [html[data-theme=dark]_&]:text-blue-300 border border-blue-200/80 [html[data-theme=dark]_&]:border-blue-800 text-[11px] font-semibold hover:bg-blue-100 transition-all"
                    >
                      📖 Lectura Crítica
                    </button>
                    <button
                      type="button"
                      onClick={() => loadSampleTemplate('feedback')}
                      className="px-2.5 py-1 rounded-xl bg-emerald-50 [html[data-theme=dark]_&]:bg-emerald-950/60 text-emerald-700 [html[data-theme=dark]_&]:text-emerald-300 border border-emerald-200/80 [html[data-theme=dark]_&]:border-emerald-800 text-[11px] font-semibold hover:bg-emerald-100 transition-all"
                    >
                      🎯 Solucionario
                    </button>
                    <button
                      type="button"
                      onClick={() => loadSampleTemplate('project')}
                      className="px-2.5 py-1 rounded-xl bg-purple-50 [html[data-theme=dark]_&]:bg-purple-950/60 text-purple-700 [html[data-theme=dark]_&]:text-purple-300 border border-purple-200/80 [html[data-theme=dark]_&]:border-purple-800 text-[11px] font-semibold hover:bg-purple-100 transition-all"
                    >
                      🏗️ Pauta Proyecto
                    </button>
                  </div>
                </div>

                {/* Descripción Pedagógica y Propósito */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider mb-1.5">
                    Descripción Pedagógica / Instrucciones para Alumnos
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Explica a los alumnos para qué sirve este archivo..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-xs sm:text-sm text-slate-900 [html[data-theme=dark]_&]:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 leading-relaxed"
                  />
                </div>

                {/* Automated File Reader Feedback Box */}
                {readerStats && (
                  <div className="p-3 rounded-2xl bg-emerald-50/80 [html[data-theme=dark]_&]:bg-emerald-950/40 border border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-emerald-800 [html[data-theme=dark]_&]:text-emerald-300 font-bold text-xs">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                        <span>Texto extraído automáticamente</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowContentEditor((prev) => !prev)}
                        className="text-[11px] font-semibold text-emerald-700 [html[data-theme=dark]_&]:text-emerald-400 hover:underline flex items-center gap-1"
                      >
                        <span>{showContentEditor ? 'Ocultar editor' : 'Editar texto'}</span>
                        {showContentEditor ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <p className="text-[11px] text-emerald-700/90 [html[data-theme=dark]_&]:text-emerald-400/90">
                      {readerStats.wordsCount} palabras ({readerStats.charsCount} caracteres) procesadas para lectura in-app.
                    </p>
                  </div>
                )}

                {/* Optional Formatted Content Editor */}
                {(!selectedFile || showContentEditor) && (
                  <div className="space-y-1.5 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider">
                        Contenido Textual del Lector (Soporta Markdown)
                      </label>
                      <span className="text-[10px] text-slate-400">Extraído automáticamente o editable</span>
                    </div>
                    <textarea
                      rows={4}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="# Título del recurso&#10;&#10;Escribe o edita el texto para que los alumnos lo lean directamente..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-xs font-mono text-slate-900 [html[data-theme=dark]_&]:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}

                {/* Tags */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider mb-1.5">
                    Etiquetas (separadas por coma)
                  </label>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="Ej: Lectura, Segundo Bimestre, Tesis, Rúbrica"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-800 text-xs text-slate-900 [html[data-theme=dark]_&]:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            )}
          </div>
        </form>

        {/* Footer actions */}
        <footer className="px-5 sm:px-6 py-3.5 border-t border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50 [html[data-theme=dark]_&]:bg-[#0b1322] flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:bg-slate-200 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-all flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            <span>Publicar en la Biblioteca</span>
          </button>
        </footer>
    </ModalPortal>
  );
};
