import React, { useState } from 'react';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Sun,
  Moon,
  Shield,
  GraduationCap,
  User,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { Logo } from '../common/Logo';
import { UserRole } from '../../types';

interface RoleConfig {
  role: UserRole;
  label: string;
  fieldLabel: string;
  placeholder: string;
  icon: React.FC<{ className?: string }>;
}

const ROLE_CONFIGS: RoleConfig[] = [
  {
    role: 'student',
    label: 'Estudiante',
    fieldLabel: 'Identificación / Código',
    placeholder: 'Número de documento o código',
    icon: User,
  },
  {
    role: 'teacher',
    label: 'Docente',
    fieldLabel: 'Correo Institucional',
    placeholder: 'nombre@institucion.edu',
    icon: GraduationCap,
  },
  {
    role: 'admin',
    label: 'Directivo',
    fieldLabel: 'Correo de Dirección',
    placeholder: 'direccion@institucion.edu',
    icon: Shield,
  },
];

export const LoginView: React.FC = () => {
  const { login, theme, setTheme } = useSchool();

  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const activeConfig = ROLE_CONFIGS.find((p) => p.role === selectedRole) || ROLE_CONFIGS[0];

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSelectRole = (role: UserRole) => {
    setSelectedRole(role);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanId = identifier.trim();
    if (!cleanId) {
      setError('Por favor ingresa tu identificación o correo institucional.');
      return;
    }
    if (!password) {
      setError('Por favor ingresa tu contraseña.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const result = login(cleanId, password);
      if (!result.success) {
        setError(result.message || 'Credenciales inválidas. Verifica tus datos.');
      }
      setLoading(false);
    }, 250);
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 [html[data-theme=dark]_&]:bg-[#090d16] text-slate-800 [html[data-theme=dark]_&]:text-slate-100 flex flex-col justify-between p-4 sm:p-6 transition-colors selection:bg-blue-600 selection:text-white">
      {/* Top Header Bar */}
      <header className="w-full max-w-md mx-auto flex items-center justify-between pt-2">
        <Logo size="sm" showText={true} />
        <button
          onClick={() => setTheme(theme === 'dark' ? 'standard' : 'dark')}
          className="p-2.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 text-slate-500 hover:text-slate-900 [html[data-theme=dark]_&]:text-slate-400 [html[data-theme=dark]_&]:hover:text-white shadow-xs transition-colors cursor-pointer"
          aria-label="Cambiar tema de color"
          title={`Modo actual: ${theme === 'dark' ? 'Oscuro' : 'Claro'}`}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>
      </header>

      {/* Main Centered Minimalist Login Container */}
      <main className="w-full max-w-[420px] mx-auto my-auto py-6">
        <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-3xl p-6 sm:p-8 border border-slate-200/90 [html[data-theme=dark]_&]:border-slate-800/90 shadow-xl shadow-blue-950/5 space-y-6">
          {/* Header Title with Official Slogan */}
          <div className="text-center space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
              Portal Institucional
            </h1>
            <p className="text-xs text-blue-600 [html[data-theme=dark]_&]:text-blue-400 font-medium">
              Donde el aprendizaje se convierte en éxito
            </p>
          </div>

          {/* Minimalist Segmented Role Tabs */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-slate-400 [html[data-theme=dark]_&]:text-slate-500 uppercase tracking-wider text-center">
              Selecciona tu tipo de perfil
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100/90 [html[data-theme=dark]_&]:bg-[#1e293b]/70 rounded-2xl border border-slate-200/70 [html[data-theme=dark]_&]:border-slate-700/60">
              {ROLE_CONFIGS.map((cfg) => {
                const isSelected = selectedRole === cfg.role;
                const Icon = cfg.icon;
                return (
                  <button
                    key={cfg.role}
                    type="button"
                    onClick={() => handleSelectRole(cfg.role)}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-xs font-bold'
                        : 'text-slate-600 [html[data-theme=dark]_&]:text-slate-400 hover:text-slate-900 [html[data-theme=dark]_&]:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{cfg.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3 rounded-2xl bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/40 border border-rose-200/80 [html[data-theme=dark]_&]:border-rose-900/60 flex items-center gap-2.5 text-rose-700 [html[data-theme=dark]_&]:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Identifier Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="login-identifier"
                className="block text-xs font-semibold text-slate-700 [html[data-theme=dark]_&]:text-slate-300"
              >
                {activeConfig.fieldLabel}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-identifier"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder={activeConfig.placeholder}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/70 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-all font-medium"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-700 [html[data-theme=dark]_&]:text-slate-300"
              >
                Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-slate-50 [html[data-theme=dark]_&]:bg-slate-900/70 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 [html[data-theme=dark]_&]:hover:text-slate-300 transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm transition-all shadow-md shadow-blue-600/20 active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 mt-1"
            >
              {loading ? (
                <span>Ingresando al sistema...</span>
              ) : (
                <>
                  <span>Ingresar como {activeConfig.label}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </main>

      {/* Minimalist Institutional Footer */}
      <footer className="w-full max-w-md mx-auto text-center pb-3 text-xs text-slate-400 space-y-1">
        <p className="font-medium text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
          Donde el aprendizaje se convierte en éxito
        </p>
        <p className="text-[11px] text-slate-400 [html[data-theme=dark]_&]:text-slate-500">
          Student's • Sesión institucional blindada por perfil
        </p>
      </footer>
    </div>
  );
};
