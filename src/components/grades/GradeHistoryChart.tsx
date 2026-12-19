import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart2,
  Filter,
  CheckCircle2,
  Calendar,
  Layers,
} from 'lucide-react';
import { Grade, Subject, Activity } from '../../types';

interface GradeHistoryChartProps {
  grades: Grade[];
  activities: Activity[];
  subjects: Subject[];
}

export const GradeHistoryChart: React.FC<GradeHistoryChartProps> = ({
  grades,
  activities,
  subjects,
}) => {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');

  // Enrich grades with activity and subject context
  const enrichedGrades = useMemo(() => {
    return grades.map((g) => {
      // Find matching activity
      const activity = activities.find(
        (a) => a.id === g.submission_id.replace('subm-', 'act-') || a.title === g.feedback
      ) || activities.find((a) => a.id.includes(g.id.replace('grd-', '')));
      
      const subject = activity
        ? subjects.find((s) => s.id === activity.subject_id)
        : subjects.find((s) => s.name === g.teacher_name) || subjects[0];

      return {
        ...g,
        activityTitle: activity?.title || 'Evaluación',
        subjectId: subject?.id || 'gen',
        subjectName: subject?.name || 'Materia',
        subjectColor: subject?.color || '#4f46e5',
        date: g.graded_at ? new Date(g.graded_at) : new Date(),
        dateStr: g.graded_at
          ? new Date(g.graded_at).toLocaleDateString('es-CO', { month: 'short', day: 'numeric' })
          : '—',
      };
    }).sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [grades, activities, subjects]);

  // Filtered by selected subject
  const displayedGrades = useMemo(() => {
    if (selectedSubjectId === 'all') return enrichedGrades;
    return enrichedGrades.filter((g) => g.subjectId === selectedSubjectId);
  }, [enrichedGrades, selectedSubjectId]);

  // Overall trajectory calculation
  const trajectory = useMemo(() => {
    if (displayedGrades.length < 2) return { diff: 0, direction: 'stable' as const };
    const firstHalf = displayedGrades.slice(0, Math.ceil(displayedGrades.length / 2));
    const secondHalf = displayedGrades.slice(Math.ceil(displayedGrades.length / 2));

    const avgFirst = firstHalf.reduce((sum, g) => sum + g.score, 0) / firstHalf.length;
    const avgSecond = secondHalf.reduce((sum, g) => sum + g.score, 0) / secondHalf.length;

    const diff = parseFloat((avgSecond - avgFirst).toFixed(2));
    if (diff > 0.15) return { diff, direction: 'up' as const };
    if (diff < -0.15) return { diff, direction: 'down' as const };
    return { diff, direction: 'stable' as const };
  }, [displayedGrades]);

  // Formatted data points for Recharts LineChart
  // When 'all' is selected: we map chronology with individual subject score lines + average
  const chartData = useMemo(() => {
    return displayedGrades.map((g, index) => {
      const dataPoint: Record<string, any> = {
        name: `#${index + 1} ${g.activityTitle.length > 14 ? g.activityTitle.slice(0, 14) + '...' : g.activityTitle}`,
        fullTitle: g.activityTitle,
        date: g.dateStr,
        materia: g.subjectName,
        score: g.score,
        feedback: g.feedback,
      };

      // Also assign dynamic key for per-subject multi-line rendering
      dataPoint[g.subjectName] = g.score;
      return dataPoint;
    });
  }, [displayedGrades]);

  // Subject list that actually have grades
  const activeSubjectsWithGrades = useMemo(() => {
    const ids = new Set(enrichedGrades.map((g) => g.subjectId));
    return subjects.filter((s) => ids.has(s.id));
  }, [enrichedGrades, subjects]);

  // Subject breakdown for bottom quick cards
  const subjectBreakdown = useMemo(() => {
    return activeSubjectsWithGrades.map((subj) => {
      const subjGrades = enrichedGrades.filter((g) => g.subjectId === subj.id);
      const avg = subjGrades.length > 0
        ? subjGrades.reduce((acc, g) => acc + g.score, 0) / subjGrades.length
        : 0;

      return {
        subject: subj,
        count: subjGrades.length,
        average: parseFloat(avg.toFixed(1)),
      };
    });
  }, [activeSubjectsWithGrades, enrichedGrades]);

  if (grades.length === 0) {
    return (
      <div className="p-8 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs text-center">
        <BarChart2 className="w-10 h-10 text-slate-300 [html[data-theme=dark]_&]:text-slate-600 mx-auto mb-2" />
        <h4 className="text-sm font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200">
          Sin historial de notas registradas
        </h4>
        <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
          A medida que tus profesores califiquen actividades o utilices la función de Cargar Notas, Recharts graficará automáticamente tu evolución académica por asignatura.
        </p>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-6 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs space-y-5">
      {/* Chart Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
        <div className="flex items-start sm:items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-indigo-50 [html[data-theme=dark]_&]:bg-indigo-950/80 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 shrink-0">
            <BarChart2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-black text-slate-900 [html[data-theme=dark]_&]:text-white font-['Outfit']">
                Historial de Calificaciones con Recharts
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 [html[data-theme=dark]_&]:bg-indigo-950 [html[data-theme=dark]_&]:text-indigo-300 font-bold font-mono">
                {displayedGrades.length} notas graficadas
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Progreso académico interactivo a lo largo del periodo lectivo con umbral aprobatorio institucional (3.2).
            </p>
          </div>
        </div>

        {/* Trajectory Badge & Subject Filter Pills */}
        <div className="flex flex-wrap items-center gap-2.5">
          {trajectory.direction === 'up' ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 [html[data-theme=dark]_&]:bg-emerald-950/80 border border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800 text-emerald-700 [html[data-theme=dark]_&]:text-emerald-300 text-xs font-black shadow-2xs">
              <TrendingUp className="w-4 h-4" />
              <span>¡Vas Subiendo! (+{trajectory.diff.toFixed(2)})</span>
            </div>
          ) : trajectory.direction === 'down' ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 [html[data-theme=dark]_&]:bg-rose-950/80 border border-rose-200 [html[data-theme=dark]_&]:border-rose-800 text-rose-700 [html[data-theme=dark]_&]:text-rose-300 text-xs font-black shadow-2xs">
              <TrendingDown className="w-4 h-4" />
              <span>Curva a la baja ({trajectory.diff.toFixed(2)})</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-300 text-xs font-bold shadow-2xs">
              <Minus className="w-4 h-4" />
              <span>Rendimiento Estable</span>
            </div>
          )}

          {/* Subject Filter Dropdown / Pill */}
          <div className="flex items-center gap-1 bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800/90 p-1 rounded-xl border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-700">
            <Filter className="w-3.5 h-3.5 text-slate-400 ml-1.5 shrink-0" />
            <select
              aria-label="Filtrar gráfica por materia"
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 bg-transparent pr-2 py-1 focus:outline-hidden cursor-pointer"
            >
              <option value="all">Todas las Materias ({activeSubjectsWithGrades.length})</option>
              {activeSubjectsWithGrades.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Recharts Responsive Line Chart */}
      <div className="w-full h-72 sm:h-80 pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 15, right: 25, left: -10, bottom: 25 }}
          >
            <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1', opacity: 0.4 }}
              dy={8}
            />
            <YAxis
              domain={[1.0, 5.0]}
              ticks={[1.0, 2.0, 3.0, 3.2, 4.0, 5.0]}
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1', opacity: 0.4 }}
              dx={-5}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  const isPassing = data.score >= 3.2;
                  return (
                    <div className="p-3.5 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200 [html[data-theme=dark]_&]:border-slate-700 shadow-xl space-y-1.5 text-xs max-w-xs">
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
                        <span className="font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                          {data.fullTitle}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {data.date}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 [html[data-theme=dark]_&]:text-slate-400">Materia:</span>
                        <strong className="text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400 font-bold">
                          {data.materia}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 [html[data-theme=dark]_&]:text-slate-400">Calificación:</span>
                        <span className={`text-sm font-black font-mono ${isPassing ? 'text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400' : 'text-rose-600 [html[data-theme=dark]_&]:text-rose-400'}`}>
                          {data.score.toFixed(1)} / 5.0
                        </span>
                      </div>
                      {data.feedback && (
                        <p className="text-[11px] text-slate-400 italic pt-1 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800/60">
                          "{data.feedback}"
                        </p>
                      )}
                    </div>
                  );
                }
                return null;
              }}
            />

            {/* Institutional Minimum Passing Reference Line (3.2) */}
            <ReferenceLine
              y={3.2}
              stroke="#10b981"
              strokeDasharray="4 4"
              strokeWidth={2}
              label={{
                value: 'Mínimo Aprobatorio (3.2)',
                position: 'insideTopRight',
                fill: '#10b981',
                fontSize: 11,
                fontWeight: 700,
              }}
            />

            {/* Primary line for scores */}
            <Line
              type="monotone"
              dataKey="score"
              name="Calificación Obtenida"
              stroke="#4f46e5"
              strokeWidth={3}
              dot={{ r: 5, fill: '#4f46e5', strokeWidth: 2, stroke: '#ffffff' }}
              activeDot={{ r: 7, fill: '#6366f1', stroke: '#ffffff', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Subject Performance Cards Strip */}
      <div className="space-y-2 pt-2 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Progreso Académico por Materia:
          </span>
          <span className="text-slate-400 text-[11px]">
            Toca una materia para filtrar su línea
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          <button
            type="button"
            onClick={() => setSelectedSubjectId('all')}
            className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
              selectedSubjectId === 'all'
                ? 'border-indigo-600 bg-indigo-50/80 [html[data-theme=dark]_&]:bg-indigo-950/60 shadow-xs'
                : 'border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50/60 [html[data-theme=dark]_&]:bg-slate-900/40 hover:border-slate-300'
            }`}
          >
            <span className="text-[10px] font-semibold text-slate-400 block">Todas</span>
            <strong className="text-xs font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 block truncate">
              Global ({enrichedGrades.length})
            </strong>
          </button>

          {subjectBreakdown.map((sb) => {
            const isSelected = selectedSubjectId === sb.subject.id;
            const isPassing = sb.average >= 3.2;

            return (
              <button
                key={sb.subject.id}
                type="button"
                onClick={() => setSelectedSubjectId(sb.subject.id)}
                className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/80 [html[data-theme=dark]_&]:bg-indigo-950/60 shadow-xs'
                    : 'border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 bg-slate-50/60 [html[data-theme=dark]_&]:bg-slate-900/40 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: sb.subject.color || '#6366f1' }}
                  />
                  <span className="text-[11px] font-bold text-slate-800 [html[data-theme=dark]_&]:text-slate-200 truncate">
                    {sb.subject.name}
                  </span>
                </div>
                <div className="flex items-baseline justify-between mt-1">
                  <span
                    className={`font-mono text-xs font-black ${
                      sb.average >= 4.0
                        ? 'text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400'
                        : isPassing
                        ? 'text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400'
                        : 'text-rose-600 [html[data-theme=dark]_&]:text-rose-400'
                    }`}
                  >
                    {sb.average.toFixed(1)}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {sb.count} notas
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
