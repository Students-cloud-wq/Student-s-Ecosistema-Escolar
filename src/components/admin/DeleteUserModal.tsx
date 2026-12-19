import React from 'react';
import { Trash2, AlertTriangle, X, Shield, BookOpen, GraduationCap, Mail, Hash } from 'lucide-react';
import { UserAccount } from '../../types';

interface DeleteUserModalProps {
  isOpen: boolean;
  user: UserAccount | null;
  onClose: () => void;
  onConfirm: (user: UserAccount) => void;
}

export const DeleteUserModal: React.FC<DeleteUserModalProps> = ({
  isOpen,
  user,
  onClose,
  onConfirm,
}) => {
  if (!isOpen || !user) return null;

  const handleConfirm = () => {
    onConfirm(user);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div
        className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-3xl max-w-md w-full border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xl overflow-hidden animate-scaleIn transition-colors"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 pb-4 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/60 border border-rose-200 [html[data-theme=dark]_&]:border-rose-900/80 flex items-center justify-center text-rose-600 [html[data-theme=dark]_&]:text-rose-400 shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2
                id="delete-modal-title"
                className="text-lg sm:text-xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white"
              >
                Eliminar Cuenta de Usuario
              </h2>
              <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                Esta acción es definitiva y removerá el acceso del usuario.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 [html[data-theme=dark]_&]:hover:text-white hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            aria-label="Cerrar modal de eliminación"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card Preview */}
        <div className="px-6 py-3">
          <div className="p-4 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/60 border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 flex items-center gap-3.5">
            <img
              src={user.avatar}
              alt={user.name}
              className="w-12 h-12 rounded-2xl object-cover ring-2 ring-slate-200 [html[data-theme=dark]_&]:ring-slate-700 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate">
                  {user.name}
                </span>
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                    user.role === 'admin'
                      ? 'bg-indigo-50 text-indigo-700 [html[data-theme=dark]_&]:bg-indigo-950/70 [html[data-theme=dark]_&]:text-indigo-300 border-indigo-200 [html[data-theme=dark]_&]:border-indigo-800'
                      : user.role === 'teacher'
                      ? 'bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/70 [html[data-theme=dark]_&]:text-blue-300 border-blue-200 [html[data-theme=dark]_&]:border-blue-800'
                      : 'bg-emerald-50 text-emerald-700 [html[data-theme=dark]_&]:bg-emerald-950/70 [html[data-theme=dark]_&]:text-emerald-300 border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800'
                  }`}
                >
                  {user.role === 'admin' ? 'Directivo' : user.role === 'teacher' ? 'Docente' : 'Estudiante'}
                </span>
              </div>
              {user.role === 'student' && user.identification_number ? (
                <div className="flex items-center gap-1.5 text-xs text-emerald-700 [html[data-theme=dark]_&]:text-emerald-300 font-mono mt-0.5 truncate">
                  <Hash className="w-3.5 h-3.5 text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400 shrink-0" />
                  <span className="truncate">ID: {user.identification_number}</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-0.5 truncate">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{user.email}</span>
                </div>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-400 mt-3 leading-relaxed">
            ¿Confirmas que deseas eliminar a <strong className="text-slate-900 [html[data-theme=dark]_&]:text-slate-100">{user.name}</strong>? Si procedes, se desvincularán sus permisos institucionales en el ecosistema escolar.
          </p>
        </div>

        {/* Footer Actions */}
        <div className="p-6 pt-4 flex items-center justify-end gap-3 bg-slate-50/50 [html[data-theme=dark]_&]:bg-slate-900/30 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/80">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-2xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 font-bold text-xs hover:bg-slate-100 [html[data-theme=dark]_&]:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20 active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Eliminar Usuario</span>
          </button>
        </div>
      </div>
    </div>
  );
};
