import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Shield,
  GraduationCap,
  BookOpen,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Edit2,
  Trash2,
  Power,
  Key,
  Sparkles,
  Mail,
  UserCheck,
  Lock,
  ShieldAlert,
  Hash,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { UserAccount, UserRole } from '../../types';
import { CreateUserModal } from './CreateUserModal';
import { DeleteUserModal } from './DeleteUserModal';

export const UsersManagementView: React.FC = () => {
  const {
    users,
    currentUser,
    role,
    deleteUser,
    toggleUserStatus,
    showToast,
  } = useSchool();

  // Active directivo status requires admin credentials AND active admin operational mode
  const isDirectivo = currentUser?.role === 'admin' && role === 'admin';
  const isTeacher = (role === 'teacher' || currentUser?.role === 'teacher') && !isDirectivo;
  const isStudent = (role === 'student' && currentUser?.role === 'student') || (!isDirectivo && !isTeacher);

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<UserAccount | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserAccount | null>(null);

  // If a student somehow attempts to access, show clear restriction card
  if (isStudent) {
    return (
      <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-3xl p-8 sm:p-12 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs max-w-lg mx-auto text-center space-y-4 my-8 animate-fadeIn">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-50 [html[data-theme=dark]_&]:bg-amber-950/50 border border-amber-200 [html[data-theme=dark]_&]:border-amber-800 flex items-center justify-center text-amber-600 [html[data-theme=dark]_&]:text-amber-400">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
          Acceso Restringido a Estudiantes
        </h2>
        <p className="text-sm text-slate-600 [html[data-theme=dark]_&]:text-slate-400 leading-relaxed">
          Los estudiantes no cuentan con permisos para registrar ni modificar cuentas de usuarios en la plataforma. Esta función está reservada para profesores y directivos.
        </p>
      </div>
    );
  }

  // Filtered users list
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.identification_number && u.identification_number.includes(searchTerm)) ||
      (u.grade_level && u.grade_level.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (u.specialty && u.specialty.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  const totalUsers = users.length;
  const adminCount = users.filter((u) => u.role === 'admin').length;
  const teacherCount = users.filter((u) => u.role === 'teacher').length;
  const studentCount = users.filter((u) => u.role === 'student').length;

  const handleOpenCreate = () => {
    setUserToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (user: UserAccount) => {
    if (user.role === 'admin' && !isDirectivo) {
      showToast('Únicamente los directivos pueden editar cuentas directivas.', 'error');
      return;
    }
    setUserToEdit(user);
    setIsModalOpen(true);
  };

  const handleDelete = (user: UserAccount) => {
    if (user.role === 'admin' && !isDirectivo) {
      showToast('Únicamente los directivos pueden eliminar cuentas directivas.', 'error');
      return;
    }
    if (user.email === 'jtorrealba2608@gmail.com' || user.id === 'user-admin-1') {
      showToast('No se puede eliminar la cuenta del Administrador Principal.', 'error');
      return;
    }
    // Open in-app confirmation modal (bypasses browser confirm iframe restrictions)
    setUserToDelete(user);
  };

  const handleConfirmDelete = (user: UserAccount) => {
    deleteUser(user.id);
    setUserToDelete(null);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-3xl p-6 sm:p-8 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs transition-colors">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ${
              isDirectivo
                ? 'bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/70 border border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800 text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300'
                : 'bg-blue-50 [html[data-theme=dark]_&]:bg-blue-950/70 border border-blue-200 [html[data-theme=dark]_&]:border-blue-800 text-blue-700 [html[data-theme=dark]_&]:text-blue-300'
            }`}>
              {isDirectivo ? <Shield className="w-3.5 h-3.5" /> : <GraduationCap className="w-3.5 h-3.5" />}
              <span>{isDirectivo ? 'Módulo de Administración & Control Directivo' : 'Módulo de Registro Institucional (Docente)'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight">
              {isDirectivo ? 'Gestión de Usuarios' : 'Registro de Usuarios'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 [html[data-theme=dark]_&]:text-slate-400">
              {isDirectivo
                ? 'Registra, supervisa y administra cuentas de docentes, estudiantes y administradores en la plataforma.'
                : 'Registra y consulta las cuentas de estudiantes y docentes. El registro y control de directivos está reservado para la directiva institucional.'}
            </p>
          </div>

          <button
            onClick={handleOpenCreate}
            className="self-start md:self-auto px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md hover:shadow-indigo-500/25 active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Registrar Usuario</span>
          </button>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 mt-6 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
          <div className="p-3.5 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/50 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800">
            <span className="text-[11px] font-bold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 block">
              Total Usuarios
            </span>
            <span className="text-xl sm:text-2xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white">
              {totalUsers}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-indigo-50/60 [html[data-theme=dark]_&]:bg-indigo-950/40 border border-indigo-100 [html[data-theme=dark]_&]:border-indigo-900/60">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 block">
                Directivos
              </span>
              {!isDirectivo && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-200/60 [html[data-theme=dark]_&]:bg-indigo-900/80 text-indigo-800 [html[data-theme=dark]_&]:text-indigo-300 flex items-center gap-0.5">
                  <Lock className="w-2.5 h-2.5" /> Protegido
                </span>
              )}
            </div>
            <span className="text-xl sm:text-2xl font-extrabold text-indigo-900 [html[data-theme=dark]_&]:text-indigo-200">
              {adminCount}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-blue-50/60 [html[data-theme=dark]_&]:bg-blue-950/40 border border-blue-100 [html[data-theme=dark]_&]:border-blue-900/60">
            <span className="text-[11px] font-bold text-blue-700 [html[data-theme=dark]_&]:text-blue-300 block">
              Docentes Activos
            </span>
            <span className="text-xl sm:text-2xl font-extrabold text-blue-900 [html[data-theme=dark]_&]:text-blue-200">
              {teacherCount}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-emerald-50/60 [html[data-theme=dark]_&]:bg-emerald-950/40 border border-emerald-100 [html[data-theme=dark]_&]:border-emerald-900/60">
            <span className="text-[11px] font-bold text-emerald-700 [html[data-theme=dark]_&]:text-emerald-300 block">
              Estudiantes
            </span>
            <span className="text-xl sm:text-2xl font-extrabold text-emerald-900 [html[data-theme=dark]_&]:text-emerald-200">
              {studentCount}
            </span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-3xl p-4 sm:p-5 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3 transition-colors">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, correo o grupo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/80 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Role pills */}
          <div className="flex items-center p-1 bg-slate-100 [html[data-theme=dark]_&]:bg-slate-900/80 rounded-2xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 text-xs">
            {(['all', 'admin', 'teacher', 'student'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1 rounded-xl font-bold transition-all ${
                  roleFilter === r
                    ? 'bg-white [html[data-theme=dark]_&]:bg-indigo-600 text-indigo-700 [html[data-theme=dark]_&]:text-white shadow-xs'
                    : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
                }`}
              >
                {r === 'all' ? 'Todos' : r === 'admin' ? 'Admin' : r === 'teacher' ? 'Docentes' : 'Alumnos'}
              </button>
            ))}
          </div>

          {/* Status selector */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/80 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-800 [html[data-theme=dark]_&]:text-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Estado: Todos</option>
            <option value="active">Solo Activos</option>
            <option value="inactive">Solo Inactivos</option>
          </select>
        </div>
      </div>

      {/* Users List / Table */}
      <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-3xl border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs overflow-hidden transition-colors">
        {filteredUsers.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Users className="w-12 h-12 mx-auto text-slate-300 [html[data-theme=dark]_&]:text-slate-600" />
            <h3 className="text-base font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
              No se encontraron usuarios
            </h3>
            <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 max-w-sm mx-auto">
              Intenta cambiar los términos de búsqueda o los filtros seleccionados.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 [html[data-theme=dark]_&]:divide-slate-800/80">
            {filteredUsers.map((user) => {
              const isPrimaryAdmin = user.email === 'jtorrealba2608@gmail.com';
              const isCurrentSession = currentUser?.id === user.id;

              return (
                <div
                  key={user.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 [html[data-theme=dark]_&]:hover:bg-slate-900/40 transition-colors"
                >
                  {/* User info */}
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-11 h-11 rounded-2xl object-cover ring-2 ring-slate-200 [html[data-theme=dark]_&]:ring-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                          {user.name}
                        </span>

                        {/* Role Badge */}
                        <span
                          className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                            user.role === 'admin'
                              ? 'bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/70 [html[data-theme=dark]_&]:text-indigo-300 border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800'
                              : user.role === 'teacher'
                              ? 'bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/70 [html[data-theme=dark]_&]:text-blue-300 border-blue-200 [html[data-theme=dark]_&]:border-blue-800'
                              : 'bg-emerald-50 text-emerald-700 [html[data-theme=dark]_&]:bg-emerald-950/70 [html[data-theme=dark]_&]:text-emerald-300 border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800'
                          }`}
                        >
                          {user.role === 'admin' ? 'Administrador' : user.role === 'teacher' ? 'Docente' : 'Estudiante'}
                        </span>

                        {isPrimaryAdmin && (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500 text-white">
                            Principal
                          </span>
                        )}

                        {isCurrentSession && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-300">
                            Tú
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-0.5 flex-wrap">
                        {user.role === 'student' && user.identification_number ? (
                          <span className="flex items-center gap-1 font-mono font-medium text-emerald-700 [html[data-theme=dark]_&]:text-emerald-300 bg-emerald-50 [html[data-theme=dark]_&]:bg-emerald-950/60 px-2 py-0.5 rounded-lg border border-emerald-200/60 [html[data-theme=dark]_&]:border-emerald-800/60">
                            <Hash className="w-3.5 h-3.5 text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400" />
                            <span>ID: {user.identification_number}</span>
                          </span>
                        ) : (
                          <span className="flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            <span>{user.email}</span>
                          </span>
                        )}
                        {user.role === 'student' && user.email && !user.email.endsWith('@estudiante.edu') && (
                          <span className="flex items-center gap-1 text-[11px] text-slate-400">
                            <Mail className="w-3 h-3 text-slate-400" />
                            <span>{user.email}</span>
                          </span>
                        )}
                        {user.grade_level && (
                          <span>• {user.grade_level}</span>
                        )}
                        {user.specialty && (
                          <span>• {user.specialty}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right side status & action buttons */}
                  {user.role === 'admin' && !isDirectivo ? (
                    <div className="flex items-center gap-2 sm:self-center shrink-0">
                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-500 [html[data-theme=dark]_&]:text-slate-400 bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800/80 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 select-none"
                        title="Cuenta directiva protegida: los directivos solo pueden ser administrados por la directiva institucional"
                      >
                        <Lock className="w-3.5 h-3.5 text-amber-500" />
                        <span>Directivo (Protegido)</span>
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 sm:self-center shrink-0">
                      {/* Status badge */}
                      <button
                        onClick={() => toggleUserStatus(user.id)}
                        disabled={isPrimaryAdmin}
                        title={isPrimaryAdmin ? 'El Administrador Principal no se puede desactivar' : 'Haz clic para cambiar estado'}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          user.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 [html[data-theme=dark]_&]:bg-emerald-950/60 [html[data-theme=dark]_&]:text-emerald-300 border border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800'
                            : 'bg-slate-100 text-slate-600 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-400 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 opacity-60'
                        }`}
                      >
                        {user.status === 'active' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Activo</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5 text-slate-400" />
                            <span>Inactivo</span>
                          </>
                        )}
                      </button>

                      {/* Edit Button */}
                      <button
                        onClick={() => handleOpenEdit(user)}
                        className="p-2 rounded-xl text-slate-600 [html[data-theme=dark]_&]:text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors cursor-pointer"
                        title="Editar datos del usuario"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      {/* Delete Button */}
                      {!isPrimaryAdmin && (
                        <button
                          onClick={() => handleDelete(user)}
                          className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 [html[data-theme=dark]_&]:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title="Eliminar usuario permanentemente"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal for Creating / Editing User */}
      <CreateUserModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        userToEdit={userToEdit}
      />

      {/* In-app Confirmation Modal for Deleting User */}
      <DeleteUserModal
        isOpen={!!userToDelete}
        user={userToDelete}
        onClose={() => setUserToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
