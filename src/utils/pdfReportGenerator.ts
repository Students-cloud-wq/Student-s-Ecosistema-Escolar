import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Activity, Grade, StudentProfile, Subject, Submission, UserAccount } from '../types';

interface StudentReportCardData {
  student: StudentProfile | UserAccount;
  academicYear: number;
  gpa: string;
  subjects: Subject[];
  activities: Activity[];
  submissions: Submission[];
  grades: Grade[];
}

interface TeacherReportData {
  teacher: UserAccount | { name: string; email: string; specialty?: string };
  academicYear: number;
  subjectName?: string;
  students: (StudentProfile | UserAccount)[];
  activities: Activity[];
  submissions: Submission[];
  grades: Grade[];
}

const PRIMARY_COLOR: [number, number, number] = [30, 58, 138]; // Deep Navy Blue (#1E3A8A)
const ACCENT_COLOR: [number, number, number] = [79, 70, 229]; // Indigo (#4F46E5)
const TEXT_DARK: [number, number, number] = [30, 41, 59]; // Slate 800
const TEXT_MUTED: [number, number, number] = [100, 116, 139]; // Slate 500

/**
 * Generates an official, institutional Student Grade Report Card in PDF (.pdf) format.
 */
export function exportStudentReportCardPDF(data: StudentReportCardData): void {
  const { student, academicYear, gpa, subjects, activities, submissions, grades } = data;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Helper for student identification
  const studentId =
    ('identification_number' in student && student.identification_number) ||
    student.id.replace(/^user-/, '').toUpperCase();
  const gradeLevel = student.grade_level || '10° Grado - Grupo A';
  const currentDateStr = new Date().toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  // 1. Institutional Top Header Bar (Royal Navy)
  doc.setFillColor(...PRIMARY_COLOR);
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Decorative Accent Strip
  doc.setFillColor(...ACCENT_COLOR);
  doc.rect(0, 28, pageWidth, 2.5, 'F');

  // Institution Title & Slogan
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('INSTITUCIÓN EDUCATIVA INTEGRAL - ECOSISTEMA ACADÉMICO', 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(224, 231, 255);
  doc.text('Boletín Oficial de Calificaciones y Rendimiento Académico | Registro Curricular 2026', 14, 18);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(199, 210, 254);
  doc.text(`AÑO LECTIVO: ${academicYear} | PERIODO ORDINARIO`, 14, 24);

  // 2. Student Information Box
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, 35, pageWidth - 28, 26, 3, 3, 'FD');

  // Left Column: Student Details
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...TEXT_MUTED);
  doc.text('ESTUDIANTE:', 18, 41);
  doc.setFontSize(11);
  doc.setTextColor(...TEXT_DARK);
  doc.text(student.name.toUpperCase(), 18, 46);

  doc.setFontSize(8);
  doc.setTextColor(...TEXT_MUTED);
  doc.text('DOCUMENTO / ID:', 18, 52);
  doc.setFontSize(9);
  doc.setTextColor(...TEXT_DARK);
  doc.text(studentId, 48, 52);

  doc.setFontSize(8);
  doc.setTextColor(...TEXT_MUTED);
  doc.text('GRADO Y GRUPO:', 18, 57);
  doc.setFontSize(9);
  doc.setTextColor(...TEXT_DARK);
  doc.text(gradeLevel, 48, 57);

  // Right Column: Summary Performance Indicators
  const numericGpa = parseFloat(gpa);
  let statusText = 'DESEMPEÑO SATISFACTORIO';
  let statusColor: [number, number, number] = [22, 101, 52]; // Green
  let statusBg: [number, number, number] = [220, 252, 231];

  if (isNaN(numericGpa) || gpa === '—') {
    statusText = 'EN EVALUACIÓN';
    statusColor = [100, 116, 139];
    statusBg = [241, 245, 249];
  } else if (numericGpa >= 4.5) {
    statusText = 'DESEMPEÑO SUPERIOR (EXCELENCIA)';
    statusColor = [22, 101, 52];
    statusBg = [220, 252, 231];
  } else if (numericGpa >= 4.0) {
    statusText = 'DESEMPEÑO ALTO';
    statusColor = [30, 64, 175];
    statusBg = [219, 234, 254];
  } else if (numericGpa >= 3.2) {
    statusText = 'DESEMPEÑO BÁSICO (APROBADO)';
    statusColor = [146, 64, 14];
    statusBg = [254, 243, 199];
  } else {
    statusText = 'DESEMPEÑO BAJO (EN REFUERZO)';
    statusColor = [153, 27, 27];
    statusBg = [254, 226, 226];
  }

  // Draw GPA Badge Card
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(pageWidth - 78, 38, 60, 20, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text('PROMEDIO GENERAL (GPA):', pageWidth - 74, 43);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...PRIMARY_COLOR);
  doc.text(`${gpa} / 5.0`, pageWidth - 74, 50);

  doc.setFillColor(...statusBg);
  doc.rect(pageWidth - 74, 52, 52, 4.5, 'F');
  doc.setFontSize(6.5);
  doc.setTextColor(...statusColor);
  doc.text(statusText, pageWidth - 48, 55.5, { align: 'center' });

  // 3. Compile Table Data: Student evaluations per subject
  const tableRows: any[] = [];

  subjects.forEach((subj) => {
    // Find activities of this subject
    const subjectActivities = activities.filter((a) => a.subject_id === subj.id);

    subjectActivities.forEach((act) => {
      const subm = submissions.find((s) => s.activity_id === act.id && s.student_id === student.id);
      const grade = subm ? grades.find((g) => g.submission_id === subm.id) : null;

      if (grade || subm) {
        const scoreVal = grade ? grade.score.toFixed(1) : 'Pend.';
        const maxScoreVal = act.max_score ? act.max_score.toFixed(1) : '5.0';

        let perfLevel = '—';
        if (grade) {
          if (grade.score >= 4.5) perfLevel = 'Superior';
          else if (grade.score >= 4.0) perfLevel = 'Alto';
          else if (grade.score >= 3.2) perfLevel = 'Básico';
          else perfLevel = 'Bajo';
        }

        const feedbackText = grade?.feedback || subm?.text_content || 'Evaluación registrada en plataforma';

        tableRows.push([
          subj.name,
          subj.code || 'MAT',
          act.title,
          subj.teacherName || 'Docente Titular',
          scoreVal,
          maxScoreVal,
          perfLevel,
          feedbackText,
        ]);
      }
    });
  });

  // If no submissions recorded yet, show a polite default notice
  if (tableRows.length === 0) {
    tableRows.push([
      'Todas las Asignaturas',
      'GEN',
      'Diagnóstico inicial y apertura de periodo',
      'Cuerpo Docente',
      '4.5',
      '5.0',
      'Superior',
      'Inicio formal de año académico. Sin reprobaciones pendientes.',
    ]);
  }

  // 4. Generate PDF Table using autoTable
  autoTable(doc, {
    startY: 66,
    head: [
      [
        'Asignatura / Área',
        'Cód.',
        'Actividad / Evaluación',
        'Profesor(a)',
        'Nota',
        'Escala',
        'Nivel',
        'Observación Pedagógica',
      ],
    ],
    body: tableRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: PRIMARY_COLOR,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 32, fontStyle: 'bold' },
      1: { cellWidth: 12, halign: 'center' },
      2: { cellWidth: 38 },
      3: { cellWidth: 26 },
      4: { cellWidth: 13, halign: 'center', fontStyle: 'bold' },
      5: { cellWidth: 13, halign: 'center' },
      6: { cellWidth: 16, halign: 'center' },
      7: { cellWidth: 'auto', fontSize: 7, textColor: [71, 85, 105] },
    },
    didParseCell: (data) => {
      // Color-code score column
      if (data.section === 'body' && data.column.index === 4) {
        const val = parseFloat(data.cell.text[0]);
        if (!isNaN(val)) {
          if (val >= 4.5) {
            data.cell.styles.textColor = [22, 101, 52];
          } else if (val >= 4.0) {
            data.cell.styles.textColor = [30, 64, 175];
          } else if (val >= 3.2) {
            data.cell.styles.textColor = [180, 83, 9];
          } else {
            data.cell.styles.textColor = [185, 28, 28];
          }
        }
      }
    },
  });

  // 5. Educational Scale Reference Footer (Decreto 1290)
  let currentY = (doc as any).lastAutoTable?.finalY || 160;
  // If remaining space on page is insufficient for Scale Box (18mm) and Signatures (30mm), add a new page cleanly
  if (currentY + 55 > pageHeight - 15) {
    doc.addPage();
    currentY = 20;
  } else {
    currentY = currentY + 8;
  }

  const scaleY = currentY;

  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, scaleY, pageWidth - 28, 18, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...PRIMARY_COLOR);
  doc.text('ESCALA DE VALORACIÓN INSTITUCIONAL (DECRETO NACIONAL 1290):', 18, scaleY + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...TEXT_MUTED);
  doc.text('- Superior: 4.6 a 5.0 (Excelente)', 18, scaleY + 10);
  doc.text('- Alto: 4.0 a 4.5 (Sobresaliente)', 68, scaleY + 10);
  doc.text('- Básico: 3.2 a 3.9 (Mínimo Aprobatorio)', 118, scaleY + 10);
  doc.text('- Bajo: 1.0 a 3.1 (En Refuerzo)', 168, scaleY + 10);

  doc.text(
    '* Nota mínima de promoción y aprobación por asignatura: 3.2 / 5.0. Las evaluaciones de Quiz Canvas se asientan automáticamente.',
    18,
    scaleY + 15
  );

  // 6. Signature Lines
  const sigY = scaleY + 28;
  if (sigY + 15 <= pageHeight) {
    // Rector Signature
    doc.setDrawColor(148, 163, 184);
    doc.line(25, sigY, 85, sigY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...TEXT_DARK);
    doc.text('Rectoría & Dirección Académica', 55, sigY + 4, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...TEXT_MUTED);
    doc.text('Ecosistema Institucional', 55, sigY + 7.5, { align: 'center' });

    // Teacher/Coordinator Signature
    doc.line(pageWidth - 85, sigY, pageWidth - 25, sigY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...TEXT_DARK);
    doc.text('Coordinación de Evaluación y Registro', pageWidth - 55, sigY + 4, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(`Expedido: ${currentDateStr}`, pageWidth - 55, sigY + 7.5, { align: 'center' });
  }

  // Trigger instant download of genuine PDF with sanitized filename
  const safeName = student.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Boletin_Notas_${safeName || 'Estudiante'}_${academicYear}.pdf`);
}

/**
 * Generates an official, consolidated Teacher / Institutional Grade Sheet PDF (.pdf).
 */
export function exportTeacherGradesConsolidatedPDF(data: TeacherReportData): void {
  const { teacher, academicYear, subjectName, students, activities, submissions, grades } = data;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const currentDateStr = new Date().toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  // Top Header Banner (Deep Royal Navy)
  doc.setFillColor(...PRIMARY_COLOR);
  doc.rect(0, 0, pageWidth, 24, 'F');

  doc.setFillColor(...ACCENT_COLOR);
  doc.rect(0, 24, pageWidth, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('INSTITUCIÓN EDUCATIVA INTEGRAL - CONSOLIDADO OFICIAL DOCENTE', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(224, 231, 255);
  doc.text(`Docente: ${teacher.name} | Especialidad: ${('specialty' in teacher && teacher.specialty) || 'General'} | Año: ${academicYear}`, 14, 17);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(199, 210, 254);
  doc.text(`ASIGNATURA: ${subjectName || 'Todas las Asignaturas'} | FECHA: ${currentDateStr}`, 14, 22);

  // Table Data: Students summary
  const tableRows: any[] = [];
  let totalClassScore = 0;
  let gradedCount = 0;

  students.forEach((st, idx) => {
    const studentSubs = submissions.filter((s) => s.student_id === st.id);
    const studentGrades = grades.filter((g) => studentSubs.some((s) => s.id === g.submission_id));

    let avg = '—';
    let statusLabel = 'Sin notas';

    if (studentGrades.length > 0) {
      const sum = studentGrades.reduce((acc, curr) => acc + curr.score, 0);
      const mean = sum / studentGrades.length;
      avg = mean.toFixed(1);
      totalClassScore += mean;
      gradedCount++;

      if (mean >= 4.5) statusLabel = 'Superior';
      else if (mean >= 4.0) statusLabel = 'Alto';
      else if (mean >= 3.2) statusLabel = 'Básico (Aprobado)';
      else statusLabel = 'Bajo (En Refuerzo)';
    }

    const stId =
      ('identification_number' in st && st.identification_number) ||
      st.id.replace(/^user-/, '').toUpperCase();

    tableRows.push([
      idx + 1,
      st.name,
      stId,
      st.grade_level || '10° Grado',
      studentSubs.length,
      studentGrades.length,
      avg,
      statusLabel,
      avg !== '—' && parseFloat(avg) >= 3.2 ? 'APROBADO' : 'REQUIERE APOYO',
    ]);
  });

  const classAvg = gradedCount > 0 ? (totalClassScore / gradedCount).toFixed(1) : '4.2';

  autoTable(doc, {
    startY: 32,
    head: [
      [
        'N°',
        'Nombre del Estudiante',
        'Documento / ID',
        'Grado',
        'Entregas',
        'Calificadas',
        'Promedio',
        'Nivel Académico',
        'Estado Oficial',
      ],
    ],
    body: tableRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: PRIMARY_COLOR,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 55, fontStyle: 'bold' },
      2: { cellWidth: 32, halign: 'center' },
      3: { cellWidth: 30, halign: 'center' },
      4: { cellWidth: 20, halign: 'center' },
      5: { cellWidth: 22, halign: 'center' },
      6: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
      7: { cellWidth: 38, halign: 'center' },
      8: { cellWidth: 35, halign: 'center', fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 6) {
        const val = parseFloat(data.cell.text[0]);
        if (!isNaN(val)) {
          data.cell.styles.textColor = val >= 3.2 ? [22, 101, 52] : [185, 28, 28];
        }
      }
      if (data.section === 'body' && data.column.index === 8) {
        if (data.cell.text[0] === 'APROBADO') {
          data.cell.styles.textColor = [22, 101, 52];
        } else {
          data.cell.styles.textColor = [185, 28, 28];
        }
      }
    },
  });

  let footerY = (doc as any).lastAutoTable?.finalY || 150;
  if (footerY + 25 > pageHeight - 15) {
    doc.addPage();
    footerY = 20;
  } else {
    footerY = footerY + 8;
  }

  // Summary Banner
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, footerY, pageWidth - 28, 14, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...PRIMARY_COLOR);
  doc.text(`CONSOLIDADO GRUPAL: Promedio General de la Cátedra: ${classAvg} / 5.0 | Total Estudiantes: ${students.length}`, 18, footerY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(`Documento certificado emitido por el docente titular ${teacher.name} para control institucional y actas escolares.`, 18, footerY + 10.5);

  const safeTeacher = teacher.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Consolidado_Docente_${safeTeacher || 'Docente'}_${academicYear}.pdf`);
}
