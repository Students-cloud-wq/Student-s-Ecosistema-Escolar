import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Users,
  Calendar,
  BookOpen,
  Filter,
  Download,
  Search,
  Check,
  Shield,
  GraduationCap,
  Sparkles,
  BarChart2,
  FileSpreadsheet,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { AttendanceStatus, Subject } from '../../types';
import XLSX from 'xlsx-js-style';

export const AttendanceView: React.FC = () => {
  const {
    role,
    currentUser,
    students,
    subjects,
    attendanceRecords,
    recordAttendance,
    markAllAttendance,
    showToast,
  } = useSchool();

  const isDirectivo = role === 'admin';
  const isTeacher = role === 'teacher';

  // Filters state
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    subjects[0]?.id || ''
  );
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [searchTerm, setSearchTerm] = useState('');

  // Selected subject object
  const currentSubject = useMemo(() => {
    return subjects.find((s) => s.id === selectedSubjectId) || subjects[0];
  }, [subjects, selectedSubjectId]);

  // Current session attendance map: studentId -> record
  const sessionAttendanceMap = useMemo(() => {
    const map = new Map<string, { status: AttendanceStatus; notes?: string }>();
    attendanceRecords.forEach((rec) => {
      if (rec.subject_id === selectedSubjectId && rec.date === selectedDate) {
        map.set(rec.student_id, { status: rec.status, notes: rec.notes });
      }
    });
    return map;
  }, [attendanceRecords, selectedSubjectId, selectedDate]);

  // Filter students by search
  const filteredStudents = useMemo(() => {
    if (!searchTerm.trim()) return students;
    const term = searchTerm.toLowerCase();
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(term) ||
        (s.identification_number && s.identification_number.includes(term))
    );
  }, [students, searchTerm]);

  // Calculate session statistics
  const sessionStats = useMemo(() => {
    let present = 0;
    let late = 0;
    let excused = 0;
    let absent = 0;
    let unmarked = 0;

    students.forEach((s) => {
      const rec = sessionAttendanceMap.get(s.id);
      if (!rec) {
        unmarked++;
      } else {
        if (rec.status === 'present') present++;
        else if (rec.status === 'late') late++;
        else if (rec.status === 'excused') excused++;
        else if (rec.status === 'absent') absent++;
      }
    });

    const totalMarked = present + late + excused + absent;
    const rate = totalMarked > 0 ? Math.round(((present + late + excused) / students.length) * 100) : 100;

    return { present, late, excused, absent, unmarked, rate };
  }, [students, sessionAttendanceMap]);

  // Directivo Institutional Summary: Total absences across history
  const institutionalStudentSummary = useMemo(() => {
    return students.map((std) => {
      const studentRecords = attendanceRecords.filter((r) => r.student_id === std.id);
      const totalAbsences = studentRecords.filter((r) => r.status === 'absent').length;
      const totalLates = studentRecords.filter((r) => r.status === 'late').length;
      const totalExcused = studentRecords.filter((r) => r.status === 'excused').length;
      const totalSessions = studentRecords.length;

      return {
        student: std,
        totalSessions,
        totalAbsences,
        totalLates,
        totalExcused,
        risk: totalAbsences >= 2 ? 'high' : totalAbsences === 1 ? 'medium' : 'low',
      };
    });
  }, [students, attendanceRecords]);

  // Helper to translate attendance status to Spanish
  const getStatusText = (status?: AttendanceStatus) => {
    switch (status) {
      case 'present':
        return 'Presente';
      case 'late':
        return 'Retardo';
      case 'absent':
        return 'Ausente';
      case 'excused':
        return 'Justificado';
      default:
        return 'No registrado';
    }
  };

  // Export to genuine, visually styled Microsoft Excel (.xlsx) workbook
  const handleExportExcel = () => {
    try {
      const wb = XLSX.utils.book_new();

      const borderThin = {
        top: { style: 'thin', color: { rgb: 'CBD5E1' } },
        bottom: { style: 'thin', color: { rgb: 'CBD5E1' } },
        left: { style: 'thin', color: { rgb: 'CBD5E1' } },
        right: { style: 'thin', color: { rgb: 'CBD5E1' } },
      };

      // Header helper builders
      const makeTitle = (text: string) => ({
        v: text,
        t: 's',
        s: {
          font: { bold: true, sz: 15, color: { rgb: 'FFFFFF' }, name: 'Calibri' },
          fill: { fgColor: { rgb: '1E3A8A' } },
          alignment: { horizontal: 'center', vertical: 'center' },
        },
      });

      const makeSlogan = (text: string) => ({
        v: text,
        t: 's',
        s: {
          font: { italic: true, sz: 11, color: { rgb: 'E0E7FF' }, name: 'Calibri' },
          fill: { fgColor: { rgb: '2563EB' } },
          alignment: { horizontal: 'center', vertical: 'center' },
        },
      });

      const makeSubtitle = (text: string) => ({
        v: text,
        t: 's',
        s: {
          font: { bold: true, sz: 11, color: { rgb: '1E3A8A' }, name: 'Calibri' },
          fill: { fgColor: { rgb: 'DBEAFE' } },
          alignment: { horizontal: 'center', vertical: 'center' },
        },
      });

      const makeSectionTitle = (text: string) => ({
        v: text,
        t: 's',
        s: {
          font: { bold: true, sz: 10, color: { rgb: 'FFFFFF' }, name: 'Calibri' },
          fill: { fgColor: { rgb: '1E40AF' } },
          alignment: { horizontal: 'center', vertical: 'center' },
        },
      });

      const makeMetaLabel = (text: string) => ({
        v: text,
        t: 's',
        s: {
          font: { bold: true, sz: 10, color: { rgb: '475569' }, name: 'Calibri' },
          fill: { fgColor: { rgb: 'F1F5F9' } },
          alignment: { horizontal: 'right', vertical: 'center' },
          border: borderThin,
        },
      });

      const makeMetaVal = (
        text: string | number,
        align: 'left' | 'center' | 'right' = 'left',
        bgColor: string = 'FFFFFF',
        fontColor: string = '0F172A'
      ) => ({
        v: text,
        t: typeof text === 'number' ? 'n' : 's',
        s: {
          font: { bold: true, sz: 10, color: { rgb: fontColor }, name: 'Calibri' },
          fill: { fgColor: { rgb: bgColor } },
          alignment: { horizontal: align, vertical: 'center' },
          border: borderThin,
        },
      });

      const makeColHeader = (text: string) => ({
        v: text,
        t: 's',
        s: {
          font: { bold: true, sz: 10, color: { rgb: 'FFFFFF' }, name: 'Calibri' },
          fill: { fgColor: { rgb: '1E40AF' } },
          alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
          border: {
            top: { style: 'medium', color: { rgb: '1E3A8A' } },
            bottom: { style: 'medium', color: { rgb: '1E3A8A' } },
            left: { style: 'thin', color: { rgb: '3B82F6' } },
            right: { style: 'thin', color: { rgb: '3B82F6' } },
          },
        },
      });

      const makeData = (
        text: string | number,
        align: 'left' | 'center' | 'right' = 'left',
        isEven: boolean = false,
        isBold: boolean = false
      ) => ({
        v: text,
        t: typeof text === 'number' ? 'n' : 's',
        s: {
          font: { bold: isBold, sz: 10, color: { rgb: '1E293B' }, name: 'Calibri' },
          fill: { fgColor: { rgb: isEven ? 'F8FAFC' : 'FFFFFF' } },
          alignment: { horizontal: align, vertical: 'center' },
          border: borderThin,
        },
      });

      const makeStatus = (status?: AttendanceStatus, isEven: boolean = false) => {
        let label = 'No registrado';
        let fontColor = '64748B';
        let bgColor = isEven ? 'F1F5F9' : 'F8FAFC';

        switch (status) {
          case 'present':
            label = 'Presente';
            fontColor = '166534';
            bgColor = 'DCFCE7';
            break;
          case 'late':
            label = 'Retardo';
            fontColor = '92400E';
            bgColor = 'FEF3C7';
            break;
          case 'absent':
            label = 'Ausente';
            fontColor = '991B1B';
            bgColor = 'FEE2E2';
            break;
          case 'excused':
            label = 'Justificado';
            fontColor = '3730A3';
            bgColor = 'EDE9FE';
            break;
        }

        return {
          v: label,
          t: 's',
          s: {
            font: { bold: true, sz: 10, color: { rgb: fontColor }, name: 'Calibri' },
            fill: { fgColor: { rgb: bgColor } },
            alignment: { horizontal: 'center', vertical: 'center' },
            border: borderThin,
          },
        };
      };

      // -------------------------------------------------------------
      // HOJA 1: Planilla de Asistencia de la Sesión
      // -------------------------------------------------------------
      const emptyCell = { v: '', t: 's', s: {} };

      const rows: any[][] = [
        // R1: Main Title
        [makeTitle('COLEGIO BOLÍVAR - ECOSISTEMA ESCOLAR')],
        // R2: Slogan
        [makeSlogan('Donde el aprendizaje se convierte en éxito')],
        // R3: Subtitle
        [makeSubtitle('PLANILLA OFICIAL DE CONTROL DE ASISTENCIA')],
        // R4: Blank separator
        [],
        // R5: Two Section Header Cards (Cols 0-3 and Cols 4-7)
        [
          makeSectionTitle('DATOS DE LA CLASE Y DOCENTE'),
          emptyCell,
          emptyCell,
          emptyCell,
          makeSectionTitle('RESUMEN DE ASISTENCIA'),
          emptyCell,
          emptyCell,
          emptyCell,
        ],
        // R6: Data row 1
        [
          makeMetaLabel('Asignatura:'),
          makeMetaVal(`${currentSubject?.name || 'Materia General'} (${currentSubject?.code || 'MAT-201'})`, 'left'),
          emptyCell,
          emptyCell,
          makeMetaLabel('Presentes:'),
          makeMetaVal(sessionStats.present, 'center', 'DCFCE7', '166534'),
          makeMetaLabel('Retardos:'),
          makeMetaVal(sessionStats.late, 'center', 'FEF3C7', '92400E'),
        ],
        // R7: Data row 2
        [
          makeMetaLabel('Docente:'),
          makeMetaVal(currentSubject?.teacher_name || 'Profesor Titular', 'left'),
          emptyCell,
          emptyCell,
          makeMetaLabel('Ausentes:'),
          makeMetaVal(sessionStats.absent, 'center', 'FEE2E2', '991B1B'),
          makeMetaLabel('Justificados:'),
          makeMetaVal(sessionStats.excused, 'center', 'EDE9FE', '3730A3'),
        ],
        // R8: Data row 3
        [
          makeMetaLabel('Grado / Grupo:'),
          makeMetaVal(currentSubject?.grade_level || '10° Grado', 'left'),
          makeMetaLabel('Fecha:'),
          makeMetaVal(selectedDate, 'center'),
          makeMetaLabel('% Asistencia:'),
          makeMetaVal(`${sessionStats.rate}%`, 'center', 'DBEAFE', '1E40AF'),
          makeMetaLabel('Total Alumnos:'),
          makeMetaVal(filteredStudents.length, 'center', 'F1F5F9'),
        ],
        // R9: Blank separator
        [],
        // R10: Table Section Header
        [
          makeSectionTitle(`LISTADO OFICIAL DE ESTUDIANTES - ${filteredStudents.length} ALUMNOS EN LISTA`),
          emptyCell,
          emptyCell,
          emptyCell,
          emptyCell,
          emptyCell,
          emptyCell,
          emptyCell,
        ],
        // R11: Column Headers (Row index 10)
        [
          makeColHeader('N°'),
          makeColHeader('Nombre del Estudiante'),
          makeColHeader('Documento de Identidad'),
          makeColHeader('Grado / Grupo'),
          makeColHeader('Asignatura'),
          makeColHeader('Fecha'),
          makeColHeader('Estado de Asistencia'),
          makeColHeader('Observaciones y Novedades'),
        ],
      ];

      // Append student rows
      filteredStudents.forEach((student, index) => {
        const isEven = index % 2 === 1;
        const rec = sessionAttendanceMap.get(student.id);
        const notes = rec?.notes?.trim() || 'Sin observaciones';

        rows.push([
          makeData(index + 1, 'center', isEven, true),
          makeData(student.name, 'left', isEven, true),
          makeData(student.identification_number || 'N/A', 'center', isEven),
          makeData(student.grade_level || '10° Grado', 'center', isEven),
          makeData(currentSubject?.name || 'Materia', 'left', isEven),
          makeData(selectedDate, 'center', isEven),
          makeStatus(rec?.status, isEven),
          makeData(notes, 'left', isEven),
        ]);
      });

      const wsSession = XLSX.utils.aoa_to_sheet(rows);

      // Define Cell Merges
      wsSession['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }, // Title
        { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } }, // Slogan
        { s: { r: 2, c: 0 }, e: { r: 2, c: 7 } }, // Subtitle
        { s: { r: 4, c: 0 }, e: { r: 4, c: 3 } }, // Header Left Box
        { s: { r: 4, c: 4 }, e: { r: 4, c: 7 } }, // Header Right Box
        { s: { r: 5, c: 1 }, e: { r: 5, c: 3 } }, // Asignatura value
        { s: { r: 6, c: 1 }, e: { r: 6, c: 3 } }, // Docente value
        { s: { r: 9, c: 0 }, e: { r: 9, c: 7 } }, // Table Title
      ];

      // Generous Column Widths (in characters) to prevent any truncation
      wsSession['!cols'] = [
        { wch: 14 }, // Col A: N° and labels
        { wch: 32 }, // Col B: Nombre del Estudiante
        { wch: 26 }, // Col C: Documento de Identidad
        { wch: 22 }, // Col D: Grado / Grupo
        { wch: 28 }, // Col E: Asignatura
        { wch: 16 }, // Col F: Fecha
        { wch: 24 }, // Col G: Estado de Asistencia
        { wch: 38 }, // Col H: Observaciones y Novedades
      ];

      // Row Heights (in points) for comfortable vertical spacing
      wsSession['!rows'] = [
        { hpt: 28 }, // R1
        { hpt: 20 }, // R2
        { hpt: 22 }, // R3
        { hpt: 10 }, // R4
        { hpt: 22 }, // R5
        { hpt: 22 }, // R6
        { hpt: 22 }, // R7
        { hpt: 22 }, // R8
        { hpt: 12 }, // R9
        { hpt: 22 }, // R10
        { hpt: 26 }, // R11 Headers
      ];

      XLSX.utils.book_append_sheet(wb, wsSession, 'Asistencia de Clase');

      // -------------------------------------------------------------
      // HOJA 2: Consolidado Histórico Institucional
      // -------------------------------------------------------------
      const summaryRows: any[][] = [
        [makeTitle('COLEGIO BOLÍVAR - CONSOLIDADO INSTITUCIONAL DE ASISTENCIA')],
        [makeSlogan('Donde el aprendizaje se convierte en éxito')],
        [makeSubtitle('REPORTE HISTÓRICO ACUMULADO POR ESTUDIANTE')],
        [],
        [
          makeColHeader('N°'),
          makeColHeader('Nombre del Estudiante'),
          makeColHeader('Documento de Identidad'),
          makeColHeader('Grado / Nivel'),
          makeColHeader('Sesiones Evaluadas'),
          makeColHeader('Asistencias'),
          makeColHeader('Retardos'),
          makeColHeader('Inasistencias'),
          makeColHeader('Justificados'),
          makeColHeader('Nivel de Alerta'),
        ],
      ];

      institutionalStudentSummary.forEach((item, index) => {
        const isEven = index % 2 === 1;
        const attendedSessions = Math.max(0, item.totalSessions - item.totalAbsences);

        let riskLabel = 'NORMAL (Asistencia regular)';
        let riskColor = '166534';
        let riskBg = 'DCFCE7';

        if (item.risk === 'high') {
          riskLabel = 'ALERTA ALTA (≥ 2 inasistencias)';
          riskColor = '991B1B';
          riskBg = 'FEE2E2';
        } else if (item.risk === 'medium') {
          riskLabel = 'ATENCIÓN (1 inasistencia)';
          riskColor = '92400E';
          riskBg = 'FEF3C7';
        }

        const riskCell = {
          v: riskLabel,
          t: 's',
          s: {
            font: { bold: true, sz: 10, color: { rgb: riskColor }, name: 'Calibri' },
            fill: { fgColor: { rgb: riskBg } },
            alignment: { horizontal: 'center', vertical: 'center' },
            border: borderThin,
          },
        };

        summaryRows.push([
          makeData(index + 1, 'center', isEven, true),
          makeData(item.student.name, 'left', isEven, true),
          makeData(item.student.identification_number || 'N/A', 'center', isEven),
          makeData(item.student.grade_level || '10° Grado', 'center', isEven),
          makeData(item.totalSessions, 'center', isEven),
          makeData(attendedSessions, 'center', isEven),
          makeData(item.totalLates, 'center', isEven),
          makeData(item.totalAbsences, 'center', isEven),
          makeData(item.totalExcused, 'center', isEven),
          riskCell,
        ]);
      });

      const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
      wsSummary['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } },
        { s: { r: 1, c: 0 }, e: { r: 1, c: 9 } },
        { s: { r: 2, c: 0 }, e: { r: 2, c: 9 } },
      ];

      wsSummary['!cols'] = [
        { wch: 8 },  // N°
        { wch: 32 }, // Nombre
        { wch: 26 }, // Documento
        { wch: 22 }, // Grado
        { wch: 18 }, // Sesiones
        { wch: 16 }, // Asistencias
        { wch: 16 }, // Retardos
        { wch: 16 }, // Inasistencias
        { wch: 16 }, // Justificados
        { wch: 32 }, // Alerta
      ];

      wsSummary['!rows'] = [
        { hpt: 28 },
        { hpt: 20 },
        { hpt: 22 },
        { hpt: 12 },
        { hpt: 26 },
      ];

      XLSX.utils.book_append_sheet(wb, wsSummary, 'Consolidado General');

      // Trigger instant download with .xlsx extension
      const fileName = `Asistencia_${currentSubject?.code || 'Clase'}_${selectedDate}.xlsx`;
      XLSX.writeFile(wb, fileName);
      showToast('Planilla de asistencia descargada en formato Excel (.xlsx) ordenado', 'success');
    } catch (err) {
      console.error('Error al exportar archivo Excel:', err);
      handleExportCSV();
    }
  };

  // Export to CSV with UTF-8 BOM, semicolon delimiter, and sep=; directive for full Spanish Excel compatibility
  const handleExportCSV = () => {
    const headers = ['N°', 'Estudiante', 'Identificacion', 'Grado', 'Materia', 'Fecha', 'Estado', 'Observaciones'];
    const rows = filteredStudents.map((s, index) => {
      const rec = sessionAttendanceMap.get(s.id);
      return [
        index + 1,
        `"${s.name.replace(/"/g, '""')}"`,
        `"${(s.identification_number || 'N/A').replace(/"/g, '""')}"`,
        `"${(s.grade_level || '').replace(/"/g, '""')}"`,
        `"${(currentSubject?.name || 'Materia').replace(/"/g, '""')}"`,
        `"${selectedDate}"`,
        `"${getStatusText(rec?.status)}"`,
        `"${(rec?.notes || '').replace(/"/g, '""')}"`,
      ].join(';');
    });

    // "sep=;\r\n" forces Excel to split columns on semicolon
    // \uFEFF is the UTF-8 BOM ensuring proper accents display
    const csvContent = '\uFEFFsep=;\r\n' + [headers.join(';'), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `asistencia_${currentSubject?.code || 'clase'}_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Planilla de asistencia descargada en formato CSV ordenado', 'success');
  };

  return (
    <div className="space-y-8 animate-fadeIn max-w-7xl mx-auto">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200/60 [html[data-theme=dark]_&]:border-slate-800/60">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/80 [html[data-theme=dark]_&]:text-blue-300 border border-blue-200/80 [html[data-theme=dark]_&]:border-blue-800"
            >
              {isDirectivo ? <Shield className="w-3.5 h-3.5" /> : <GraduationCap className="w-3.5 h-3.5" />}
              {isDirectivo ? 'Supervisión Directiva' : 'Módulo Docente'}
            </span>
            <span className="text-xs text-slate-400 font-medium">
              Periodo Académico Activo 2026
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 [html[data-theme=dark]_&]:text-white tracking-tight font-['Outfit']">
            {isDirectivo ? 'Consolidado Institucional de Asistencia' : 'Control de Asistencia de Aula'}
          </h1>
          <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400 mt-0.5">
            {isDirectivo
              ? 'Monitorea el índice de presencia estudiantil, alertas tempranas de deserción e inasistencias por asignatura.'
              : 'Registra de manera ágil el estado de asistencia de tus alumnos por clase y fecha lectiva.'}
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            id="btn-export-excel"
            onClick={handleExportExcel}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer min-h-[42px]"
            title="Descargar planilla ordenada en Microsoft Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>Descargar Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            id="btn-export-csv"
            onClick={handleExportCSV}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-[0.98] [html[data-theme=dark]_&]:bg-slate-800 [html[data-theme=dark]_&]:hover:bg-slate-700 text-slate-700 [html[data-theme=dark]_&]:text-slate-200 text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer min-h-[42px]"
            title="Descargar archivo CSV ordenado con punto y coma"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>CSV</span>
          </button>

          {!isDirectivo && (
            <button
              type="button"
              onClick={() => markAllAttendance(selectedSubjectId, selectedDate, 'present')}
              className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 active:scale-[0.98] [html[data-theme=dark]_&]:bg-blue-900/60 [html[data-theme=dark]_&]:hover:bg-blue-800/80 text-white text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer min-h-[42px]"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>Marcar Todos Presentes</span>
            </button>
          )}
        </div>
      </div>

      {/* Control Filters Bar */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Filter: Subject */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Materia / Asignatura:
            </label>
            <div className="relative">
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="w-full pl-3 pr-8 py-2 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {subjects.map((subj) => (
                  <option key={subj.id} value={subj.id}>
                    {subj.name} ({subj.grade_level || '10° Grado'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Filter: Date */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Fecha de la Clase:
            </label>
            <div className="relative">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Filter: Search Student */}
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Buscar Estudiante:
            </label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Filtrar por nombre o identificación..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-900 [html[data-theme=dark]_&]:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Session Stats Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800">
          <div className="p-3 rounded-2xl bg-blue-50/70 [html[data-theme=dark]_&]:bg-blue-950/40 border border-blue-200/80 [html[data-theme=dark]_&]:border-blue-800/60">
            <span className="text-[10px] uppercase font-bold text-blue-700 [html[data-theme=dark]_&]:text-blue-300 block">
              Presentes
            </span>
            <span className="text-xl font-extrabold text-blue-800 [html[data-theme=dark]_&]:text-blue-200 font-mono">
              {sessionStats.present}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-amber-50/70 [html[data-theme=dark]_&]:bg-amber-950/40 border border-amber-200/80 [html[data-theme=dark]_&]:border-amber-800/60">
            <span className="text-[10px] uppercase font-bold text-amber-700 [html[data-theme=dark]_&]:text-amber-300 block">
              Retardos
            </span>
            <span className="text-xl font-extrabold text-amber-800 [html[data-theme=dark]_&]:text-amber-200 font-mono">
              {sessionStats.late}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-sky-50/70 [html[data-theme=dark]_&]:bg-sky-950/40 border border-sky-200/80 [html[data-theme=dark]_&]:border-sky-800/60">
            <span className="text-[10px] uppercase font-bold text-sky-700 [html[data-theme=dark]_&]:text-sky-300 block">
              Justificados
            </span>
            <span className="text-xl font-extrabold text-sky-800 [html[data-theme=dark]_&]:text-sky-200 font-mono">
              {sessionStats.excused}
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-rose-50/70 [html[data-theme=dark]_&]:bg-rose-950/40 border border-rose-200/80 [html[data-theme=dark]_&]:border-rose-800/60">
            <span className="text-[10px] uppercase font-bold text-rose-700 [html[data-theme=dark]_&]:text-rose-300 block">
              Ausentes
            </span>
            <span className="text-xl font-extrabold text-rose-800 [html[data-theme=dark]_&]:text-rose-200 font-mono">
              {sessionStats.absent}
            </span>
          </div>

          <div className="col-span-2 sm:col-span-1 p-3 rounded-2xl bg-indigo-50/70 [html[data-theme=dark]_&]:bg-indigo-950/40 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800/60 flex flex-col justify-center">
            <span className="text-[10px] uppercase font-bold text-indigo-700 [html[data-theme=dark]_&]:text-indigo-300 block">
              % Asistencia
            </span>
            <span className="text-xl font-extrabold text-indigo-800 [html[data-theme=dark]_&]:text-indigo-200 font-mono">
              {sessionStats.rate}%
            </span>
          </div>
        </div>
      </div>

      {/* Main Student Attendance List */}
      <div className="bg-white [html[data-theme=dark]_&]:bg-[#0f172a] rounded-3xl border border-slate-200/80 [html[data-theme=dark]_&]:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 [html[data-theme=dark]_&]:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600 [html[data-theme=dark]_&]:text-indigo-400" />
            <h3 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
              Planilla de Asistencia ({filteredStudents.length} estudiantes)
            </h3>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 [html[data-theme=dark]_&]:bg-slate-800 text-slate-600 [html[data-theme=dark]_&]:text-slate-300">
            {currentSubject?.name} • {selectedDate}
          </span>
        </div>

        <div className="divide-y divide-slate-100 [html[data-theme=dark]_&]:divide-slate-800">
          {filteredStudents.map((std) => {
            const currentRec = sessionAttendanceMap.get(std.id);
            const status = currentRec?.status;
            const notes = currentRec?.notes || '';

            return (
              <div
                key={std.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60 [html[data-theme=dark]_&]:hover:bg-slate-900/30 transition-colors"
              >
                {/* Student Info */}
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={std.avatar}
                    alt={std.name}
                    className="w-11 h-11 rounded-2xl object-cover ring-1 ring-slate-200 [html[data-theme=dark]_&]:ring-slate-800 shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate">
                      {std.name}
                    </h4>
                    <p className="text-xs text-slate-400">
                      ID: <span className="font-mono">{std.identification_number || 'ST-2026'}</span> • {std.grade_level}
                    </p>
                  </div>
                </div>

                {/* Status Toggle Buttons & Notes */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
                  <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                    {/* Present */}
                    <button
                      type="button"
                      onClick={() => recordAttendance(std.id, selectedSubjectId, selectedDate, 'present')}
                      className={`px-3 py-2 sm:py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 min-h-[38px] ${
                        status === 'present'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-blue-50 text-blue-700 [html[data-theme=dark]_&]:bg-blue-950/50 [html[data-theme=dark]_&]:text-blue-300 hover:bg-blue-100'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Presente</span>
                    </button>

                    {/* Late */}
                    <button
                      type="button"
                      onClick={() => recordAttendance(std.id, selectedSubjectId, selectedDate, 'late')}
                      className={`px-3 py-2 sm:py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 min-h-[38px] ${
                        status === 'late'
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'bg-amber-50 text-amber-700 [html[data-theme=dark]_&]:bg-amber-950/50 [html[data-theme=dark]_&]:text-amber-300 hover:bg-amber-100'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>Retardo</span>
                    </button>

                    {/* Excused */}
                    <button
                      type="button"
                      onClick={() => recordAttendance(std.id, selectedSubjectId, selectedDate, 'excused')}
                      className={`px-3 py-2 sm:py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 min-h-[38px] ${
                        status === 'excused'
                          ? 'bg-sky-600 text-white shadow-xs'
                          : 'bg-sky-50 text-sky-700 [html[data-theme=dark]_&]:bg-sky-950/50 [html[data-theme=dark]_&]:text-sky-300 hover:bg-sky-100'
                      }`}
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Justificada</span>
                    </button>

                    {/* Absent */}
                    <button
                      type="button"
                      onClick={() => recordAttendance(std.id, selectedSubjectId, selectedDate, 'absent')}
                      className={`px-3 py-2 sm:py-1.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 min-h-[38px] ${
                        status === 'absent'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'bg-rose-50 text-rose-700 [html[data-theme=dark]_&]:bg-rose-950/50 [html[data-theme=dark]_&]:text-rose-300 hover:bg-rose-100'
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Ausente</span>
                    </button>
                  </div>

                  {/* Observation Input */}
                  <div className="w-full sm:w-52">
                    <input
                      type="text"
                      placeholder="Observación o novedad..."
                      defaultValue={notes}
                      onBlur={(e) => {
                        if (status) {
                          recordAttendance(std.id, selectedSubjectId, selectedDate, status, e.target.value);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 bg-white [html[data-theme=dark]_&]:bg-slate-900 text-slate-800 [html[data-theme=dark]_&]:text-slate-200 text-xs focus:ring-1 focus:ring-blue-500 min-h-[38px]"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* For Directivos: Institutional Risk Report */}
      {isDirectivo && (
        <section
          id="directivo-attendance-risk"
          className="p-6 rounded-3xl bg-linear-to-r from-indigo-50/70 via-purple-50/40 to-slate-50/70 [html[data-theme=dark]_&]:from-indigo-950/40 [html[data-theme=dark]_&]:via-purple-950/20 [html[data-theme=dark]_&]:to-slate-900/40 border border-indigo-200/80 [html[data-theme=dark]_&]:border-indigo-800/80 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-xs">
              <Shield className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900 [html[data-theme=dark]_&]:text-white">
                Supervisión Directiva: Control de Inasistencias & Alerta de Deserción
              </h3>
              <p className="text-xs text-slate-500 [html[data-theme=dark]_&]:text-slate-400">
                Resumen acumulado del periodo lectivo para comité de convivencia y bienestar estudiantil.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {institutionalStudentSummary.map((item) => (
              <div
                key={item.student.id}
                className="p-4 rounded-2xl bg-white [html[data-theme=dark]_&]:bg-[#0f172a] border border-slate-200 [html[data-theme=dark]_&]:border-slate-800 shadow-2xs space-y-2"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.student.avatar}
                    alt={item.student.name}
                    className="w-9 h-9 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <h5 className="text-xs font-bold text-slate-900 [html[data-theme=dark]_&]:text-white truncate">
                      {item.student.name}
                    </h5>
                    <span
                      className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                        item.risk === 'high'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : item.risk === 'medium'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {item.risk === 'high' ? 'Alerta Inasistencias' : item.risk === 'medium' ? 'Riesgo Moderado' : 'Asistencia Óptima'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100 [html[data-theme=dark]_&]:border-slate-800 font-mono">
                  <span>Ausencias: <strong className="text-rose-600">{item.totalAbsences}</strong></span>
                  <span>Retardos: <strong className="text-amber-600">{item.totalLates}</strong></span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
