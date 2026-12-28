import React, { useState, useMemo } from 'react';
import {
  CareSubScreen,
  ShiftPatientPlan,
  ClinicalDevice,
  SecurityEvent,
  HandoffEvalOption,
  SuggestedRoundAction,
  TranscriptFragment,
  NandaProblem,
} from '../../types/cuidados';
import {
  INITIAL_SHIFT_PATIENTS,
  PLAN_VIVO_HOURS,
  NANDA_CATALOG_SUGGESTIONS,
} from '../../data/cuidadosInitialData';
import { WaitingRoomDisplayModal } from './WaitingRoomDisplayModal';
import {
  BundleModal,
  CuracionModal,
  RetiroModal,
  ColocarDispositivoModal,
} from './DispositivosModals';
import { RondaEscuchaView } from './RondaEscuchaView';
import {
  Monitor,
  Plus,
  Crosshair,
  Check,
  X,
  CheckCircle2,
  Clock,
  FileText,
  Send,
} from 'lucide-react';

interface PlanDeCuidadosModuleProps {
  patients: ShiftPatientPlan[];
  selectedPatientId: string;
  onSelectPatientId: (id: string) => void;
  onUpdatePatients: React.Dispatch<React.SetStateAction<ShiftPatientPlan[]>>;
  onShowToast: (text: string, type?: 'success' | 'info' | 'warning') => void;
}

export const PlanDeCuidadosModule: React.FC<PlanDeCuidadosModuleProps> = ({
  patients,
  selectedPatientId,
  onSelectPatientId,
  onUpdatePatients,
  onShowToast,
}) => {
  const [activeScreen, setActiveScreen] = useState<CareSubScreen>('mi_turno');
  const [miTurnoLayout, setMiTurnoLayout] = useState<'list' | 'cards'>('list');
  const [isWaitingRoomOpen, setIsWaitingRoomOpen] = useState(false);

  // Dispositivos Modals state
  const [bundleDeviceId, setBundleDeviceId] = useState<string | null>(null);
  const [curacionDeviceId, setCuracionDeviceId] = useState<string | null>(null);
  const [retiroDeviceId, setRetiroDeviceId] = useState<string | null>(null);
  const [isColocarOpen, setIsColocarOpen] = useState(false);

  // Plan Vivo Modals state: 1. NOC Reassessment, 2. Intervention Point Registration, 3. Add NANDA Problem
  const [revalorarProblemId, setRevalorarProblemId] = useState<string | null>(null);
  const [revalorarScore, setRevalorarScore] = useState<number>(3);
  const [revalorarLabel, setRevalorarLabel] = useState<string>('Estable');
  const [revalorarNote, setRevalorarNote] = useState<string>('');

  const [pointModal, setPointModal] = useState<{
    problemId: string;
    interventionId: string;
    interventionLabel: string;
    hour: string;
    currentStatus?: string;
    note: string;
  } | null>(null);

  const [isAddNandaOpen, setIsAddNandaOpen] = useState(false);
  const [selectedCatalogIdx, setSelectedCatalogIdx] = useState(0);
  const [customNandaSubtitle, setCustomNandaSubtitle] = useState('Valoración clínica en turno mañana');

  // Nota de turno manual input
  const [manualShiftNote, setManualShiftNote] = useState('');

  const activePatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) || patients[0] || INITIAL_SHIFT_PATIENTS[0],
    [patients, selectedPatientId]
  );

  const updateActivePatient = (updater: (pat: ShiftPatientPlan) => ShiftPatientPlan) => {
    onUpdatePatients((prev) =>
      prev.map((pat) => (pat.id === activePatient.id ? updater(pat) : pat))
    );
  };

  const getNowHHMM = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  };

  // Count completed vs total interventions in Plan Vivo (including device bundles)
  const planVivoStats = useMemo(() => {
    let total = 0;
    let completed = 0;
    activePatient.problems.forEach((prob) => {
      prob.interventions.forEach((intv) => {
        Object.values(intv.points).forEach((pt) => {
          total += 1;
          if (pt.status === 'done') completed += 1;
        });
      });
    });
    activePatient.devices.forEach((dev) => {
      total += 1;
      if (dev.bundleCompletedInShift) completed += 1;
    });
    return { total, completed };
  }, [activePatient]);

  const pendingBundlesCount = useMemo(
    () => activePatient.devices.filter((d) => !d.bundleCompletedInShift).length,
    [activePatient.devices]
  );

  // ==========================================================================
  // HANDLERS: MI TURNO & WAITING ROOM
  // ==========================================================================
  const handleSelectPatientCard = (patientId: string) => {
    onSelectPatientId(patientId);
    setActiveScreen('plan_vivo');
  };

  const handleCallPatientInWaitingRoom = (patientId: string) => {
    onUpdatePatients((prev) =>
      prev.map((p) => {
        if (p.id === patientId) {
          return { ...p, waitingRoomState: 'Llamando ahora' };
        }
        if (p.waitingRoomState === 'Llamando ahora') {
          return { ...p, waitingRoomState: 'En atención' };
        }
        return p;
      })
    );
    const called = patients.find((p) => p.id === patientId);
    if (called) {
      onShowToast(
        `Llamando Orden #${called.turnOrderNumber} (${called.displayName}) en pantalla de sala`,
        'info'
      );
    }
  };

  // ==========================================================================
  // HANDLERS: PLAN VIVO
  // ==========================================================================
  const openRevalorarModal = (prob: NandaProblem) => {
    setRevalorarProblemId(prob.id);
    setRevalorarScore(prob.nocScore);
    setRevalorarLabel(prob.nocStatusLabel);
    setRevalorarNote('');
  };

  const handleConfirmRevalorar = () => {
    if (!revalorarProblemId) return;
    const targetProb = activePatient.problems.find((p) => p.id === revalorarProblemId);
    if (!targetProb) return;

    updateActivePatient((pat) => ({
      ...pat,
      monitoringAlert:
        pat.monitoringAlert?.problemId === revalorarProblemId
          ? { ...pat.monitoringAlert, dismissed: true }
          : pat.monitoringAlert,
      problems: pat.problems.map((p) =>
        p.id === revalorarProblemId
          ? {
            ...p,
            nocScore: revalorarScore,
            nocStatusLabel: revalorarLabel,
          }
          : p
      ),
      shiftNotes: [
        {
          id: `sn_${Date.now()}`,
          time: '10:44',
          category: 'Revaloración NOC',
          title: `${targetProb.title} (NANDA ${targetProb.code})`,
          detail: `Objetivo "${targetProb.nocOutcome}" actualizado a ${revalorarScore}/5 (${revalorarLabel}). ${revalorarNote ? `Obs: ${revalorarNote}` : ''
            }`.trim(),
          author: 'Lic. M. Paz',
        },
        ...pat.shiftNotes,
      ],
    }));

    setRevalorarProblemId(null);
    onShowToast(`Objetivo NOC actualizado a ${revalorarScore}/5`, 'success');
  };

  const handleConfirmInterventionPoint = () => {
    if (!pointModal) return;
    const { problemId, interventionId, interventionLabel, hour, note } = pointModal;

    updateActivePatient((pat) => ({
      ...pat,
      problems: pat.problems.map((prob) => {
        if (prob.id !== problemId) return prob;
        return {
          ...prob,
          interventions: prob.interventions.map((intv) => {
            if (intv.id !== interventionId) return intv;
            return {
              ...intv,
              points: {
                ...intv.points,
                [hour]: {
                  hour,
                  status: 'done',
                  performedAt: '10:44',
                  performedBy: 'Lic. M. Paz',
                  note: note.trim() || undefined,
                },
              },
            };
          }),
        };
      }),
      shiftNotes: [
        {
          id: `sn_${Date.now()}`,
          time: '10:44',
          category: 'Intervención',
          title: `${interventionLabel} (${hour})`,
          detail: note.trim() || 'Intervención realizada y acreditada en Plan vivo.',
          author: 'Lic. M. Paz',
        },
        ...pat.shiftNotes,
      ],
    }));

    setPointModal(null);
    onShowToast(`Intervención registrada (${hour}) · Lic. M. Paz`, 'success');
  };

  const handleAddNandaProblem = () => {
    const preset = NANDA_CATALOG_SUGGESTIONS[selectedCatalogIdx];
    if (!preset) return;

    const newProblem: NandaProblem = {
      id: `prob_${Date.now()}`,
      code: preset.code,
      title: preset.title,
      subtitle: customNandaSubtitle.trim() || 'Incorporado en valoración del turno',
      nocOutcome: preset.nocOutcome,
      nocScore: 3,
      nocStatusLabel: 'En seguimiento',
      interventions: [
        {
          id: `int_${Date.now()}`,
          label: preset.defaultIntervention,
          points: {
            '10:00': { hour: '10:00', status: 'now' },
            '14:00': { hour: '14:00', status: 'scheduled' },
          },
        },
      ],
    };

    updateActivePatient((pat) => ({
      ...pat,
      cardBadge: pat.problems.length === 0 ? { text: 'En seguimiento', tone: 'info' } : pat.cardBadge,
      cardNextSummary: preset.defaultIntervention,
      problems: [...pat.problems, newProblem],
      shiftNotes: [
        {
          id: `sn_${Date.now()}`,
          time: getNowHHMM(),
          category: 'Nota clínica',
          title: `Apertura NANDA ${preset.code} · ${preset.title}`,
          detail: `Objetivo NOC: ${preset.nocOutcome} (3/5). Intervención inicial: ${preset.defaultIntervention}.`,
          author: 'Lic. M. Paz',
        },
        ...pat.shiftNotes,
      ],
    }));

    setIsAddNandaOpen(false);
    onShowToast(`Problema NANDA "${preset.title}" agregado al Plan vivo`, 'success');
  };

  // ==========================================================================
  // HANDLERS: DISPOSITIVOS
  // ==========================================================================
  const handleSaveBundle = (
    deviceId: string,
    checks: Record<string, boolean>,
    allComplete: boolean
  ) => {
    const dev = activePatient.devices.find((d) => d.id === deviceId);
    if (!dev) return;

    const lineTraced = Boolean(checks.line_traced);
    updateActivePatient((pat) => ({
      ...pat,
      devices: pat.devices.map((d) =>
        d.id === deviceId
          ? {
            ...d,
            bundleChecklist: checks,
            bundleCompletedInShift: allComplete,
            lineTracedInShift: lineTraced || d.lineTracedInShift,
          }
          : d
      ),
      shiftNotes: [
        {
          id: `sn_${Date.now()}`,
          time: '10:44',
          category: 'Dispositivo',
          title: `Bundle del turno · ${dev.name}`,
          detail: allComplete
            ? `Verificación completa de los 5 puntos de seguridad (${dev.spec}).`
            : `Bundle guardado parcialmente (${Object.values(checks).filter(Boolean).length}/5 ítems verificados).`,
          author: 'Lic. M. Paz',
        },
        ...pat.shiftNotes,
      ],
    }));

    onShowToast(
      allComplete
        ? `Bundle completo registrado para ${dev.name}`
        : `Bundle parcial registrado para ${dev.name}`,
      allComplete ? 'success' : 'info'
    );
  };

  const handleReportSecurityEvent = (eventData: Omit<SecurityEvent, 'id' | 'time'>) => {
    updateActivePatient((pat) => ({
      ...pat,
      securityEvents: [
        {
          ...eventData,
          id: `sec_${Date.now()}`,
          time: '10:44',
        },
        ...pat.securityEvents,
      ],
      shiftNotes: [
        {
          id: `sn_${Date.now()}`,
          time: '10:44',
          category: 'Dispositivo',
          title: `Reporte de seguridad (${eventData.classification})`,
          detail: `${eventData.deviceTitle}: ${eventData.description}`,
          author: eventData.reportedBy,
        },
        ...pat.shiftNotes,
      ],
    }));
    onShowToast(`Evento de seguridad (${eventData.classification}) documentado`, 'warning');
  };

  const handleSaveCuracion = (data: {
    deviceId: string;
    time: string;
    maddoxScore: string;
    dressingType: string;
    observation: string;
  }) => {
    const dev = activePatient.devices.find((d) => d.id === data.deviceId);
    if (!dev) return;

    const shortMaddox = data.maddoxScore.startsWith('0')
      ? 'Maddox 0'
      : data.maddoxScore.startsWith('1')
        ? 'Maddox 1'
        : data.maddoxScore.startsWith('2')
          ? 'Maddox 2'
          : data.maddoxScore.startsWith('3')
            ? 'Maddox 3+'
            : data.maddoxScore;

    updateActivePatient((pat) => ({
      ...pat,
      devices: pat.devices.map((d) =>
        d.id === data.deviceId
          ? {
            ...d,
            lastDressingAt: `05/10 ${data.time}`,
            lastDressingBy: 'Lic. M. Paz',
            siteAssessment: shortMaddox,
          }
          : d
      ),
      shiftNotes: [
        {
          id: `sn_${Date.now()}`,
          time: data.time,
          category: 'Dispositivo',
          title: `Curación · ${dev.name} (${dev.shortLocation})`,
          detail: `Valoración: ${data.maddoxScore} · Apósito/cuidado: ${data.dressingType}.${data.observation ? ` Obs: ${data.observation}` : ''
            }`,
          author: 'Lic. M. Paz',
        },
        ...pat.shiftNotes,
      ],
    }));

    onShowToast(`Curación registrada a las ${data.time}hs`, 'success');
  };

  const handleConfirmRetiro = (data: {
    deviceId: string;
    reason: string;
    intactTip: 'Sí' | 'No';
    lengthMatches: 'Sí' | 'No';
    hemostasisCompression: boolean;
    occlusiveDressing: boolean;
  }) => {
    const dev = activePatient.devices.find((d) => d.id === data.deviceId);
    if (!dev) return;

    const summary = `Colocado ${dev.placedAt} · retirado 05/10 10:45 por Lic. M. Paz · motivo: ${data.reason.toLowerCase()} · ${data.intactTip === 'Sí' ? 'catéter íntegro' : 'punta incompleta (notificado)'
      }`;

    updateActivePatient((pat) => ({
      ...pat,
      devices: pat.devices.filter((d) => d.id !== data.deviceId),
      retiredDevices: [
        {
          id: `ret_${Date.now()}`,
          name: dev.name,
          location: dev.shortLocation,
          summary,
        },
        ...pat.retiredDevices,
      ],
      shiftNotes: [
        {
          id: `sn_${Date.now()}`,
          time: '10:45',
          category: 'Dispositivo',
          title: `Retiro de ${dev.name} (${dev.shortLocation})`,
          detail: summary,
          author: 'Lic. M. Paz',
        },
        ...pat.shiftNotes,
      ],
    }));

    onShowToast(`Dispositivo retirado · Contador DISP actualizado`, 'warning');
  };

  const handleAddDevice = (newDevice: ClinicalDevice) => {
    updateActivePatient((pat) => ({
      ...pat,
      devices: [...pat.devices, newDevice],
      shiftNotes: [
        {
          id: `sn_${Date.now()}`,
          time: '10:44',
          category: 'Dispositivo',
          title: `Colocación de ${newDevice.name}`,
          detail: `${newDevice.spec} · Uso: ${newDevice.usageLabel} · 2 identificadores verificados.`,
          author: 'Lic. M. Paz',
        },
        ...pat.shiftNotes,
      ],
    }));
    onShowToast(`Nuevo dispositivo colocado · Contador DISP actualizado`, 'success');
  };

  // ==========================================================================
  // HANDLERS: RONDA CON ESCUCHA -> HISTORIA CLÍNICA
  // ==========================================================================
  const handleConfirmRoundToHC = (payload: {
    summaryLines: string[];
    vitalFindings: string[];
    selectedActions: SuggestedRoundAction[];
    transcript: TranscriptFragment[];
  }) => {
    updateActivePatient((pat) => {
      const updatedProblems = pat.problems.map((prob) => ({
        ...prob,
        interventions: prob.interventions.map((intv) => {
          const nextPoints = { ...intv.points };
          Object.keys(nextPoints).forEach((h) => {
            if (nextPoints[h].status === 'now' || nextPoints[h].status === 'overdue') {
              nextPoints[h] = {
                ...nextPoints[h],
                status: 'done',
                performedAt: '10:50',
                performedBy: 'Lic. M. Paz',
                note: 'Acreditado desde Ronda con escucha confirmada.',
              };
            }
          });
          return { ...intv, points: nextPoints };
        }),
      }));

      const hasCvpUpdate = payload.selectedActions.some((a) => a.category === 'dispositivo');
      const updatedDevices = hasCvpUpdate
        ? pat.devices.map((d) =>
          d.name.toLowerCase().includes('catéter')
            ? {
              ...d,
              lastDressingAt: '05/10 10:50',
              lastDressingBy: 'Lic. M. Paz',
              siteAssessment: 'Maddox 0',
            }
            : d
        )
        : pat.devices;

      const summaryJoined = [
        ...payload.summaryLines,
        ...(payload.vitalFindings.length > 0
          ? [`Parámetros: ${payload.vitalFindings.join(' · ')}`]
          : []),
      ].join(' ');

      return {
        ...pat,
        cardBadge:
          pat.id === 'pat_aramburu' ? { text: 'SpO₂ 90 %', tone: 'warning' } : pat.cardBadge,
        cardNextSummary: 'Ronda matutina registrada · Próximo control 12:00',
        problems: updatedProblems,
        devices: updatedDevices,
        shiftNotes: [
          {
            id: `sn_round_${Date.now()}`,
            time: '10:50',
            category: 'Ronda con escucha',
            title: `Resumen estructurado de ronda (${payload.selectedActions.length} acciones acreditadas)`,
            detail: summaryJoined || 'Ronda clínica validada e incorporada por enfermería.',
            author: 'Lic. M. Paz',
          },
          ...pat.shiftNotes,
        ],
      };
    });

    onShowToast('Borrador de la ronda confirmado e impactado en el Plan vivo y Nota de turno', 'success');
  };

  // ==========================================================================
  // HANDLERS: PASE DE TURNO
  // ==========================================================================
  const handleEvaluateProblemHandoff = (problemId: string, evalOpt: HandoffEvalOption) => {
    updateActivePatient((pat) => ({
      ...pat,
      problems: pat.problems.map((p) =>
        p.id === problemId ? { ...p, handoffEvaluation: evalOpt } : p
      ),
    }));
  };

  const handleToggleDeviceLineTrace = (deviceId: string) => {
    updateActivePatient((pat) => ({
      ...pat,
      devices: pat.devices.map((d) =>
        d.id === deviceId ? { ...d, lineTracedInShift: !d.lineTracedInShift } : d
      ),
    }));
  };

  const handleEmergentIssueAction = (action: 'add' | 'discard') => {
    if (!activePatient.emergentIssue) return;
    const issue = activePatient.emergentIssue;

    if (action === 'discard') {
      updateActivePatient((pat) => ({
        ...pat,
        emergentIssue: pat.emergentIssue
          ? { ...pat.emergentIssue, resolvedState: 'discarded' }
          : undefined,
      }));
      onShowToast('Sugerencia del pase descartada', 'info');
      return;
    }

    const addedProblem: NandaProblem = {
      id: `prob_em_${Date.now()}`,
      code: issue.nandaCode,
      title: issue.title,
      subtitle: `${issue.quote} · ${issue.author}`,
      nocOutcome: issue.nocOutcome,
      nocScore: 2,
      nocStatusLabel: 'Nuevo en pase',
      handoffEvaluation: 'Igual',
      interventions: [
        {
          id: `int_em_${Date.now()}`,
          label: 'Contención emocional y comunicación con familiar referente',
          points: {
            '12:00': { hour: '12:00', status: 'scheduled' },
          },
        },
      ],
    };

    updateActivePatient((pat) => ({
      ...pat,
      emergentIssue: pat.emergentIssue
        ? { ...pat.emergentIssue, resolvedState: 'added' }
        : undefined,
      problems: [...pat.problems, addedProblem],
      shiftNotes: [
        {
          id: `sn_${Date.now()}`,
          time: '10:52',
          category: 'Pase de turno',
          title: `Incorporado en pase: ${issue.title} (NANDA ${issue.nandaCode})`,
          detail: `${issue.quote} — Se agrega objetivo NOC "${issue.nocOutcome}" al Plan vivo.`,
          author: 'Lic. M. Paz',
        },
        ...pat.shiftNotes,
      ],
    }));

    onShowToast(`"${issue.title}" agregado al Plan vivo`, 'success');
  };

  const evaluatedProblemsCount = activePatient.problems.filter((p) =>
    Boolean(p.handoffEvaluation)
  ).length;
  const allProblemsEvaluated =
    activePatient.problems.length > 0 &&
    evaluatedProblemsCount === activePatient.problems.length;
  const allLinesTraced = activePatient.devices.every((d) => d.lineTracedInShift);
  const canSignHandoff = allProblemsEvaluated && allLinesTraced;

  const handleSignHandoff = (role: 'outgoing' | 'incoming') => {
    if (!canSignHandoff) return;
    const nurseName = role === 'outgoing' ? 'Lic. M. Paz' : 'Lic. L. Gómez';
    updateActivePatient((pat) => ({
      ...pat,
      handoffSignedOutgoing:
        role === 'outgoing' ? { nurse: nurseName, time: '10:55' } : pat.handoffSignedOutgoing,
      handoffSignedIncoming:
        role === 'incoming' ? { nurse: nurseName, time: '10:55' } : pat.handoffSignedIncoming,
      shiftNotes: [
        {
          id: `sn_sign_${Date.now()}`,
          time: '10:55',
          category: 'Pase de turno',
          title:
            role === 'outgoing'
              ? 'Firma de entrega de guardia (Enfermería saliente)'
              : 'Firma de recepción de guardia (Enfermería entrante)',
          detail: `Pase al pie de la cama verificado (${activePatient.problems.length} problemas evaluados, líneas trazadas).`,
          author: nurseName,
        },
        ...pat.shiftNotes,
      ],
    }));
    onShowToast(`Pase de turno firmado por ${nurseName}`, 'success');
  };

  const handleAddManualShiftNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualShiftNote.trim()) return;
    updateActivePatient((pat) => ({
      ...pat,
      shiftNotes: [
        {
          id: `sn_manual_${Date.now()}`,
          time: getNowHHMM(),
          category: 'Nota clínica',
          title: 'Evolución narrativa de enfermería',
          detail: manualShiftNote.trim(),
          author: 'Lic. M. Paz',
        },
        ...pat.shiftNotes,
      ],
    }));
    setManualShiftNote('');
    onShowToast('Evolución agregada a la Nota de turno', 'success');
  };

  // Resolve active modal devices
  const activeBundleDevice =
    activePatient.devices.find((d) => d.id === bundleDeviceId) || null;
  const activeCuracionDevice =
    activePatient.devices.find((d) => d.id === curacionDeviceId) || null;
  const activeRetiroDevice =
    activePatient.devices.find((d) => d.id === retiroDeviceId) || null;

  const navItems: Array<{ id: CareSubScreen; label: string; count?: number }> = [
    { id: 'mi_turno', label: 'Mi turno' },
    { id: 'plan_vivo', label: 'Plan vivo' },
    { id: 'ronda_escucha', label: 'Ronda con escucha' },
    {
      id: 'dispositivos',
      label: 'Dispositivos',
      count: activePatient.devices.length > 0 ? activePatient.devices.length : undefined,
    },
    { id: 'pase_turno', label: 'Pase de turno' },
    { id: 'nota_turno', label: 'Nota de turno' },
  ];

  return (
    <div className="flex-1 flex min-h-0 min-w-0 overflow-hidden bg-[#f6f8fb]">
      {/* ==================================================================== */}
      {/* SECONDARY CARE PLAN SIDEBAR (Matches Screenshots 1-6 & 11) */}
      {/* ==================================================================== */}
      <nav className="w-44 sm:w-48 shrink-0  border-r border-[#d5e3d8] flex flex-col justify-between select-none">
        <div className="py-3">
          {/*<div className="px-4 pb-2 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600">
            Plan de cuidados
          </div>*/}

          <div className="space-y-0.5">
            {navItems.map((item) => {
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveScreen(item.id)}
                  className={`w-full px-4 py-1.5 text-xs flex items-center justify-between transition-colors cursor-pointer text-left ${isActive
                    ? 'bg-white text-[#1e3a8a] font-bold border-y border-r border-[#4a6cf7]'
                    : 'text-slate-800 hover:bg-white/50 font-medium'
                    }`}
                >
                  <span>{item.label}</span>
                  {item.count !== undefined && (
                    <span className="w-5 h-5 rounded-full bg-amber-200/90 text-amber-950 text-[10.5px] font-bold flex items-center justify-center tabular-nums">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        
      </nav>

      {/* ==================================================================== */}
      {/* MAIN CONTENT AREA */}
      {/* ==================================================================== */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4">
        {/* ================================================================== */}
        {/* SCREEN 1: MI TURNO + ORDEN DE TURNO */}
        {/* ================================================================== */}
        {activeScreen === 'mi_turno' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h5 className="text-base font-bold text-slate-900 m-0 tracking-tight">Mi turno</h5>
                <span className="text-xs text-slate-500 tabular-nums">
                  Turno mañana · 05/10 · 07 a 15 h · {patients.length} pacientes
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="btn-group btn-group-sm" role="group" aria-label="Vista de Mi turno">
                  <button
                    type="button"
                    onClick={() => setMiTurnoLayout('list')}
                    className={`btn ${miTurnoLayout === 'list' ? 'btn-primary' : 'btn-outline-secondary'
                      }`}
                  >
                    Lista
                  </button>
                  <button
                    type="button"
                    onClick={() => setMiTurnoLayout('cards')}
                    className={`btn ${miTurnoLayout === 'cards' ? 'btn-primary' : 'btn-outline-secondary'
                      }`}
                  >
                    Tarjetas
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsWaitingRoomOpen(true)}
                  className="btn btn-outline-primary btn-sm"
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Orden de turno (Sala de espera)</span>
                </button>
              </div>
            </div>

            {miTurnoLayout === 'list' ? (
              /* Compact Clinical Turn Order List */
              <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase">
                        <th className="p-2 w-20">Orden</th>
                        <th className="p-2 w-20">Cama</th>
                        <th className="p-2">Paciente</th>
                        <th className="p-2">Resumen del plan</th>
                        <th className="p-2">Próximo cuidado / Alerta</th>
                        <th className="p-2 w-28">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {patients.map((pat) => {
                        const isSelected = pat.id === activePatient.id;
                        const badgeToneClass =
                          pat.cardBadge.tone === 'critical'
                            ? 'bg-rose-100 text-rose-900 border-rose-300'
                            : pat.cardBadge.tone === 'warning'
                              ? 'bg-amber-100 text-amber-900 border-amber-300'
                              : pat.cardBadge.tone === 'ok'
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                : 'bg-blue-100 text-blue-900 border-blue-300';

                        const activeProbs = pat.problems.length;
                        const activeDevs = pat.devices.length;
                        const summaryLine =
                          activeProbs === 0 && activeDevs === 0
                            ? 'Sin plan todavía'
                            : [
                              activeProbs > 0
                                ? `${activeProbs} ${activeProbs === 1 ? 'problema activo' : 'problemas activos'
                                }`
                                : null,
                              activeDevs > 0
                                ? `${activeDevs} ${activeDevs === 1 ? 'dispositivo' : 'dispositivos'
                                }`
                                : null,
                            ]
                              .filter(Boolean)
                              .join(' · ');

                        return (
                          <tr
                            key={pat.id}
                            onClick={() => handleSelectPatientCard(pat.id)}
                            className={`cursor-pointer transition-colors ${isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                              }`}
                          >
                            <td className="p-2 align-middle">
                              <span className="inline-flex items-center justify-center px-2 py-0.5 rounded font-mono font-bold text-xs tabular-nums bg-slate-100 text-slate-800 border border-slate-300">
                                #{pat.turnOrderNumber}
                              </span>
                            </td>
                            <td className="p-2 align-middle font-extrabold text-slate-900 tabular-nums">
                              {pat.bed}
                            </td>
                            <td className="p-2 align-middle">
                              <div className="font-bold text-slate-900 leading-tight">
                                {pat.displayName}
                              </div>
                              <div className="text-[11px] text-slate-500 tabular-nums">
                                {pat.age} años · DNI {pat.dni} · {pat.diagnosis}
                              </div>
                            </td>
                            <td className="p-2 align-middle font-medium text-slate-700">
                              {summaryLine}
                            </td>
                            <td className="p-2 align-middle text-slate-600">
                              {pat.cardNextSummary}
                            </td>
                            <td className="p-2 align-middle">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold tabular-nums border ${badgeToneClass}`}
                              >
                                {pat.cardBadge.text}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              /* Compact Patient Turn Cards (max = p-2 internal spacing) */
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2">
                {patients.map((pat) => {
                  const isSelected = pat.id === activePatient.id;
                  const isCritical = pat.cardBadge.tone === 'critical';

                  const badgeToneClass =
                    pat.cardBadge.tone === 'critical'
                      ? 'bg-rose-100/90 text-rose-900'
                      : pat.cardBadge.tone === 'warning'
                        ? 'bg-amber-100/90 text-amber-900'
                        : pat.cardBadge.tone === 'ok'
                          ? 'bg-emerald-100/90 text-emerald-900'
                          : 'bg-blue-100 text-blue-900';

                  const activeProbs = pat.problems.length;
                  const activeDevs = pat.devices.length;
                  const summaryLine =
                    activeProbs === 0 && activeDevs === 0
                      ? 'Sin plan todavía'
                      : [
                        activeProbs > 0
                          ? `${activeProbs} ${activeProbs === 1 ? 'problema activo' : 'problemas activos'}`
                          : null,
                        activeDevs > 0
                          ? `${activeDevs} ${activeDevs === 1 ? 'dispositivo' : 'dispositivos'}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ');

                  return (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => handleSelectPatientCard(pat.id)}
                      className={`text-left rounded-lg p-2 bg-white border transition-all cursor-pointer flex flex-col justify-between gap-1.5 shadow-2xs hover:shadow-xs ${isCritical
                        ? 'border-rose-400/90'
                        : isSelected
                          ? 'border-[#1e3a8a]'
                          : 'border-slate-200 hover:border-slate-300'
                        }`}
                    >
                      <div className="space-y-1 w-full">
                        {/* Row 1: Bed + Short Name + Alert/Status */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-baseline gap-1.5 min-w-0">
                            <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                              {pat.bed}
                            </span>
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {pat.shortName}
                            </span>
                          </div>

                          <span
                            className={`px-1.5 py-0.5 rounded text-[10.5px] font-bold tabular-nums shrink-0 ${badgeToneClass}`}
                          >
                            {pat.cardBadge.text}
                          </span>
                        </div>

                        {/* Turn Order & Basic Patient Demographics */}
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          Orden #{pat.turnOrderNumber} · {pat.age} años · DNI {pat.dni}
                        </div>

                        {/* Problems & Devices Count */}
                        <div className="text-xs font-medium text-slate-700">{summaryLine}</div>

                        {/* Next / Overdue Summary */}
                        <div className="text-[11px] text-slate-500 leading-snug">
                          {pat.cardNextSummary}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================================================================== */}
        {/* SCREEN 2: PLAN VIVO (Screenshot 2) */}
        {/* ================================================================== */}
        {activeScreen === 'plan_vivo' && (
          <div className="space-y-4">
            {/* Top Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-3">
                <h5 className="text-base font-bold text-slate-900 m-0 tracking-tight">Plan vivo</h5>
                <span className="text-xs text-slate-500 tabular-nums">
                  Turno mañana · 07 a 15 h · {planVivoStats.completed} de {planVivoStats.total}{' '}
                  intervenciones realizadas
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setIsAddNandaOpen(true)}
                  className="btn btn-outline-secondary"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar problema NANDA</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveScreen('ronda_escucha')}
                  className="btn btn-outline-primary"
                >
                  Iniciar ronda con escucha
                </button>

                <button
                  type="button"
                  onClick={() => setActiveScreen('pase_turno')}
                  className="btn btn-primary"
                >
                  Pase de turno
                </button>
              </div>
            </div>

            {/* Monitoring Alert Banner (Screenshot 2) */}
            {activePatient.monitoringAlert && !activePatient.monitoringAlert.dismissed && (
              <div className="rounded-xl bg-white border border-teal-500/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2.5 text-xs text-slate-800">
                  <Crosshair className="w-4 h-4 text-teal-700 shrink-0" />
                  <span>
                    <strong className="font-bold">
                      Monitoreo {activePatient.monitoringAlert.time}: SpO₂ 88 %
                    </strong>{' '}
                    con O₂ a 2 L. El objetivo &ldquo;Intercambio gaseoso&rdquo; está en 3/5. ¿Revalorás el problema?
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      updateActivePatient((pat) => ({
                        ...pat,
                        monitoringAlert: pat.monitoringAlert
                          ? { ...pat.monitoringAlert, dismissed: true }
                          : undefined,
                      }))
                    }
                    className="btn btn-outline-secondary btn-sm"
                  >
                    Más tarde
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = activePatient.problems.find(
                        (p) => p.id === activePatient.monitoringAlert?.problemId
                      );
                      if (target) openRevalorarModal(target);
                    }}
                    className="btn btn-primary btn-sm"
                  >
                    Revalorar ahora
                  </button>
                </div>
              </div>
            )}

            {/* NANDA · NOC & HOURLY MATRIX TABLE */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-600 bg-slate-50/70">
                      <th className="py-2.5 px-4 w-[320px] uppercase tracking-wide">
                        Problema NANDA · Objetivo NOC
                      </th>
                      {PLAN_VIVO_HOURS.map((h) => (
                        <th
                          key={h}
                          className={`py-2.5 px-3 font-mono tabular-nums ${h === '10:00'
                            ? 'bg-[#e8edfb] text-[#1e3a8a] font-extrabold'
                            : 'text-slate-600'
                            }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-200">
                    {/* Group Header: PROBLEMAS ACTIVOS · NANDA */}
                    <tr className="bg-slate-50/90">
                      <td
                        colSpan={PLAN_VIVO_HOURS.length + 1}
                        className="py-2 px-4 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600"
                      >
                        Problemas activos · NANDA
                      </td>
                    </tr>

                    {activePatient.problems.length === 0 ? (
                      <tr>
                        <td
                          colSpan={PLAN_VIVO_HOURS.length + 1}
                          className="p-8 text-center text-xs text-slate-500"
                        >
                          Esta paciente aún no tiene problemas NANDA cargados en su Plan vivo. Usá{' '}
                          <button
                            type="button"
                            onClick={() => setIsAddNandaOpen(true)}
                            className="btn btn-outline-primary btn-sm mx-1"
                          >
                            Agregar problema NANDA
                          </button>{' '}
                          para iniciar la valoración.
                        </td>
                      </tr>
                    ) : (
                      activePatient.problems.map((prob) => (
                        <tr key={prob.id} className="align-top">
                          {/* Left Problem & NOC Goal Cell */}
                          <td className="p-4 border-r border-slate-200 space-y-2">
                            <div className="flex items-baseline gap-2 flex-wrap">
                              <span className="text-sm font-bold text-slate-900">
                                {prob.title}
                              </span>
                              <span className="text-xs font-mono text-slate-400 tabular-nums">
                                {prob.code}
                              </span>
                            </div>

                            <div className="text-xs text-slate-500 leading-snug">
                              {prob.subtitle}
                            </div>

                            {/* NOC 5-bar scale */}
                            <div className="flex items-center gap-2 flex-wrap pt-0.5">
                              <span className="text-xs text-slate-700">{prob.nocOutcome}</span>
                              <div
                                className="inline-flex items-end gap-0.5 h-3.5"
                                title={`Puntaje NOC ${prob.nocScore} de 5`}
                              >
                                {[1, 2, 3, 4, 5].map((bar) => (
                                  <span
                                    key={bar}
                                    style={{ height: `${35 + bar * 13}%` }}
                                    className={`w-1.5 rounded-[1px] ${bar <= prob.nocScore ? 'bg-[#3b5bdb]' : 'bg-slate-200'
                                      }`}
                                  />
                                ))}
                              </div>
                              <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded tabular-nums">
                                {prob.nocStatusLabel} · {prob.nocScore}/5
                              </span>
                            </div>

                            <div className="pt-1">
                              <button
                                type="button"
                                onClick={() => openRevalorarModal(prob)}
                                className="btn btn-outline-secondary btn-sm"
                              >
                                Revalorar
                              </button>
                            </div>
                          </td>

                          {/* Right Hourly Interventions Matrix */}
                          <td colSpan={PLAN_VIVO_HOURS.length} className="p-0 align-middle">
                            <div className="divide-y divide-slate-100">
                              {prob.interventions.map((intv) => (
                                <div key={intv.id} className="py-2.5">
                                  <div className="px-3 pb-1.5 text-xs text-slate-600 font-medium">
                                    {intv.label}
                                  </div>
                                  <div className="grid grid-cols-8">
                                    {PLAN_VIVO_HOURS.map((hour, hIdx) => {
                                      const pt = intv.points[hour];
                                      const isCurrentHour = hour === '10:00';
                                      return (
                                        <div
                                          key={hour}
                                          className={`h-8 flex items-center justify-center ${hIdx < PLAN_VIVO_HOURS.length - 1
                                            ? 'border-r border-slate-100'
                                            : ''
                                            } ${isCurrentHour ? 'bg-[#eef2fc]/75' : ''}`}
                                        >
                                          {pt ? (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setPointModal({
                                                  problemId: prob.id,
                                                  interventionId: intv.id,
                                                  interventionLabel: intv.label,
                                                  hour,
                                                  currentStatus: pt.status,
                                                  note: pt.note || '',
                                                })
                                              }
                                              className="w-7 h-7 rounded-full hover:bg-slate-200/60 flex items-center justify-center cursor-pointer transition-colors"
                                              title={
                                                pt.status === 'done'
                                                  ? `Realizada (${pt.performedAt || hour}) por ${pt.performedBy || 'Lic. M. Paz'
                                                  }`
                                                  : `Registrar "${intv.label}" (${hour})`
                                              }
                                            >
                                              {pt.status === 'done' ? (
                                                <span className="w-3.5 h-3.5 rounded-full bg-emerald-700 inline-block" />
                                              ) : pt.status === 'now' ? (
                                                <span className="w-3.5 h-3.5 rounded-full border-2 border-[#1e3a8a] bg-white inline-block" />
                                              ) : pt.status === 'overdue' ? (
                                                <span className="w-3.5 h-3.5 rounded-[3px] bg-red-700 inline-block" />
                                              ) : (
                                                <span className="w-3 h-3 rounded-full border border-slate-400 bg-white inline-block" />
                                              )}
                                            </button>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setPointModal({
                                                  problemId: prob.id,
                                                  interventionId: intv.id,
                                                  interventionLabel: intv.label,
                                                  hour,
                                                  note: '',
                                                })
                                              }
                                              className="w-6 h-6 rounded-full opacity-0 hover:opacity-100 hover:bg-slate-200/70 text-slate-400 flex items-center justify-center cursor-pointer transition-opacity"
                                              title={`Agregar registro en ${hour}`}
                                            >
                                              <Plus className="w-3 h-3" />
                                            </button>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}

                    {/* Group Header: DISPOSITIVOS · BUNDLE POR TURNO */}
                    {activePatient.devices.length > 0 && (
                      <>
                        <tr className="bg-slate-50/90">
                          <td
                            colSpan={PLAN_VIVO_HOURS.length + 1}
                            className="py-2 px-4 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600"
                          >
                            Dispositivos · Bundle por turno
                          </td>
                        </tr>

                        {activePatient.devices.map((dev) => (
                          <tr key={dev.id} className="align-top">
                            <td className="p-4 border-r border-slate-200 space-y-1.5">
                              <div className="flex items-baseline gap-2 flex-wrap">
                                <span className="text-sm font-bold text-slate-900">
                                  {dev.name} · {dev.shortLocation}
                                </span>
                                <span className="text-xs text-slate-500 tabular-nums">
                                  día {dev.dayCount}
                                </span>
                              </div>
                              <div className="text-xs text-slate-500 tabular-nums">
                                Última curación {dev.lastDressingAt} · {dev.siteAssessment}
                              </div>
                              <div className="pt-1 flex items-center justify-between gap-2">
                                <span
                                  className={`text-[11px] font-bold px-2 py-0.5 rounded ${dev.bundleCompletedInShift
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : 'bg-amber-100 text-amber-900'
                                    }`}
                                >
                                  Bundle: {dev.bundleCompletedInShift ? 'Verificado' : 'Pendiente'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setActiveScreen('dispositivos')}
                                  className="btn btn-outline-secondary btn-sm"
                                >
                                  Ver dispositivo
                                </button>
                              </div>
                            </td>

                            <td colSpan={PLAN_VIVO_HOURS.length} className="p-0 align-middle">
                              <div className="py-3">
                                <div className="px-3 pb-1.5 text-xs text-slate-600 font-medium">
                                  Bundle del turno ·{' '}
                                  {dev.bundleCompletedInShift ? 'verificado' : 'pendiente'}
                                </div>
                                <div className="grid grid-cols-8">
                                  {PLAN_VIVO_HOURS.map((hour, hIdx) => {
                                    const isTargetHour = hour === dev.bundleScheduledHour;
                                    const isCurrentHour = hour === '10:00';
                                    return (
                                      <div
                                        key={hour}
                                        className={`h-8 flex items-center justify-center ${hIdx < PLAN_VIVO_HOURS.length - 1
                                          ? 'border-r border-slate-100'
                                          : ''
                                          } ${isCurrentHour ? 'bg-[#eef2fc]/75' : ''}`}
                                      >
                                        {isTargetHour && (
                                          <button
                                            type="button"
                                            onClick={() => setBundleDeviceId(dev.id)}
                                            className="w-7 h-7 rounded-full hover:bg-slate-200/60 flex items-center justify-center cursor-pointer"
                                            title="Abrir verificación de Bundle del turno"
                                          >
                                            {dev.bundleCompletedInShift ? (
                                              <span className="w-3.5 h-3.5 rounded-full bg-emerald-700 inline-block" />
                                            ) : (
                                              <span className="w-3.5 h-3.5 rounded-full border-2 border-[#1e3a8a] bg-white inline-block" />
                                            )}
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Legend Footer (Screenshot 2) */}
              <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <div className="flex items-center gap-4 flex-wrap">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-emerald-700 inline-block" />
                    <span>Realizada</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full border-2 border-[#1e3a8a] bg-white inline-block" />
                    <span>Ahora</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full border border-slate-400 bg-white inline-block" />
                    <span>Programada</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[2px] bg-red-700 inline-block" />
                    <span>Atrasada</span>
                  </span>
                </div>

                <span className="text-slate-500">
                  Tocá un punto para registrar la intervención con tu nombre y la hora.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* SCREEN 3: RONDA CON ESCUCHA (Screenshots 3, 4, 5) */}
        {/* ================================================================== */}
        {activeScreen === 'ronda_escucha' && (
          <RondaEscuchaView
            patient={activePatient}
            onConfirmRoundToHC={handleConfirmRoundToHC}
          />
        )}

        {/* ================================================================== */}
        {/* SCREEN 4: DISPOSITIVOS (Screenshot 6) */}
        {/* ================================================================== */}
        {activeScreen === 'dispositivos' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h5 className="text-base font-bold text-slate-900 m-0 tracking-tight">
                  Dispositivos
                </h5>
                <span className="text-xs text-slate-500 tabular-nums">
                  {activePatient.devices.length} activos · {pendingBundlesCount} con bundle pendiente en el turno
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsColocarOpen(true)}
                className="btn btn-primary"
              >
                + Colocar dispositivo
              </button>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[1fr_310px] gap-3 items-start">
              {/* Left Column: Active & Retired Devices */}
              <div className="space-y-2">
                {activePatient.devices.length === 0 ? (
                  <div className="p-4 bg-white rounded-lg border border-slate-200 text-center text-xs text-slate-500">
                    La paciente no presenta dispositivos invasivos activos en este momento.
                  </div>
                ) : (
                  activePatient.devices.map((dev) => (
                    <div
                      key={dev.id}
                      className="bg-white rounded-lg border border-slate-200 p-2 space-y-2.5 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <h5 className="text-sm font-bold text-slate-900 m-0">{dev.name}</h5>
                          <span className="text-xs text-slate-500">{dev.spec}</span>
                          {dev.originTag && (
                            <span className="text-[11px] font-semibold text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded">
                              {dev.originTag}
                            </span>
                          )}
                        </div>

                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded ${dev.bundleCompletedInShift
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-amber-100/90 text-amber-900'
                            }`}
                        >
                          {dev.bundleCompletedInShift
                            ? 'Bundle verificado en el turno'
                            : 'Bundle pendiente en el turno'}
                        </span>
                      </div>

                      {/* 4 Clinical Columns */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div>
                          <div className="text-slate-400">Colocación</div>
                          <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                            {dev.placedAt}
                          </div>
                          <div className="text-slate-500">
                            {dev.placedBy} · {dev.placedAgoLabel}
                          </div>
                        </div>

                        <div>
                          <div className="text-slate-400">Última curación</div>
                          <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                            {dev.lastDressingAt}
                          </div>
                          {dev.lastDressingBy && (
                            <div className="text-slate-500">{dev.lastDressingBy}</div>
                          )}
                        </div>

                        <div>
                          <div className="text-slate-400">Sitio</div>
                          <div className="font-bold text-slate-900 mt-0.5">{dev.siteAssessment}</div>
                          <div className="text-slate-500">{dev.usageLabel}</div>
                        </div>

                        <div>
                          <div className="text-slate-400">Seguridad</div>
                          <div className="font-bold text-slate-900 mt-0.5">
                            {dev.twoIdentifiersVerified ? '2 identificadores ✓' : 'Pendiente verificar'}
                          </div>
                          <div className="text-slate-500">
                            {dev.lineTracedInShift
                              ? 'Línea trazada en el turno ✓'
                              : 'Línea sin trazar en el turno'}
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setBundleDeviceId(dev.id)}
                          className="btn btn-primary btn-sm"
                        >
                          Bundle del turno
                        </button>
                        <button
                          type="button"
                          onClick={() => setCuracionDeviceId(dev.id)}
                          className="btn btn-outline-secondary btn-sm"
                        >
                          Registrar curación
                        </button>
                        <button
                          type="button"
                          onClick={() => setRetiroDeviceId(dev.id)}
                          className="btn btn-outline-danger btn-sm"
                        >
                          Retirar
                        </button>
                      </div>
                    </div>
                  ))
                )}

                {/* Retired Devices History */}
                {activePatient.retiredDevices.length > 0 && (
                  <div className="bg-white rounded-lg border border-slate-200 p-2 space-y-2 shadow-2xs">
                    <div className="text-xs font-bold text-slate-900 pb-1.5 border-b border-slate-100">
                      Retirados · quedan documentados
                    </div>
                    <div className="space-y-1.5">
                      {activePatient.retiredDevices.map((ret) => (
                        <div key={ret.id} className="text-xs text-slate-600 leading-relaxed">
                          <strong className="text-slate-900">
                            {ret.name} · {ret.location}
                          </strong>{' '}
                          <span className="tabular-nums">{ret.summary}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Eventos de seguridad (Screenshot 6) */}
              <div className="bg-white rounded-lg border border-slate-200 p-2 space-y-2.5 shadow-2xs">
                <div className="space-y-1.5 pb-2 border-b border-slate-100">
                  <h5 className="text-xs font-bold text-slate-900 m-0">Eventos de seguridad</h5>
                  {activePatient.securityEvents.length === 0 ? (
                    <p className="text-xs text-slate-500 m-0">Sin eventos en el turno.</p>
                  ) : (
                    <div className="space-y-1.5 pt-0.5">
                      {activePatient.securityEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="p-2 rounded bg-rose-50/70 border border-rose-200 text-xs space-y-0.5"
                        >
                          <div className="font-bold text-rose-900 flex items-center justify-between">
                            <span>{ev.classification}</span>
                            <span className="tabular-nums text-[11px]">{ev.time}</span>
                          </div>
                          <div className="text-slate-800">{ev.description}</div>
                          <div className="text-[11px] text-slate-500">{ev.deviceTitle}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1 text-[11px] text-slate-600 leading-relaxed">
                  <div className="font-bold text-slate-800">Cómo se clasifica</div>
                  <div>Cuasi-falla: no llegó a la paciente.</div>
                  <div>Evento adverso: llegó, con daño nulo o leve.</div>
                  <div>
                    Evento centinela (Joint Commission): muerte, daño grave o permanente. La retención no intencional de un objeto extraño y el procedimiento en paciente equivocado son centinela siempre.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* SCREEN 5: PASE DE TURNO (Screenshot 11) */}
        {/* ================================================================== */}
        {activeScreen === 'pase_turno' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h5 className="text-base font-bold text-slate-900 m-0 tracking-tight">Pase de turno</h5>
              <span className="text-xs text-slate-500">
                Mañana → Tarde · al pie de la cama · Sale Lic. M. Paz · Entra Lic. L. Gómez
              </span>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-3 items-start">
              {/* Left Column: Active Problems Outcome Evaluation */}
              <div className="space-y-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-bold text-slate-900">Problemas activos</span>
                  <span className="text-xs text-slate-500 tabular-nums">
                    Evaluados {evaluatedProblemsCount} de {activePatient.problems.length}
                  </span>
                </div>

                {activePatient.problems.length === 0 ? (
                  <div className="p-4 bg-white rounded-lg border border-slate-200 text-xs text-slate-500">
                    Sin problemas NANDA activos para evaluar en el pase.
                  </div>
                ) : (
                  activePatient.problems.map((prob) => {
                    const doneList: string[] = [];

                    prob.interventions.forEach((intv) => {
                      Object.values(intv.points).forEach((pt) => {
                        if (pt.status === 'done') {
                          doneList.push(
                            `${intv.label.split('·')[0].trim()} ${pt.performedAt || pt.hour}`
                          );
                        }
                      });
                    });

                    const empeora = prob.handoffEvaluation === 'Empeoró';

                    return (
                      <div
                        key={prob.id}
                        className={`rounded-lg border border-slate-200 p-2 space-y-2 shadow-2xs raquitich ${empeora ? 'bg-rose-100 text-rose-900' : 'bg-white'
                          }`}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <i
                              className={`fa fa-alert text-danger me-1 ${empeora ? '' : 'd-none'
                                }`}
                            ></i>
                            <span className="text-sm font-bold text-slate-900">{prob.title}</span>
                            <span className="text-[11px] font-mono text-slate-400">
                              NANDA {prob.code}
                            </span>
                          </div>

                          <span className="text-xs text-slate-500 tabular-nums">
                            {prob.nocOutcome} · {prob.nocScore}/5
                          </span>
                        </div>

                        <div className="text-xs text-slate-600 leading-relaxed">
                          {doneList.length > 0
                            ? `Realizado: ${doneList.join(', ')}. ${prob.subtitle}.`
                            : `Sin intervenciones registradas en el turno. ${prob.subtitle}.`}
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {(['Mejoró', 'Igual', 'Empeoró', 'Resuelto'] as HandoffEvalOption[]).map(
                            (opt) => {
                              const selected = prob.handoffEvaluation === opt;

                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => handleEvaluateProblemHandoff(prob.id, opt)}
                                  className={`btn btn-sm ${selected
                                      ? opt === 'Resuelto'
                                        ? 'btn-success'
                                        : 'btn-primary'
                                      : 'btn-outline-secondary'
                                    }`}
                                >
                                  {opt}
                                </button>
                              );
                            }
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Right Column: Emergent Issue + Line Tracing + Afternoon Pending + Dual Signatures */}
              <div className="space-y-2.5">
              {/* SURGIÓ EN EL PASE */}
              {activePatient.emergentIssue &&
                activePatient.emergentIssue.resolvedState === 'pending' && (
                  <div className="rounded-lg bg-[#fffdf7] border border-dashed border-amber-400 p-2 space-y-2">
                    <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-800">
                      Surgió en el pase
                    </div>
                    <div className="text-xs font-bold text-slate-900">
                      {activePatient.emergentIssue.title}
                    </div>
                    <p className="text-xs text-slate-600 m-0 leading-relaxed">
                      {activePatient.emergentIssue.quote} · {activePatient.emergentIssue.author}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleEmergentIssueAction('discard')}
                        className="btn btn-outline-secondary btn-sm w-100"
                      >
                        Descartar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEmergentIssueAction('add')}
                        className="btn btn-primary btn-sm w-100"
                      >
                        Agregar al plan
                      </button>
                    </div>
                  </div>
                )}

              {/* Line Tracing */}
              {activePatient.devices.length > 0 && (
                <div className="bg-white rounded-lg border border-slate-200 p-2 space-y-2 shadow-2xs">
                  <div className="text-xs font-bold text-slate-900 leading-snug">
                    Dispositivos: trazar cada línea hasta su origen
                  </div>
                  <div className="space-y-1.5">
                    {activePatient.devices.map((dev) => (
                      <label
                        key={dev.id}
                        className="flex items-center gap-2.5 cursor-pointer select-none text-xs text-slate-700"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleDeviceLineTrace(dev.id)}
                          className={`w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${dev.lineTracedInShift
                            ? 'bg-[#1e3a8a] border-[#1e3a8a] text-white'
                            : 'bg-white border-slate-400'
                            }`}
                        >
                          {dev.lineTracedInShift && <Check className="w-3 h-3 stroke-[3]" />}
                        </button>
                        <span>
                          {dev.name} · {dev.shortLocation}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Pendientes para la tarde */}
              <div className="bg-white rounded-lg border border-slate-200 p-2 space-y-2 shadow-2xs">
                <div className="text-xs font-bold text-slate-900">Pendientes para la tarde</div>
                <div className="space-y-1.5 text-xs">
                  {activePatient.problems.flatMap((prob) =>
                    prob.interventions.flatMap((intv) =>
                      Object.values(intv.points)
                        .filter((pt) => pt.status !== 'done')
                        .map((pt) => (
                          <div
                            key={`${intv.id}-${pt.hour}`}
                            className="flex items-start gap-2"
                          >
                            <span
                              className={`px-1.5 py-0.5 rounded font-bold text-[10.5px] tabular-nums shrink-0 ${pt.status === 'overdue'
                                ? 'bg-rose-100 text-rose-900'
                                : 'bg-slate-100 text-slate-700'
                                }`}
                            >
                              {pt.status === 'overdue' ? `Atrasada ${pt.hour}` : pt.hour}
                            </span>
                            <span className="text-slate-700 leading-snug">
                              {intv.label.split('·')[0].trim()}
                            </span>
                          </div>
                        ))
                    )
                  )}

                  {activePatient.devices
                    .filter((d) => !d.bundleCompletedInShift)
                    .map((dev) => (
                      <div key={`pend-${dev.id}`} className="flex items-start gap-2">
                        <span className="px-1.5 py-0.5 rounded font-bold text-[10.5px] bg-rose-100 text-rose-900 shrink-0">
                          Bundle
                        </span>
                        <span className="text-slate-700 leading-snug">
                          {dev.name} · {dev.shortLocation}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              {/* Dual Signatures */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={!canSignHandoff || Boolean(activePatient.handoffSignedOutgoing)}
                    onClick={() => handleSignHandoff('outgoing')}
                    className={`btn btn-sm w-100 ${activePatient.handoffSignedOutgoing ? 'btn-success' : 'btn-primary'
                      }`}
                  >
                    {activePatient.handoffSignedOutgoing
                      ? `Firmado M. Paz (${activePatient.handoffSignedOutgoing.time})`
                      : 'Firmar como M. Paz (sale)'}
                  </button>

                  <button
                    type="button"
                    disabled={!canSignHandoff || Boolean(activePatient.handoffSignedIncoming)}
                    onClick={() => handleSignHandoff('incoming')}
                    className={`btn btn-sm w-100 ${activePatient.handoffSignedIncoming ? 'btn-success' : 'btn-primary'
                      }`}
                  >
                    {activePatient.handoffSignedIncoming
                      ? `Firmado L. Gómez (${activePatient.handoffSignedIncoming.time})`
                      : 'Firma L. Gómez (entra)'}
                  </button>
                </div>

                {!canSignHandoff && (
                  <p className="text-[11px] text-slate-500 m-0 leading-snug tabular-nums">
                    Para firmar: evaluá todos los problemas ({evaluatedProblemsCount}/
                    {activePatient.problems.length}) y trazá todas las líneas.
                  </p>
                )}
              </div>
            </div>
          </div>
          </div>
        )}

      {/* ================================================================== */}
      {/* SCREEN 6: NOTA DE TURNO */}
      {/* ================================================================== */}
      {activeScreen === 'nota_turno' && (
        <div className="space-y-3 max-w-4xl">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h5 className="text-base font-bold text-slate-900 m-0 tracking-tight">
                Nota de turno
              </h5>
              <span className="text-xs text-slate-500">
                Construida automáticamente con las intervenciones, dispositivos, rondas y pase del turno
              </span>
            </div>
          </div>

          {/* Add Narrative Evolution Note */}
          <form
            onSubmit={handleAddManualShiftNote}
            className="bg-white rounded-lg border border-slate-200 p-2 space-y-2 shadow-2xs"
          >
            <label className="block text-xs font-bold text-slate-800">
              Agregar observación evolutiva manual al cierre del turno
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={manualShiftNote}
                onChange={(e) => setManualShiftNote(e.target.value)}
                placeholder="Ej: Paciente descansa tranquila acompañada por su hija, tolerando dieta blanda..."
                className="flex-1 min-w-[240px] px-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-700"
              />
              <button
                type="submit"
                disabled={!manualShiftNote.trim()}
                className="btn btn-primary"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Registrar en nota</span>
              </button>
            </div>
          </form>

          {/* Chronological Entries */}
          <div className="bg-white rounded-lg border border-slate-200 divide-y divide-slate-100 shadow-2xs">
            {activePatient.shiftNotes.map((entry) => (
              <div key={entry.id} className="p-2 flex items-start gap-3 text-xs">
                <div className="font-bold text-slate-800 tabular-nums w-12 shrink-0 pt-0.5">
                  {entry.time}
                </div>
                <div className="flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-slate-900">{entry.title}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {entry.category}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-[11px] text-slate-500">{entry.author}</span>
                  </div>
                  <p className="text-slate-600 m-0 leading-relaxed">{entry.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>

      {/* ==================================================================== */ }
  {/* MODALS */ }
  {/* ==================================================================== */ }
      <WaitingRoomDisplayModal
        isOpen={isWaitingRoomOpen}
        onClose={() => setIsWaitingRoomOpen(false)}
        patients={patients}
        onCallPatient={handleCallPatientInWaitingRoom}
        onOpenPatientPlan={handleSelectPatientCard}
      />

      <BundleModal
        device={activeBundleDevice}
        onClose={() => setBundleDeviceId(null)}
        onSaveBundle={handleSaveBundle}
        onReportSecurityEvent={handleReportSecurityEvent}
      />

      <CuracionModal
        device={activeCuracionDevice}
        onClose={() => setCuracionDeviceId(null)}
        onSaveCuracion={handleSaveCuracion}
      />

      <RetiroModal
        device={activeRetiroDevice}
        onClose={() => setRetiroDeviceId(null)}
        onConfirmRetiro={handleConfirmRetiro}
      />

      <ColocarDispositivoModal
        isOpen={isColocarOpen}
        patient={activePatient}
        onClose={() => setIsColocarOpen(false)}
        onAddDevice={handleAddDevice}
      />

  {/* MODAL: REVALORAR OBJETIVO NOC */ }
  {
    revalorarProblemId && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-3"
        onClick={() => setRevalorarProblemId(null)}
      >
        <div
          className="bg-white rounded-lg shadow-2xl w-full max-w-lg overflow-hidden border border-slate-300 flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {(() => {
            const prob = activePatient.problems.find((p) => p.id === revalorarProblemId);
            if (!prob) return null;
            return (
              <>
                {/* Unified Primary Modal Header */}
                <div className="bg-[#1e3a8a] text-white px-2 py-1.5 flex items-center justify-between border-b border-blue-900">
                  <h5 className="font-bold text-sm m-0 text-white truncate">
                    Revalorar problema · {prob.title}
                  </h5>
                  <button
                    type="button"
                    onClick={() => setRevalorarProblemId(null)}
                    className="btn-close btn-close-white shrink-0"
                    aria-label="Cerrar modal"
                    title="Cerrar modal"
                  />
                </div>

                <div className="p-4 space-y-3.5">
                  <div className="px-2.5 py-1.5 rounded bg-slate-50 border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                    <span>NANDA <strong className="font-mono text-slate-800">{prob.code}</strong></span>
                    <span>Objetivo NOC: <strong className="text-slate-800">{prob.nocOutcome}</strong></span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-800">
                      Puntaje NOC actual (1 = gravemente comprometido · 5 = no comprometido)
                    </label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[1, 2, 3, 4, 5].map((sc) => (
                        <button
                          key={sc}
                          type="button"
                          onClick={() => setRevalorarScore(sc)}
                          className={`btn btn-sm w-100 tabular-nums ${revalorarScore === sc ? 'btn-primary' : 'btn-outline-secondary'
                            }`}
                        >
                          {sc} / 5
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-800">Tendencia clínica</label>
                    <div className="flex flex-wrap gap-1.5">
                      {['Deterioro', 'En seguimiento', 'Estable', 'Mejorando'].map((lbl) => (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => setRevalorarLabel(lbl)}
                          className={`btn btn-sm ${revalorarLabel === lbl ? 'btn-primary' : 'btn-outline-secondary'
                            }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-800">
                      Nota de valoración
                    </label>
                    <input
                      type="text"
                      value={revalorarNote}
                      onChange={(e) => setRevalorarNote(e.target.value)}
                      placeholder="Ej: Se ajusta flujo de cánula nasal y mejora mecánica ventilatoria..."
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-700"
                    />
                  </div>
                </div>

                <div className="px-4 py-2.5 border-t border-slate-200 flex justify-end gap-2 bg-slate-50">
                  <button
                    type="button"
                    onClick={() => setRevalorarProblemId(null)}
                    className="btn btn-outline-secondary"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmRevalorar}
                    className="btn btn-primary"
                  >
                    Guardar revaloración
                  </button>
                </div>
              </>
            );
          })()}
        </div>
      </div>
    )
  }

  {/* MODAL: REGISTRAR PUNTO DE INTERVENCIÓN EN PLAN VIVO */ }
  {
    pointModal && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-3"
        onClick={() => setPointModal(null)}
      >
        <div
          className="bg-white rounded-lg shadow-2xl w-full max-w-md overflow-hidden border border-slate-300 flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Unified Primary Modal Header */}
          <div className="bg-[#1e3a8a] text-white px-2 py-1.5 flex items-center justify-between border-b border-blue-900">
            <h5 className="font-bold text-sm m-0 text-white truncate">
              Registrar intervención · {pointModal.hour}
            </h5>
            <button
              type="button"
              onClick={() => setPointModal(null)}
              className="btn-close btn-close-white shrink-0"
              aria-label="Cerrar modal"
              title="Cerrar modal"
            />
          </div>

          <div className="p-4 space-y-3">
            <div className="px-2.5 py-1.5 rounded bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800">
              {pointModal.interventionLabel}
            </div>

            <div className="text-xs text-slate-600 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Se registrará como realizada por Lic. M. Paz en la Nota de turno.</span>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Observación clínica (opcional)
              </label>
              <input
                type="text"
                value={pointModal.note}
                onChange={(e) => setPointModal({ ...pointModal, note: e.target.value })}
                placeholder="Ej: Procedimiento bien tolerado sin signos de alarma..."
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div className="px-4 py-2.5 border-t border-slate-200 flex justify-end gap-2 bg-slate-50">
            <button
              type="button"
              onClick={() => setPointModal(null)}
              className="btn btn-outline-secondary"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirmInterventionPoint}
              className="btn btn-primary"
            >
              Confirmar realización
            </button>
          </div>
        </div>
      </div>
    )
  }

  {/* MODAL: AGREGAR PROBLEMA NANDA AL PLAN VIVO */ }
  {
    isAddNandaOpen && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-3"
        onClick={() => setIsAddNandaOpen(false)}
      >
        <div
          className="bg-white rounded-lg shadow-2xl w-full max-w-lg overflow-hidden border border-slate-300 flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Unified Primary Modal Header */}
          <div className="bg-[#1e3a8a] text-white px-2 py-1.5 flex items-center justify-between border-b border-blue-900">
            <h5 className="font-bold text-sm m-0 text-white truncate">
              Agregar diagnóstico NANDA · Objetivo NOC
            </h5>
            <button
              type="button"
              onClick={() => setIsAddNandaOpen(false)}
              className="btn-close btn-close-white shrink-0"
              aria-label="Cerrar modal"
              title="Cerrar modal"
            />
          </div>

          <div className="p-4 space-y-3.5">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800">
                Seleccioná diagnóstico NANDA
              </label>
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {NANDA_CATALOG_SUGGESTIONS.map((item, idx) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setSelectedCatalogIdx(idx)}
                    className={`w-full text-left p-2 rounded-lg border text-xs transition-colors cursor-pointer ${selectedCatalogIdx === idx
                      ? 'bg-blue-50/70 border-[#1e3a8a] text-slate-900'
                      : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                  >
                    <div className="font-bold">
                      {item.title}{' '}
                      <span className="font-mono text-slate-400">({item.code})</span>
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      NOC: {item.nocOutcome} · NIC: {item.defaultIntervention}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-800">
                Característica definitoria / contexto clínico
              </label>
              <input
                type="text"
                value={customNandaSubtitle}
                onChange={(e) => setCustomNandaSubtitle(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div className="px-4 py-2.5 border-t border-slate-200 flex justify-end gap-2 bg-slate-50">
            <button
              type="button"
              onClick={() => setIsAddNandaOpen(false)}
              className="btn btn-outline-secondary"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleAddNandaProblem}
              className="btn btn-primary"
            >
              Incorporar al Plan vivo
            </button>
          </div>
        </div>
      </div>
    )
  }
    </div >
  );
};
