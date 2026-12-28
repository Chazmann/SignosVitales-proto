import { ShiftPatientPlan, TranscriptFragment } from '../types/cuidados';

export const PLAN_VIVO_HOURS: string[] = [
  '07:00',
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
];

export const NANDA_CATALOG_SUGGESTIONS: Array<{
  code: string;
  title: string;
  nocOutcome: string;
  defaultIntervention: string;
}> = [
  {
    code: '00132',
    title: 'Dolor agudo',
    nocOutcome: 'Control del dolor',
    defaultIntervention: 'Manejo del dolor y valoración escala EVA · c/4 h',
  },
  {
    code: '00030',
    title: 'Deterioro del intercambio de gases',
    nocOutcome: 'Intercambio gaseoso',
    defaultIntervention: 'Monitorización respiratoria y oximetría · c/4 h',
  },
  {
    code: '00004',
    title: 'Riesgo de infección',
    nocOutcome: 'Control del riesgo: proceso infeccioso',
    defaultIntervention: 'Mantenimiento de dispositivos de acceso venoso',
  },
  {
    code: '00304',
    title: 'Riesgo de lesión por presión en adultos',
    nocOutcome: 'Integridad tisular: piel y membranas mucosas',
    defaultIntervention: 'Cambio de posición · prevención de UPP · c/2 h',
  },
  {
    code: '00074',
    title: 'Afrontamiento familiar comprometido',
    nocOutcome: 'Afrontamiento de los problemas de la familia',
    defaultIntervention: 'Apoyo emocional e información a la familia en visita',
  },
  {
    code: '00198',
    title: 'Trastorno del patrón del sueño',
    nocOutcome: 'Sueño y descanso nocturno',
    defaultIntervention: 'Mejorar el sueño · agrupar controles nocturnos',
  },
];

export const DEMO_BEDSIDE_TRANSCRIPT_BY_PATIENT: Record<string, TranscriptFragment[]> = {
  pat_aramburu: [
    {
      id: 'tr_1',
      time: '10:43',
      speaker: 'Enfermera',
      text: 'Buen día Florencia, ¿cómo pasaste la mañana?',
    },
    {
      id: 'tr_2',
      time: '10:44',
      speaker: 'Paciente',
      text: 'Me desperté varias veces por el dolor en la cara.',
    },
    {
      id: 'tr_3',
      time: '10:45',
      speaker: 'Paciente',
      text: 'Ahora... un cinco, más o menos.',
    },
    {
      id: 'tr_4',
      time: '10:47',
      speaker: 'Enfermera',
      text: 'Saturás 90 con la cánula a 2 litros, frecuencia 20.',
    },
    {
      id: 'tr_5',
      time: '10:50',
      speaker: 'Enfermera',
      text: 'Te vacío la bolsa y reviso la sonda, todo bien. El catéter está limpio, sin enrojecimiento; te cambio el apósito.',
    },
  ],
  pat_ferreyra: [
    {
      id: 'tr_f1',
      time: '10:43',
      speaker: 'Enfermera',
      text: 'Buen día Jorge, vamos a lateralizarte suave cuidando la cadera operada.',
    },
    {
      id: 'tr_f2',
      time: '10:45',
      speaker: 'Paciente',
      text: 'Al girar tira un poco la herida, diría un dolor 3 de 10, pero respiro bien.',
    },
    {
      id: 'tr_f3',
      time: '10:48',
      speaker: 'Enfermera',
      text: 'Piel sacra y talones íntegros, dejamos almohada abductora colocada. Vía periférica permeable sin flebitis.',
    },
  ],
  pat_luna: [
    {
      id: 'tr_l1',
      time: '10:42',
      speaker: 'Enfermera',
      text: 'Hola Camila, vengo a controlar cómo cedió la cefalea con la medicación.',
    },
    {
      id: 'tr_l2',
      time: '10:43',
      speaker: 'Paciente',
      text: 'Bajó muchísimo, ahora casi no me molesta la luz, dolor 2 sobre 10.',
    },
    {
      id: 'tr_l3',
      time: '10:45',
      speaker: 'Enfermera',
      text: 'Presión arterial 118/74, pupilas isocóricas reactivas, mantenemos ambiente tranquilo.',
    },
  ],
  pat_paz: [
    {
      id: 'tr_p1',
      time: '10:44',
      speaker: 'Enfermera',
      text: 'Bienvenido Roberto, hacemos la valoración inicial de ingreso en sala.',
    },
    {
      id: 'tr_p2',
      time: '10:45',
      speaker: 'Paciente',
      text: 'Tengo tos con algo de catarro y me agito cuando camino al baño.',
    },
    {
      id: 'tr_p3',
      time: '10:48',
      speaker: 'Enfermera',
      text: 'Temperatura 37.8, saturación 93% al aire ambiente, frecuencia respiratoria 22. Iniciamos plan respiratorio.',
    },
  ],
};

export const INITIAL_SHIFT_PATIENTS: ShiftPatientPlan[] = [
  {
    id: 'pat_aramburu',
    turnOrderNumber: '01',
    waitingRoomState: 'En atención',
    bed: '135',
    unit: 'Clínica Médica',
    shortName: 'Aramburu, M. F.',
    fullName: 'ARAMBURU MARIA FLORENCIA',
    displayName: 'Aramburu, María Florencia',
    initials: 'AM',
    dni: '34050060',
    hc: '34050060',
    age: 38,
    sex: 'Femenino',
    admissionDays: 166,
    diagnosis: 'DOLOR FACIAL',
    cardBadge: {
      text: 'SpO₂ 88 %',
      tone: 'critical',
    },
    cardNextSummary: 'Atrasado: Mantenimiento de dispositivos de acceso venoso',
    monitoringAlert: {
      id: 'alert_spo2_aramburu',
      time: '10:35',
      message:
        'Monitoreo 10:35: SpO₂ 88 % con O₂ a 2 L. El objetivo "Intercambio gaseoso" está en 3/5. ¿Revalorás el problema?',
      problemId: 'prob_aramburu_1',
      dismissed: false,
    },
    problems: [
      {
        id: 'prob_aramburu_1',
        code: '00030',
        title: 'Deterioro del intercambio de gases',
        subtitle: 'SpO₂ 92 % (07:30) · O₂ cánula 2 L · desde Emergencias',
        nocOutcome: 'Intercambio gaseoso',
        nocScore: 3,
        nocStatusLabel: 'Estable',
        interventions: [
          {
            id: 'int_ar_1',
            label: 'Monitorización respiratoria · c/4 h',
            points: {
              '08:00': {
                hour: '08:00',
                status: 'done',
                performedAt: '08:00',
                performedBy: 'Lic. M. Paz',
                note: 'FR 19 rpm, murmullo vesicular conservado.',
              },
              '12:00': {
                hour: '12:00',
                status: 'scheduled',
              },
            },
          },
          {
            id: 'int_ar_2',
            label: 'Oxigenoterapia · control c/6 h',
            points: {
              '07:00': {
                hour: '07:00',
                status: 'done',
                performedAt: '07:00',
                performedBy: 'Lic. M. Paz',
                note: 'Cánula nasal permeable a 2 L/min, humidificador verificado.',
              },
              '13:00': {
                hour: '13:00',
                status: 'scheduled',
              },
            },
          },
        ],
      },
      {
        id: 'prob_aramburu_2',
        code: '00099',
        title: 'Mantenimiento ineficaz de la salud',
        subtitle: 'Conocimiento parcial del tratamiento',
        nocOutcome: 'Conducta de fomento de la salud',
        nocScore: 2,
        nocStatusLabel: 'Estable',
        interventions: [
          {
            id: 'int_ar_3',
            label: 'Enseñanza: medicamentos prescritos',
            points: {
              '09:00': {
                hour: '09:00',
                status: 'done',
                performedAt: '09:00',
                performedBy: 'Lic. M. Paz',
                note: 'Se explican horarios de analgesia reglada y pautas de alarma.',
              },
            },
          },
          {
            id: 'int_ar_4',
            label: 'Educación para la salud',
            points: {
              '11:00': {
                hour: '11:00',
                status: 'scheduled',
              },
            },
          },
        ],
      },
      {
        id: 'prob_aramburu_3',
        code: '00004',
        title: 'Riesgo de infección',
        subtitle: 'Por dispositivos invasivos activos',
        nocOutcome: 'Control del riesgo: proceso infeccioso',
        nocScore: 4,
        nocStatusLabel: 'Estable',
        interventions: [
          {
            id: 'int_ar_5',
            label: 'Mantenimiento de dispositivos de acceso venoso',
            points: {
              '08:00': {
                hour: '08:00',
                status: 'overdue',
              },
            },
          },
          {
            id: 'int_ar_6',
            label: 'Cuidados del catéter urinario',
            points: {
              '10:00': {
                hour: '10:00',
                status: 'now',
              },
            },
          },
        ],
      },
    ],
    devices: [
      {
        id: 'dev_ar_cvp',
        name: 'Catéter venoso periférico',
        spec: '20 G · MSI · antebrazo',
        shortLocation: 'MSI · antebrazo',
        dayCount: 3,
        placedAt: '03/10 20:30',
        placedBy: 'Lic. P. Medina',
        placedAgoLabel: '2 días',
        lastDressingAt: '05/10 06:10',
        lastDressingBy: 'Lic. P. Medina',
        siteAssessment: 'Maddox 0',
        usageLabel: 'Medicación EV',
        twoIdentifiersVerified: true,
        lineTracedInShift: false,
        bundleCompletedInShift: false,
        bundleScheduledHour: '10:00',
      },
      {
        id: 'dev_ar_sv',
        name: 'Sonda vesical',
        spec: '16 Fr · Uretral',
        shortLocation: 'Uretral',
        dayCount: 1,
        originTag: 'Colocado en Emergencias',
        placedAt: '05/10 02:40',
        placedBy: 'Lic. A. Ríos',
        placedAgoLabel: 'hoy',
        lastDressingAt: 'Sin registro',
        lastDressingBy: '',
        siteAssessment: 'Sin valorar',
        usageLabel: 'Control estricto de diuresis',
        twoIdentifiersVerified: true,
        lineTracedInShift: false,
        bundleCompletedInShift: false,
        bundleScheduledHour: '10:00',
      },
    ],
    retiredDevices: [
      {
        id: 'ret_ar_1',
        name: 'Catéter venoso periférico',
        location: 'MSD · antebrazo',
        summary:
          'Colocado 01/10 09:15 · retirado 03/10 20:15 por Lic. P. Medina · motivo: flebitis grado 2 · catéter íntegro',
      },
    ],
    securityEvents: [],
    emergentIssue: {
      id: 'em_ar_1',
      nandaCode: '00074',
      title: 'Afrontamiento familiar comprometido',
      quote: '"La hija llamó tres veces, está muy angustiada."',
      author: 'Lic. M. Paz',
      nocOutcome: 'Afrontamiento de los problemas de la familia',
      resolvedState: 'pending',
    },
    shiftNotes: [
      {
        id: 'sn_ar_1',
        time: '07:00',
        category: 'Intervención',
        title: 'Oxigenoterapia · control c/6 h',
        detail: 'Paciente con cánula nasal a 2 L/min permeable, mucosas hidratadas.',
        author: 'Lic. M. Paz',
      },
      {
        id: 'sn_ar_2',
        time: '08:00',
        category: 'Intervención',
        title: 'Monitorización respiratoria · c/4 h',
        detail: 'SpO₂ basal 92 %, FR 19 rpm, sin uso de músculos accesorios.',
        author: 'Lic. M. Paz',
      },
      {
        id: 'sn_ar_3',
        time: '09:00',
        category: 'Intervención',
        title: 'Enseñanza: medicamentos prescritos',
        detail: 'Se refuerza esquema analgésico y comunicación temprana ante dolor facial.',
        author: 'Lic. M. Paz',
      },
    ],
  },
  {
    id: 'pat_ferreyra',
    turnOrderNumber: '02',
    waitingRoomState: 'Próximo turno',
    bed: '137',
    unit: 'Clínica Médica',
    shortName: 'Ferreyra, J.',
    fullName: 'FERREYRA JORGE ALBERTO',
    displayName: 'Ferreyra, Jorge Alberto',
    initials: 'JF',
    dni: '16482910',
    hc: '16482910',
    age: 64,
    sex: 'Masculino',
    admissionDays: 4,
    diagnosis: 'POST-OPERATORIO ARTROPLASTIA CADERA',
    cardBadge: {
      text: '11:00',
      tone: 'warning',
    },
    cardNextSummary: 'Cambio de posición · prevención de UPP',
    problems: [
      {
        id: 'prob_fe_1',
        code: '00085',
        title: 'Deterioro de la movilidad física',
        subtitle: 'Restricción postural post-quirúrgica · miembro inferior derecho',
        nocOutcome: 'Movilidad articular y transferencia',
        nocScore: 3,
        nocStatusLabel: 'En progreso',
        interventions: [
          {
            id: 'int_fe_1',
            label: 'Cambio de posición · prevención de UPP · c/3 h',
            points: {
              '08:00': {
                hour: '08:00',
                status: 'done',
                performedAt: '08:05',
                performedBy: 'Lic. M. Paz',
              },
              '11:00': {
                hour: '11:00',
                status: 'scheduled',
              },
              '14:00': {
                hour: '14:00',
                status: 'scheduled',
              },
            },
          },
        ],
      },
      {
        id: 'prob_fe_2',
        code: '00304',
        title: 'Riesgo de lesión por presión en adultos',
        subtitle: 'Escala Braden 14 · protección de talones activa',
        nocOutcome: 'Integridad tisular: piel y membranas mucosas',
        nocScore: 4,
        nocStatusLabel: 'Estable',
        interventions: [
          {
            id: 'int_fe_2',
            label: 'Vigilancia de la piel y puntos de apoyo',
            points: {
              '09:00': {
                hour: '09:00',
                status: 'done',
                performedAt: '09:10',
                performedBy: 'Lic. M. Paz',
              },
              '13:00': {
                hour: '13:00',
                status: 'scheduled',
              },
            },
          },
        ],
      },
    ],
    devices: [
      {
        id: 'dev_fe_cvp',
        name: 'Catéter venoso periférico',
        spec: '18 G · MSD · antebrazo',
        shortLocation: 'MSD · antebrazo',
        dayCount: 2,
        placedAt: '04/10 08:00',
        placedBy: 'Lic. M. Paz',
        placedAgoLabel: 'ayer',
        lastDressingAt: '05/10 07:30',
        lastDressingBy: 'Lic. M. Paz',
        siteAssessment: 'Maddox 0',
        usageLabel: 'Profilaxis antibiótica y analgesia EV',
        twoIdentifiersVerified: true,
        lineTracedInShift: true,
        bundleCompletedInShift: true,
        bundleScheduledHour: '08:00',
      },
    ],
    retiredDevices: [],
    securityEvents: [],
    shiftNotes: [
      {
        id: 'sn_fe_1',
        time: '08:05',
        category: 'Intervención',
        title: 'Cambio de posición · prevención de UPP',
        detail: 'Se rota en bloque con almohada abductora. Buena tolerancia hemodinámica.',
        author: 'Lic. M. Paz',
      },
    ],
  },
  {
    id: 'pat_luna',
    turnOrderNumber: '03',
    waitingRoomState: 'En espera',
    bed: '138',
    unit: 'Clínica Médica',
    shortName: 'Luna, C.',
    fullName: 'LUNA CAMILA BELEN',
    displayName: 'Luna, Camila Belén',
    initials: 'CL',
    dni: '39811204',
    hc: '39811204',
    age: 29,
    sex: 'Femenino',
    admissionDays: 2,
    diagnosis: 'CEFALEA AGUDA EN ESTUDIO',
    cardBadge: {
      text: 'Al día',
      tone: 'ok',
    },
    cardNextSummary: 'Próximo: 12:00 control del dolor',
    problems: [
      {
        id: 'prob_lu_1',
        code: '00132',
        title: 'Dolor agudo',
        subtitle: 'Cefalea hemicraneana fotofóbica · EVA actual 2/10',
        nocOutcome: 'Control del dolor',
        nocScore: 4,
        nocStatusLabel: 'Mejorando',
        interventions: [
          {
            id: 'int_lu_1',
            label: 'Manejo del dolor · valoración escala EVA c/4 h',
            points: {
              '08:00': {
                hour: '08:00',
                status: 'done',
                performedAt: '08:00',
                performedBy: 'Lic. M. Paz',
                note: 'EVA 2/10 tras analgesia reglada.',
              },
              '12:00': {
                hour: '12:00',
                status: 'scheduled',
              },
            },
          },
        ],
      },
    ],
    devices: [],
    retiredDevices: [],
    securityEvents: [],
    shiftNotes: [
      {
        id: 'sn_lu_1',
        time: '08:00',
        category: 'Intervención',
        title: 'Valoración del dolor EVA',
        detail: 'Paciente descansando en penumbra, refiere alivio franco (EVA 2/10).',
        author: 'Lic. M. Paz',
      },
    ],
  },
  {
    id: 'pat_paz',
    turnOrderNumber: '04',
    waitingRoomState: 'En espera',
    bed: '140',
    unit: 'Clínica Médica',
    shortName: 'Paz, R.',
    fullName: 'PAZ ROBERTO CARLOS',
    displayName: 'Paz, Roberto Carlos',
    initials: 'RP',
    dni: '11209455',
    hc: '11209455',
    age: 71,
    sex: 'Masculino',
    admissionDays: 1,
    diagnosis: 'NEUMONÍA ADQUIRIDA EN LA COMUNIDAD',
    cardBadge: {
      text: 'Ingreso',
      tone: 'warning',
    },
    cardNextSummary: 'Valoración inicial completa pendiente',
    problems: [],
    devices: [],
    retiredDevices: [],
    securityEvents: [],
    shiftNotes: [
      {
        id: 'sn_pz_1',
        time: '09:50',
        category: 'Nota clínica',
        title: 'Recepción de ingreso en unidad',
        detail: 'Ingresa procedente de Guardia. Pendiente apertura del Plan vivo NANDA/NOC.',
        author: 'Lic. M. Paz',
      },
    ],
  },
];
