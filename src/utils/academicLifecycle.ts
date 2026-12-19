import { AcademicStudentStatus, AcademicYearRecord, Grade, StudentProfile, UserAccount } from '../types';

export const MINIMUM_PASSING_GPA = 3.2;

/**
 * Calculates arithmetic GPA from a list of grades.
 */
export function calculateGPA(grades: Grade[]): number | null {
  if (!grades || grades.length === 0) return null;
  const total = grades.reduce((acc, curr) => acc + curr.score, 0);
  return parseFloat((total / grades.length).toFixed(2));
}

/**
 * Returns the academic performance status and user-facing motivational message:
 * - "¡Vas muy bien!" (GPA >= 3.8)
 * - "¡Ponte las pilas!" (3.2 <= GPA < 3.8)
 * - "Vas perdiendo el año..." (GPA < 3.2)
 */
export function getAcademicPerformanceStatus(gpa: number | null): {
  status: AcademicStudentStatus;
  headline: string;
  message: string;
  badge: string;
  badgeClass: string;
  colorClass: string;
  borderClass: string;
  bgGradientClass: string;
} {
  if (gpa === null) {
    return {
      status: 'unrated',
      headline: 'Ciclo Escolar en Curso',
      message:
        'Aún no tienes calificaciones asentadas en este año lectivo. Recuerda que requieres un promedio mínimo de 3.2 para ser promovido al grado siguiente.',
      badge: 'Sin Calificaciones Aún',
      badgeClass: 'bg-slate-100 text-slate-700 [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:text-slate-300 border-slate-200 [html[data-theme=dark]_&]:border-slate-700',
      colorClass: 'text-slate-700 [html[data-theme=dark]_&]:text-slate-200',
      borderClass: 'border-slate-200 [html[data-theme=dark]_&]:border-slate-800',
      bgGradientClass: 'from-slate-500/10 via-slate-500/5 to-transparent',
    };
  }

  if (gpa >= 3.8) {
    return {
      status: 'excellent',
      headline: '¡Vas muy bien!',
      message: `Tu promedio acumulado de ${gpa.toFixed(1)} supera ampliamente el mínimo institucional de ${MINIMUM_PASSING_GPA.toFixed(1)}. Tu rendimiento es sobresaliente y tienes asegurada tu matrícula automática en el siguiente grado.`,
      badge: 'Promoción Asegurada (≥ 3.8)',
      badgeClass: 'bg-emerald-50 text-emerald-800 [html[data-theme=dark]_&]:bg-emerald-950/80 [html[data-theme=dark]_&]:text-emerald-300 border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800',
      colorClass: 'text-emerald-600 [html[data-theme=dark]_&]:text-emerald-400',
      borderClass: 'border-emerald-200 [html[data-theme=dark]_&]:border-emerald-800/80',
      bgGradientClass: 'from-emerald-500/15 via-emerald-500/5 to-transparent',
    };
  }

  if (gpa >= MINIMUM_PASSING_GPA) {
    return {
      status: 'warning',
      headline: '¡Ponte las pilas!',
      message: `Tu promedio actual es de ${gpa.toFixed(1)}. Aunque estás por encima del umbral mínimo de aprobación (${MINIMUM_PASSING_GPA.toFixed(1)}), te encuentras en zona de riesgo. Entrega todas tus actividades a tiempo para garantizar tu paso de año.`,
      badge: 'En Observación — Cerca del Mínimo',
      badgeClass: 'bg-amber-50 text-amber-800 [html[data-theme=dark]_&]:bg-amber-950/80 [html[data-theme=dark]_&]:text-amber-300 border-amber-200 [html[data-theme=dark]_&]:border-amber-800',
      colorClass: 'text-amber-600 [html[data-theme=dark]_&]:text-amber-400',
      borderClass: 'border-amber-200 [html[data-theme=dark]_&]:border-amber-800/80',
      bgGradientClass: 'from-amber-500/15 via-amber-500/5 to-transparent',
    };
  }

  return {
    status: 'failing',
    headline: 'Vas perdiendo el año...',
    message: `Tu promedio acumulado es de ${gpa.toFixed(1)}, el cual no alcanza la nota mínima de ${MINIMUM_PASSING_GPA.toFixed(1)} requerida para ser promovido(a). De cerrar el año con este resultado, te quedarás en el mismo grado. ¡Aún puedes recuperarte con tus próximas entregas!`,
    badge: 'Riesgo Crítico de Repitencia (< 3.2)',
    badgeClass: 'bg-rose-50 text-rose-800 [html[data-theme=dark]_&]:bg-rose-950/80 [html[data-theme=dark]_&]:text-rose-300 border-rose-200 [html[data-theme=dark]_&]:border-rose-800',
    colorClass: 'text-rose-600 [html[data-theme=dark]_&]:text-rose-400',
    borderClass: 'border-rose-200 [html[data-theme=dark]_&]:border-rose-800/80',
    bgGradientClass: 'from-rose-500/15 via-rose-500/5 to-transparent',
  };
}

/**
 * Computes the next grade level according to whether the student passed or failed.
 * If promoted: advances by 1 (e.g. 10° -> 11°, 11° -> Graduado de Bachillerato).
 * If not promoted (reprobado): stays in the EXACT SAME grade.
 */
export function determineNextGradeLevel(currentGrade: string, isPromoted: boolean): string {
  if (!isPromoted) {
    return currentGrade; // Stays in the exact same grade!
  }

  const trimmed = currentGrade.trim();

  // Pattern matching: e.g. "10° Grado - Grupo A" or "10° Grado" or "10 Grado" or "Grado 10"
  const match = trimmed.match(/^(\d+)°?\s*(Grado|grado)?(\s*-\s*.+)?$/i);
  if (match) {
    const currentNum = parseInt(match[1], 10);
    const suffix = match[3] || '';
    if (currentNum >= 11) {
      return `Bachiller Graduado${suffix ? ` (${suffix.replace(/^-\s*/, '')})` : ''}`;
    }
    return `${currentNum + 1}° Grado${suffix}`;
  }

  // Secondary pattern: "Grado 10"
  const matchAlt = trimmed.match(/^Grado\s*(\d+)(.*)$/i);
  if (matchAlt) {
    const currentNum = parseInt(matchAlt[1], 10);
    const suffix = matchAlt[2] || '';
    if (currentNum >= 11) {
      return 'Bachiller Graduado';
    }
    return `Grado ${currentNum + 1}${suffix}`;
  }

  // Handle textual grades
  if (/d[eé]cimo/i.test(trimmed)) {
    return trimmed.replace(/d[eé]cimo/i, 'Undécimo');
  }
  if (/und[eé]cimo|once/i.test(trimmed)) {
    return 'Bachiller Graduado';
  }
  if (/noveno/i.test(trimmed)) {
    return trimmed.replace(/noveno/i, 'Décimo');
  }
  if (/octavo/i.test(trimmed)) {
    return trimmed.replace(/octavo/i, 'Noveno');
  }
  if (/s[eé]ptimo/i.test(trimmed)) {
    return trimmed.replace(/s[eé]ptimo/i, 'Octavo');
  }
  if (/sexto/i.test(trimmed)) {
    return trimmed.replace(/sexto/i, 'Séptimo');
  }

  // Fallback
  return `${trimmed} (Aprobado - Siguiente Nivel)`;
}

/**
 * Invisible Annual Evaluation Engine:
 * Evaluates an annual academic cycle for a student.
 * If final_gpa >= 3.2: automatically matriculates the student in the next grade.
 * If final_gpa < 3.2: keeps the student in the current grade.
 */
export function evaluateAnnualLifecycleRecord(
  student: StudentProfile | UserAccount,
  grades: Grade[],
  evalYear: number = 2026
): {
  isPromoted: boolean;
  finalGpa: number;
  newGradeLevel: string;
  record: AcademicYearRecord;
} {
  const gpa = calculateGPA(grades) ?? 0.0;
  const isPromoted = gpa >= MINIMUM_PASSING_GPA;
  const currentGrade = student.grade_level || '10° Grado - Grupo A';
  const newGradeLevel = determineNextGradeLevel(currentGrade, isPromoted);

  const record: AcademicYearRecord = {
    year: evalYear,
    grade_level: currentGrade,
    final_gpa: gpa,
    status: isPromoted ? 'promoted' : 'repeated',
    decision_date: new Date().toISOString(),
    next_grade_level: newGradeLevel,
    remarks: isPromoted
      ? `Promovido(a) con éxito con promedio de ${gpa.toFixed(1)} (≥ ${MINIMUM_PASSING_GPA.toFixed(1)}). Queda automáticamente matriculado(a) en ${newGradeLevel} para el año lectivo ${evalYear + 1}.`
      : `No alcanzó la nota mínima de ${MINIMUM_PASSING_GPA.toFixed(1)} (Promedio final: ${gpa.toFixed(1)}). Permanece en ${currentGrade} para el año lectivo ${evalYear + 1}.`,
  };

  return {
    isPromoted,
    finalGpa: gpa,
    newGradeLevel,
    record,
  };
}
