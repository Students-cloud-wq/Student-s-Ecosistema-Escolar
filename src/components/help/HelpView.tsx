import React from 'react';
import {
  GraduationCap,
  UserCheck,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';

export const HelpView: React.FC = () => {
  const { role } = useSchool();

  return (
    <div className="space-y-6 animate-fadeIn max-w-5xl mx-auto">
      {/* Header */}
      <div className="pb-2 border-b border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60">
        <h1 className="text-2xl font-bold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
          Guía de Módulos
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
          Resumen funcional del ecosistema escolar.
        </p>
      </div>

      {/* Two Roles Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Teacher Role */}
        <div className="p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 [html[data-theme=dark]_&]:bg-indigo-950/80 [html[data-theme=dark]_&]:text-indigo-400">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                Módulo Docente
              </h2>
              <p className="text-xs text-slate-400">Gestión de actividades y calificaciones</p>
            </div>
          </div>

          <ul className="space-y-2 text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-300">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 flex-shrink-0 mt-0.5" />
              <span><strong>Crear Actividades:</strong> Asigna títulos, fechas de entrega y puntajes máximos.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 flex-shrink-0 mt-0.5" />
              <span><strong>Panel de Revisión:</strong> Visualiza archivos entregados por estudiantes.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 flex-shrink-0 mt-0.5" />
              <span><strong>Calificar y Retroalimentar:</strong> Asigna notas numéricas y observaciones formativas.</span>
            </li>
          </ul>
        </div>

        {/* Student Role */}
        <div className="p-5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                Módulo Estudiante
              </h2>
              <p className="text-xs text-slate-400">Entregas y seguimiento de notas</p>
            </div>
          </div>

          <ul className="space-y-2 text-xs text-slate-600 [html[data-theme=dark]_&]:text-slate-300">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400 flex-shrink-0 mt-0.5" />
              <span><strong>Tareas Pendientes:</strong> Filtra por materia y estado de entrega.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400 flex-shrink-0 mt-0.5" />
              <span><strong>Subir Entregas:</strong> Adjunta archivos o respuestas en texto.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400 flex-shrink-0 mt-0.5" />
              <span><strong>Boletín de Notas:</strong> Revisa tu promedio GPA y el feedback recibido.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Institutional Support & Security Note */}
      <div className="p-4 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs flex items-center gap-3">
        <ShieldCheck className="w-5 h-5 text-indigo-500 flex-shrink-0" />
        <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
          Plataforma configurada para el ciclo lectivo en curso. Las cuentas y privilegios se encuentran gestionados de forma segura por la Dirección Institucional.
        </p>
      </div>
    </div>
  );
};
