import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Calculator,
  Landmark,
  Leaf,
  Code,
  Globe,
  Palette,
  Dumbbell,
  Music,
  Microscope,
  Atom,
  Compass,
  Flame,
  Sparkles,
  GraduationCap,
  Award,
  Languages,
  FileText,
  Binary,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ModalPortal } from '../common/ModalPortal';

interface CreateSubjectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AVAILABLE_ICONS = [
  { name: 'BookOpen', label: 'Libro / Lengua', icon: BookOpen },
  { name: 'Calculator', label: 'Cálculo / Matemáticas', icon: Calculator },
  { name: 'Landmark', label: 'Historia / Sociales', icon: Landmark },
  { name: 'Leaf', label: 'Biología / Naturales', icon: Leaf },
  { name: 'Code', label: 'Tecnología / Informática', icon: Code },
  { name: 'Globe', label: 'Idiomas / Geografía', icon: Globe },
  { name: 'Microscope', label: 'Química / Ciencias', icon: Microscope },
  { name: 'Atom', label: 'Física', icon: Atom },
  { name: 'Palette', label: 'Artes Visuales', icon: Palette },
  { name: 'Music', label: 'Música & Expresión', icon: Music },
  { name: 'Dumbbell', label: 'Educación Física', icon: Dumbbell },
  { name: 'Compass', label: 'Filosofía / Ética', icon: Compass },
  { name: 'Languages', label: 'Inglés / Lenguas', icon: Languages },
  { name: 'Binary', label: 'Robótica / Sistemas', icon: Binary },
  { name: 'Flame', label: 'Competencias / Emprendimiento', icon: Flame },
  { name: 'GraduationCap', label: 'Cátedra Institucional', icon: GraduationCap },
];

const PRESET_COLORS = [
  { name: 'Azul Real', hex: '#3b82f6', bgClass: 'bg-blue-500' },
  { name: 'Verde Esmeralda', hex: '#10b981', bgClass: 'bg-emerald-500' },
  { name: 'Ámbar Cálido', hex: '#f59e0b', bgClass: 'bg-amber-500' },
  { name: 'Rosa Vibrante', hex: '#ec4899', bgClass: 'bg-pink-500' },
  { name: 'Púrpura', hex: '#8b5cf6', bgClass: 'bg-purple-500' },
  { name: 'Cian Océano', hex: '#06b6d4', bgClass: 'bg-cyan-500' },
  { name: 'Rojo Carmesí', hex: '#f43f5e', bgClass: 'bg-rose-500' },
  { name: 'Añil Profundo', hex: '#6366f1', bgClass: 'bg-indigo-500' },
  { name: 'Verde Azulado', hex: '#14b8a6', bgClass: 'bg-teal-500' },
  { name: 'Naranja Fuego', hex: '#f97316', bgClass: 'bg-orange-500' },
];

export const CreateSubjectModal: React.FC<CreateSubjectModalProps> = ({ isOpen, onClose }) => {
  const { role, currentUser, users, createSubject } = useSchool();

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [teacherName, setTeacherName] = useState(() => {
    if (currentUser?.role === 'teacher') return currentUser.name;
    const defaultTeacher = users.find((u) => u.role === 'teacher')?.name;
    return defaultTeacher || 'Prof. Edaiker Tomás';
  });
  const [customTeacher, setCustomTeacher] = useState('');
  const [useCustomTeacher, setUseCustomTeacher] = useState(false);
  const [gradeLevel, setGradeLevel] = useState('10° Grado - A y B');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#3b82f6');
  const [iconName, setIconName] = useState('BookOpen');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || role === 'student') return null;

  // Auto-generate a clean code suggestion when user types subject name
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    if (!code || code.startsWith('ASG-') || code.length <= 6) {
      const words = val.trim().split(/\s+/);
      let prefix = '';
      if (words.length >= 2) {
        prefix = (words[0].slice(0, 2) + words[1].slice(0, 2)).toUpperCase();
      } else if (words.length === 1 && words[0].length >= 3) {
        prefix = words[0].slice(0, 3).toUpperCase();
      }
      if (prefix) {
        setCode(`${prefix}-101`);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Por favor ingresa el nombre de la asignatura o área.');
      return;
    }
    if (!code.trim()) {
      setError('Por favor asigna un código curricular (ej. MAT-101).');
      return;
    }

    const assignedTeacher = useCustomTeacher ? customTeacher.trim() : teacherName;
    if (!assignedTeacher) {
      setError('Por favor indica el docente responsable del área.');
      return;
    }

    createSubject({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      color,
      iconName,
      teacherName: assignedTeacher,
      grade_level: gradeLevel.trim() || '10° Grado',
      description: description.trim() || `Área académica de ${name.trim()} enfocada en el desarrollo de competencias curriculares.`,
    });

    onClose();
  };

  const teacherOptions = users.filter((u) => u.role === 'teacher' || u.role === 'admin');

  return (
    <ModalPortal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      ariaLabel="Registrar Nueva Asignatura"
    >
      {/* Header with selected color banner */}
      <div
        className="p-5 sm:p-6 text-white relative transition-colors duration-300 shrink-0"
        style={{
          backgroundColor: color,
          backgroundImage: 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(0,0,0,0.2) 100%)',
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-white/20 backdrop-blur-md shadow-inner text-white">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/20 text-[11px] font-semibold text-white tracking-wide uppercase">
                <ShieldCheck className="w-3 h-3" />
                {role === 'admin' ? 'Administración' : role === 'teacher' ? 'Docentes' : 'Plan Curricular'}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold font-['Outfit'] tracking-tight text-white mt-1">
                Registrar Nueva Asignatura
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-black/15 hover:bg-black/30 text-white transition-all"
            title="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs sm:text-sm text-white/90 mt-2 max-w-lg">
          Crea un nuevo módulo de formación académica. Dentro de esta área se publicarán las actividades, talleres y guías correspondientes.
        </p>
      </div>

      {/* Form with clean internal scrolling */}
      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 overflow-y-auto max-h-[calc(85vh-130px)]">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/60 border border-rose-200 [html[data-theme=dark]_&]:border-rose-900 text-rose-700 [html[data-theme=dark]_&]:text-rose-300 text-xs sm:text-sm font-medium flex items-center gap-2">
            <X className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Name & Code */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2 space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider">
              Nombre de la Asignatura / Área <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Matemáticas, Lengua Castellana, Ciencias Sociales..."
              value={name}
              onChange={handleNameChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider">
              Código Curricular <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Ej: MAT-201"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Teacher & Grade Level */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider">
                Docente Responsable <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setUseCustomTeacher(!useCustomTeacher)}
                className="text-[11px] text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 hover:underline font-semibold"
              >
                {useCustomTeacher ? 'Seleccionar de lista' : '+ Ingresar otro nombre'}
              </button>
            </div>
            {useCustomTeacher ? (
              <input
                type="text"
                required
                placeholder="Nombre completo del profesor(a)"
                value={customTeacher}
                onChange={(e) => setCustomTeacher(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            ) : (
              <select
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                {teacherOptions.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} ({t.role === 'admin' ? 'Directivo' : 'Docente'})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider">
              Nivel / Grado
            </label>
            <input
              type="text"
              placeholder="Ej: 10° Grado - Grupos A y B, Bachillerato..."
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider">
            Descripción & Propósito Formativo
          </label>
          <textarea
            rows={2}
            placeholder="Breve reseña sobre los contenidos curriculares, objetivos y competencias del área..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 [html[data-theme=dark]_&]:border-slate-700 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none placeholder:text-slate-400"
          />
        </div>

        {/* Color Palette Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider">
            Color de Identidad del Área
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => setColor(c.hex)}
                className={`w-8 h-8 rounded-full transition-transform flex items-center justify-center border-2 ${
                  color === c.hex
                    ? 'scale-110 border-slate-900 [html[data-theme=dark]_&]:border-white shadow-md'
                    : 'border-white [html[data-theme=dark]_&]:border-slate-800 hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
                title={c.name}
              >
                {color === c.hex && <Check className="w-4 h-4 text-white drop-shadow" />}
              </button>
            ))}
          </div>
        </div>

        {/* Icon Picker */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300 uppercase tracking-wider">
            Icono Representativo
          </label>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {AVAILABLE_ICONS.map((item) => {
              const IconComp = item.icon;
              const isSelected = iconName === item.name;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setIconName(item.name)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all text-center ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/60 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 shadow-xs'
                      : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-800 hover:border-slate-300 text-slate-600 [html[data-theme=dark]_&]:text-slate-400 bg-slate-50/50 [html[data-theme=dark]_&]:bg-slate-800/40'
                  }`}
                  title={item.label}
                >
                  <IconComp className="w-5 h-5 mb-1" />
                  <span className="text-[10px] font-medium truncate w-full">{item.label.split('/')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-300 [html[data-theme=dark]_&]:border-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 font-semibold text-sm hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-all"
          >
            Cancelar
          </button>
          <button
            type="submit"
            id="btn-confirm-create-subject"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md transition-all flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Registrar Asignatura</span>
          </button>
        </div>
      </form>
    </ModalPortal>
  );
};
