import { TimeColumn, VitalRecordValue, ValidationStatus, VitalSignDefinition } from '../types/clinical';

export function validateVitalValue(vitalDef: VitalSignDefinition, rawValue: string | number): ValidationStatus {
  if (!vitalDef.ranges) return 'normal';
  const val = typeof rawValue === 'number' ? rawValue : parseFloat(String(rawValue).replace(',', '.'));
  if (isNaN(val)) return 'normal';

  const { minCritical, minWarn, maxWarn, maxCritical } = vitalDef.ranges;

  if (val <= minCritical || val >= maxCritical) {
    return 'critical';
  }
  if (val <= minWarn || val >= maxWarn) {
    return 'warning';
  }
  return 'normal';
}

export function validateBloodPressure(bpStr: string): { status: ValidationStatus; systolic?: number; diastolic?: number } {
  const parts = bpStr.split('/');
  if (parts.length !== 2) return { status: 'normal' };
  const sys = parseInt(parts[0].trim(), 10);
  const dia = parseInt(parts[1].trim(), 10);
  if (isNaN(sys) || isNaN(dia)) return { status: 'normal' };

  if (sys < 80 || sys >= 160 || dia < 50 || dia >= 100) {
    return { status: 'critical', systolic: sys, diastolic: dia };
  }
  if (sys < 90 || sys >= 140 || dia < 60 || dia >= 90) {
    return { status: 'warning', systolic: sys, diastolic: dia };
  }
  return { status: 'normal', systolic: sys, diastolic: dia };
}

export function calculateMAP(sys: number, dia: number): number {
  return Math.round((2 * dia + sys) / 3);
}

export function formatClinicalDateTime(d: Date) {
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');

  return {
    label: `${hours}${minutes}`,
    fullTime: `${hours}:${minutes}`,
    timeHsStr: `${hours}:${minutes}hs`,
    dateStr: `${day}/${month}/${year}`,
    dateTimeStr: `${day}/${month}/${year} ${hours}:${minutes}`,
  };
}

/**
 * Generates coherent clinical flowsheets with 6 historical measurements
 * preceding the current local time, where the current time is preloaded as the
 * candidate new record (Carga Directa).
 */
export function generateCoherentInitialFlowsheets(referenceDate: Date = new Date()) {
  const tCurrent = new Date(referenceDate);

  // 6 historical time intervals prior to current local time showing post-op evolution:
  const offsetsMinutes = [
    28 * 60 + 15, // col1: ~28h ago (immediate post-op baseline, mild hypothermia & tachypnea)
    21 * 60 + 30, // col2: ~21.5h ago (re-warming & mild pressor response)
    14 * 60 + 45, // col3: ~14.75h ago (acute febrile spike + reactive tachycardia & BP/glucose rise)
    9 * 60 + 20,  // col4: ~9.3h ago (defervescence post-antipyretic)
    4 * 60 + 15,  // col5: ~4.25h ago (morning control, mild systolic & glycemic elevation)
    50,           // col6: ~50m ago (recent stabilization within normal parameters)
  ];

  const histInfos = offsetsMinutes.map((mins) =>
    formatClinicalDateTime(new Date(tCurrent.getTime() - mins * 60 * 1000))
  );
  const curInfo = formatClinicalDateTime(tCurrent);

  const histSnapshots = [
    {
      filedBy: 'Lic. Antonela Villavicencio, RN',
      temp: 35.8,
      tempStatus: 'warning' as ValidationStatus,
      tempSrc: 'Axilar',
      hr: 62,
      hrStatus: 'normal' as ValidationStatus,
      hrSrc: 'Monitor',
      resp: 22,
      respStatus: 'warning' as ValidationStatus,
      sys: 110,
      dia: 72,
      bpStatus: 'normal' as ValidationStatus,
      spo2: 92,
      spo2Status: 'warning' as ValidationStatus,
      pain: 3,
      painStatus: 'normal' as ValidationStatus,
      glucose: 98,
      glucoseStatus: 'normal' as ValidationStatus,
      notes: 'Ingreso post-quirúrgico inmediato. Hipotermia leve y desaturación basal corregida con cánula nasal.',
    },
    {
      filedBy: 'Lic. Antonela Villavicencio, RN',
      temp: 36.8,
      tempStatus: 'normal' as ValidationStatus,
      tempSrc: 'Axilar',
      hr: 76,
      hrStatus: 'normal' as ValidationStatus,
      hrSrc: 'Monitor',
      resp: 17,
      respStatus: 'normal' as ValidationStatus,
      sys: 132,
      dia: 84,
      bpStatus: 'normal' as ValidationStatus,
      spo2: 96,
      spo2Status: 'normal' as ValidationStatus,
      pain: 2,
      painStatus: 'normal' as ValidationStatus,
      glucose: 102,
      glucoseStatus: 'normal' as ValidationStatus,
      notes: 'Recuperación térmica adecuada.',
    },
    {
      filedBy: 'Sidney Pecorino, RN',
      temp: 38.6,
      tempStatus: 'critical' as ValidationStatus,
      tempSrc: 'Oral',
      hr: 106,
      hrStatus: 'warning' as ValidationStatus,
      hrSrc: 'Monitor',
      resp: 20,
      respStatus: 'normal' as ValidationStatus,
      sys: 142,
      dia: 90,
      bpStatus: 'warning' as ValidationStatus,
      spo2: 95,
      spo2Status: 'normal' as ValidationStatus,
      pain: 5,
      painStatus: 'warning' as ValidationStatus,
      glucose: 148,
      glucoseStatus: 'warning' as ValidationStatus,
      notes: 'Pico febril nocturno con respuesta simpática (FC y TA elevadas). Se administra Paracetamol 1g EV.',
    },
    {
      filedBy: 'Sidney Pecorino, RN',
      temp: 37.8,
      tempStatus: 'warning' as ValidationStatus,
      tempSrc: 'Oral',
      hr: 74,
      hrStatus: 'normal' as ValidationStatus,
      hrSrc: 'Monitor',
      resp: 15,
      respStatus: 'normal' as ValidationStatus,
      sys: 116,
      dia: 75,
      bpStatus: 'normal' as ValidationStatus,
      spo2: 99,
      spo2Status: 'normal' as ValidationStatus,
      pain: 2,
      painStatus: 'normal' as ValidationStatus,
      glucose: 94,
      glucoseStatus: 'normal' as ValidationStatus,
      notes: 'Curva térmica en descenso tras antitérmico endovenoso.',
    },
    {
      filedBy: 'Sidney Pecorino, RN',
      temp: 37.2,
      tempStatus: 'normal' as ValidationStatus,
      tempSrc: 'Axilar',
      hr: 84,
      hrStatus: 'normal' as ValidationStatus,
      hrSrc: 'Monitor',
      resp: 18,
      respStatus: 'normal' as ValidationStatus,
      sys: 135,
      dia: 86,
      bpStatus: 'normal' as ValidationStatus,
      spo2: 97,
      spo2Status: 'normal' as ValidationStatus,
      pain: 2,
      painStatus: 'normal' as ValidationStatus,
      glucose: 144,
      glucoseStatus: 'warning' as ValidationStatus,
      notes: 'Control matutino post-desayuno.',
    },
    {
      filedBy: 'Dr. Aldo Arpaia',
      temp: 36.7,
      tempStatus: 'normal' as ValidationStatus,
      tempSrc: 'Axilar',
      hr: 78,
      hrStatus: 'normal' as ValidationStatus,
      hrSrc: 'Monitor',
      resp: 16,
      respStatus: 'normal' as ValidationStatus,
      sys: 120,
      dia: 78,
      bpStatus: 'normal' as ValidationStatus,
      spo2: 98,
      spo2Status: 'normal' as ValidationStatus,
      pain: 1,
      painStatus: 'normal' as ValidationStatus,
      glucose: 96,
      glucoseStatus: 'normal' as ValidationStatus,
      notes: 'Paciente lúcido, afebril, hemodinámicamente compensado.',
    },
  ];

  const columns: TimeColumn[] = [
    ...histInfos.map((info, idx) => ({
      id: `col_hist_${idx + 1}_${info.label}`,
      label: info.label,
      fullTime: info.fullTime,
      timeHsStr: info.timeHsStr,
      dateStr: info.dateStr,
      filedBy: histSnapshots[idx].filedBy,
    })),
    {
      id: `col_curr_${curInfo.label}`,
      label: curInfo.label,
      fullTime: curInfo.fullTime,
      timeHsStr: curInfo.timeHsStr,
      dateStr: curInfo.dateStr,
      isCurrent: true,
      filedBy: 'Sidney Pecorino, RN',
    },
  ];

  const records: VitalRecordValue[] = [];

  histSnapshots.forEach((snap, idx) => {
    const info = histInfos[idx];
    const colId = columns[idx].id;
    const mapVal = calculateMAP(snap.sys, snap.dia);

    records.push(
      {
        id: `rec_${idx}_temp`,
        columnId: colId,
        vitalId: 'temp',
        value: snap.temp,
        status: snap.tempStatus,
        sourceUsed: snap.tempSrc,
        recordedBy: snap.filedBy,
        recordedAt: info.dateTimeStr,
        notes: snap.notes,
      },
      {
        id: `rec_${idx}_temp_src`,
        columnId: colId,
        vitalId: 'temp_source',
        value: snap.tempSrc,
        status: 'normal',
        recordedBy: snap.filedBy,
        recordedAt: info.dateTimeStr,
      },
      {
        id: `rec_${idx}_hr`,
        columnId: colId,
        vitalId: 'hr',
        value: snap.hr,
        status: snap.hrStatus,
        sourceUsed: snap.hrSrc,
        recordedBy: snap.filedBy,
        recordedAt: info.dateTimeStr,
      },
      {
        id: `rec_${idx}_hr_src`,
        columnId: colId,
        vitalId: 'hr_source',
        value: snap.hrSrc,
        status: 'normal',
        recordedBy: snap.filedBy,
        recordedAt: info.dateTimeStr,
      },
      {
        id: `rec_${idx}_resp`,
        columnId: colId,
        vitalId: 'resp',
        value: snap.resp,
        status: snap.respStatus,
        recordedBy: snap.filedBy,
        recordedAt: info.dateTimeStr,
      },
      {
        id: `rec_${idx}_bp`,
        columnId: colId,
        vitalId: 'bp',
        value: `${snap.sys}/${snap.dia}`,
        systolic: snap.sys,
        diastolic: snap.dia,
        status: snap.bpStatus,
        recordedBy: snap.filedBy,
        recordedAt: info.dateTimeStr,
      },
      {
        id: `rec_${idx}_map`,
        columnId: colId,
        vitalId: 'map',
        value: mapVal,
        status: 'normal',
        recordedBy: snap.filedBy,
        recordedAt: info.dateTimeStr,
      },
      {
        id: `rec_${idx}_spo2`,
        columnId: colId,
        vitalId: 'spo2',
        value: snap.spo2,
        status: snap.spo2Status,
        recordedBy: snap.filedBy,
        recordedAt: info.dateTimeStr,
      },
      {
        id: `rec_${idx}_pain`,
        columnId: colId,
        vitalId: 'pain',
        value: snap.pain,
        status: snap.painStatus,
        recordedBy: snap.filedBy,
        recordedAt: info.dateTimeStr,
      },
      {
        id: `rec_${idx}_glucose`,
        columnId: colId,
        vitalId: 'glucose',
        value: snap.glucose,
        status: snap.glucoseStatus,
        recordedBy: snap.filedBy,
        recordedAt: info.dateTimeStr,
      }
    );
  });

  return {
    columns,
    records,
    currentColumnId: columns[columns.length - 1].id,
  };
}

// Default export initialized dynamically with current local time
const defaultInit = generateCoherentInitialFlowsheets();
export const INITIAL_COLUMNS: TimeColumn[] = defaultInit.columns;
export const INITIAL_RECORDS: VitalRecordValue[] = defaultInit.records;
