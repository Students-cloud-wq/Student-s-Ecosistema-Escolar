import React, { useState } from 'react';
import {
  X,
  UserPlus,
  Mail,
  Lock,
  User,
  Shield,
  GraduationCap,
  Sparkles,
  BookOpen,
  Check,
  Hash,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UserAccount, UserRole } from '../../types';
import { ModalPortal } from '../common/ModalPortal';

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  userToEdit?: UserAccount | null;
}

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
];

export const CreateUserModal: React.FC<CreateUserModalProps> = ({
  isOpen,
  onClose,
  userToEdit,
}) => {
  const { registerUser, updateUser, currentUser, role: activeRole, users } = useSchool();
  // Directivo permission requires both admin credentials and active admin operational view
  const isDirectivo = currentUser?.role === 'admin' && activeRole === 'admin';
  const isEditing = !!userToEdit;

  const [name, setName] = useState(userToEdit?.name || '');
  const [email, setEmail] = useState(userToEdit?.email || '');
  const [identificationNumber, setIdentificationNumber] = useState(userToEdit?.identification_number || '');
  const [password, setPassword] = useState(userToEdit?.password || '');
  const [role, setRole] = useState<UserRole>(userToEdit?.role || 'student');
  const [gradeLevel, setGradeLevel] = useState(userToEdit?.grade_level || '10° Grado - Grupo A');
  const [specialty, setSpecialty] = useState(userToEdit?.specialty || 'Ciencias Naturales');
  const [avatar, setAvatar] = useState(userToEdit?.avatar || AVATAR_PRESETS[0]);
  const [error, setError] = useState<string | null>(null);

  // Synchronize initial state when modal opens or userToEdit changes
  React.useEffect(() => {
    if (userToEdit) {
      setName(userToEdit.name);
      setEmail(userToEdit.email && !userToEdit.email.endsWith('@estudiante.edu') ? userToEdit.email : '');
      setIdentificationNumber(userToEdit.identification_number || '');
      setPassword(userToEdit.password || '');
      // Never allow a teacher to have role admin selected
      setRole(!isDirectivo && userToEdit.role === 'admin' ? 'student' : userToEdit.role);
      setGradeLevel(userToEdit.grade_level || '10° Grado - Grupo A');
      setSpecialty(userToEdit.specialty || 'Ciencias y Humanidades');
      setAvatar(userToEdit.avatar);
    } else {
      setName('');
      setEmail('');
      setIdentificationNumber('');
      setPassword('');
      setRole('student');
      setGradeLevel('10° Grado - Grupo A');
      setSpecialty('Ciencias y Humanidades');
      setAvatar(AVATAR_PRESETS[3]);
    }
    setError(null);
  }, [userToEdit, isOpen, isDirectivo]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('El nombre completo es obligatorio.');
      return;
    }

    // Role-specific credential validation:
    // For students: email is NOT required! A series of numbers (identification) is required.
    let cleanNumericId: string | undefined = undefined;
    if (role === 'student') {
      const cleanId = identificationNumber.trim().replace(/\s+/g, '');
      if (!cleanId) {
        setError('El número de identificación del estudiante es obligatorio (serie de números).');
        return;
      }
      if (!/^\d{4,15}$/.test(cleanId)) {
        setError('La identificación debe ser una serie de números (solo dígitos, de 4 a 15 números, sin letras ni símbolos).');
        return;
      }
      const duplicateId = users.find(
        (u) => u.id !== userToEdit?.id && u.identification_number === cleanId
      );
      if (duplicateId) {
        setError(`Ya existe un estudiante registrado con el número de identificación ${cleanId}.`);
        return;
      }

      // If an optional email is provided, validate format
      if (email.trim() && !email.includes('@')) {
        setError('Si ingresas un correo electrónico opcional, debe contener "@" y un dominio válido.');
        return;
      }
      cleanNumericId = cleanId;
    } else {
      // Teachers and Admins require institutional email
      if (!email.trim() || !email.includes('@')) {
        setError('Ingresa un correo electrónico institucional válido con "@".');
        return;
      }
    }

    if (!password.trim()) {
      setError('Debes especificar una contraseña de acceso.');
      return;
    }

    // Security check: Only directivos can create or assign admin accounts
    if (role === 'admin' && !isDirectivo) {
      setError('Bloqueado para profesores: Únicamente el personal directivo puede registrar o autorizar directivos.');
      return;
    }

    const finalEmail =
      role === 'student'
        ? (email.trim() ? email.trim().toLowerCase() : `${cleanNumericId}@estudiante.edu`)
        : email.trim().toLowerCase();

    if (isEditing && userToEdit) {
      if (userToEdit.role === 'admin' && !isDirectivo) {
        setError('No tienes permisos para modificar cuentas de administradores o directivos.');
        return;
      }

      updateUser(userToEdit.id, {
        name: name.trim(),
        email: finalEmail,
        identification_number: cleanNumericId,
        password: password.trim(),
        role,
        avatar,
        grade_level: role === 'student' ? gradeLevel : undefined,
        specialty: role === 'teacher' || role === 'admin' ? specialty : undefined,
      });
      onClose();
    } else {
      const result = registerUser({
        name: name.trim(),
        email: finalEmail,
        identification_number: cleanNumericId,
        password: password.trim(),
        role,
        avatar,
        grade_level: role === 'student' ? gradeLevel : undefined,
        specialty: role === 'teacher' || role === 'admin' ? specialty : undefined,
        status: 'active',
      });

      if (result.success) {
        onClose();
      } else {
        setError(result.message || 'Error al registrar el usuario');
      }
    }
  };

  return (
    <ModalPortal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-lg"
      ariaLabel={isEditing ? 'Editar Usuario' : 'Registrar Nuevo Usuario'}
    >
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h2 id="user-modal-title" className="text-base sm:text-lg font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
              {isEditing ? 'Editar Usuario' : 'Registrar Nuevo Usuario'}
            </h2>
            <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
              {isEditing
                ? 'Modifica los datos del usuario en el ecosistema'
                : isDirectivo
                ? 'Crea una cuenta para estudiante, docente o administrador'
                : 'Crea una cuenta para estudiante o docente'}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-xl text-slate-400 hover:text-slate-700 [html[data-theme=dark]_&]:hover:text-white hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors shrink-0"
          aria-label="Cerrar ventana modal"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Form Body */}
      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/40 border border-rose-200 [html[data-theme=dark]_&]:border-rose-900/60 text-rose-700 [html[data-theme=dark]_&]:text-rose-300 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Role Selection Tabs */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
                Tipo de Rol en la Plataforma
              </label>
              {!isDirectivo && (
                <span className="text-[11px] font-semibold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 flex items-center gap-1">
                  <Shield className="w-3 h-3 text-indigo-500" />
                  <span>Permiso Docente</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setRole('student')}
                className={`py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                  role === 'student'
                    ? 'bg-emerald-50 [html[data-theme=dark]_&]:bg-emerald-950/60 border-emerald-500 text-emerald-700 [html[data-theme=dark]_&]:text-emerald-300 shadow-xs'
                    : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-50 [html[data-theme=dark]_&]:hover:bg-slate-800/50'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>Estudiante</span>
              </button>

              <button
                type="button"
                onClick={() => setRole('teacher')}
                className={`py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                  role === 'teacher'
                    ? 'bg-blue-50 [html[data-theme=dark]_&]:bg-blue-950/60 border-blue-500 text-blue-700 [html[data-theme=dark]_&]:text-blue-300 shadow-xs'
                    : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-50 [html[data-theme=dark]_&]:hover:bg-slate-800/50'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Docente</span>
              </button>

              {isDirectivo ? (
                <button
                  type="button"
                  onClick={() => setRole('admin')}
                  className={`py-2.5 px-3 rounded-2xl text-xs font-bold border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    role === 'admin'
                      ? 'bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/60 border-indigo-500 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 shadow-xs'
                      : 'border-slate-200 [html[data-theme=dark]_&]:border-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:bg-slate-50 [html[data-theme=dark]_&]:hover:bg-slate-800/50'
                  }`}
                >
                  <Shield className="w-4 h-4" />
                  <span>Directivo</span>
                </button>
              ) : (
                <div
                  className="py-2.5 px-3 rounded-2xl text-xs font-bold border border-dashed border-amber-300/80 [html[data-theme=dark]_&]:border-amber-800/80 text-amber-700 [html[data-theme=dark]_&]:text-amber-400 flex flex-col items-center justify-center gap-1 cursor-not-allowed select-none bg-amber-50/50 [html[data-theme=dark]_&]:bg-amber-950/20"
                  title="Bloqueado para profesores: Únicamente el personal directivo puede registrar directivos"
                >
                  <div className="flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-amber-600 [html[data-theme=dark]_&]:text-amber-400" />
                    <span className="text-[11px]">Directivo</span>
                  </div>
                  <span className="text-[9px] font-extrabold text-amber-600/90 [html[data-theme=dark]_&]:text-amber-400/90 uppercase tracking-wide">
                    Bloqueado
                  </span>
                </div>
              )}
            </div>

            {/* Informative notice for teachers */}
            {!isDirectivo && (
              <div className="mt-2 p-3 rounded-2xl bg-amber-50/70 [html[data-theme=dark]_&]:bg-amber-950/30 border border-amber-200/80 [html[data-theme=dark]_&]:border-amber-900/50 flex items-start gap-2.5 text-xs text-amber-900 [html[data-theme=dark]_&]:text-amber-200">
                <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 [html[data-theme=dark]_&]:text-amber-400" />
                <p>
                  <strong>Registro de Directivos Bloqueado:</strong> Como profesor puedes registrar únicamente nuevos <strong>Estudiantes</strong> y <strong>Docentes</strong>. La creación de cuentas con rango directivo está bloqueada para profesores y reservada exclusivamente para directivos.
                </p>
              </div>
            )}
          </div>

          {/* Full Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="user-fullname"
              className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300"
            >
              Nombre Completo
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="user-fullname"
                type="text"
                required
                placeholder="ej. María Fernanda Restrepo"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/80 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Credential Field: Identification Number for Students (No email required), Email for Staff */}
          {role === 'student' ? (
            <div className="space-y-3 p-4 rounded-2xl bg-indigo-50/50 [html[data-theme=dark]_&]:bg-indigo-950/20 border border-indigo-100 [html[data-theme=dark]_&]:border-indigo-900/50">
              {/* Student Identification Number */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="user-id-number"
                    className="block text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200"
                  >
                    Número de Identificación del Estudiante
                  </label>
                  <span className="text-[10px] font-bold text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 bg-indigo-100/80 [html[data-theme=dark]_&]:bg-indigo-900/60 px-2 py-0.5 rounded-full">
                    Solo serie de números
                  </span>
                </div>
                <div className="relative">
                  <Hash className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
                  <input
                    id="user-id-number"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    required
                    placeholder="ej. 1025894123"
                    value={identificationNumber}
                    onChange={(e) => {
                      const onlyNums = e.target.value.replace(/\D/g, '');
                      setIdentificationNumber(onlyNums);
                    }}
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-slate-900 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                  />
                </div>
                <div className="flex items-start gap-2 pt-1 text-[11px] text-indigo-950 [html[data-theme=dark]_&]:text-indigo-200/90 leading-relaxed">
                  <span className="font-bold text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400">✓ Sin correo obligatorio:</span>
                  <span>Esta serie de números es la credencial principal del estudiante (TI / Cédula / Matrícula) y le servirá para iniciar sesión.</span>
                </div>
              </div>

              {/* Optional Email field for students */}
              <div className="space-y-1 pt-1 border-t border-indigo-100/80 [html[data-theme=dark]_&]:border-indigo-900/40">
                <label
                  htmlFor="user-student-email-optional"
                  className="block text-[11px] font-semibold text-slate-500 [html[data-theme=dark]_&]:text-slate-400"
                >
                  Correo Electrónico (Opcional - No requerido)
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="user-student-email-optional"
                    type="email"
                    placeholder="Opcional: estudiante@correo.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-slate-900 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Institutional Email for Teachers and Admins */
            <div className="space-y-1.5">
              <label
                htmlFor="user-email"
                className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300"
              >
                Correo Electrónico Institucional
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="user-email"
                  type="email"
                  required
                  placeholder={role === 'admin' ? 'directivo@institucion.edu' : 'profesor@institucion.edu'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/80 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}

          {/* Password */}
          <div className="space-y-1.5">
            <label
              htmlFor="user-password"
              className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300"
            >
              Contraseña de Acceso
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="user-password"
                type="text"
                required
                placeholder="Contraseña de acceso"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/80 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Conditional: Grade Level for Students */}
          {role === 'student' && (
            <div className="space-y-1.5">
              <label
                htmlFor="user-grade-level"
                className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300"
              >
                Grado / Grupo
              </label>
              <select
                id="user-grade-level"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/80 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="9° Grado - Grupo A">9° Grado - Grupo A</option>
                <option value="10° Grado - Grupo A">10° Grado - Grupo A</option>
                <option value="10° Grado - Grupo B">10° Grado - Grupo B</option>
                <option value="11° Grado - Grupo A">11° Grado - Grupo A</option>
                <option value="11° Grado - Grupo B">11° Grado - Grupo B</option>
              </select>
            </div>
          )}

          {/* Conditional: Specialty for Teacher or Admin */}
          {(role === 'teacher' || role === 'admin') && (
            <div className="space-y-1.5">
              <label
                htmlFor="user-specialty"
                className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300"
              >
                {role === 'teacher' ? 'Área o Materia Principal' : 'Cargo / Especialidad'}
              </label>
              <input
                id="user-specialty"
                type="text"
                placeholder={role === 'teacher' ? 'ej. Matemáticas y Física' : 'ej. Coordinación Académica'}
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/80 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          {/* Avatar Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 [html[data-theme=dark]_&]:text-slate-300">
              Avatar / Foto de Perfil
            </label>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
              {AVATAR_PRESETS.map((av, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAvatar(av)}
                  className={`relative shrink-0 rounded-2xl overflow-hidden border-2 transition-all ${
                    avatar === av
                      ? 'border-indigo-600 scale-105 shadow-md'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={av} alt="Avatar opción" className="w-10 h-10 object-cover" />
                  {avatar === av && (
                    <div className="absolute inset-0 bg-indigo-600/30 flex items-center justify-center">
                      <Check className="w-4 h-4 text-white" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-2xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 text-xs font-bold hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md hover:shadow-indigo-500/20 active:scale-[0.98] transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{isEditing ? 'Guardar Cambios' : 'Registrar Usuario'}</span>
            </button>
          </div>
        </form>
    </ModalPortal>
  );
};
