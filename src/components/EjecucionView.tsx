import React, { useState, useMemo, useRef, useCallback } from 'react';
import {
  MedicationOrder,
  CarePlanIntervention,
  ExecutionSlot,
  MarCategory,
  MarGroup,
} from '../types/ejecucion';
import {
  HOURS_LIST,
  INITIAL_MEDICATION_ORDERS,
  INITIAL_CARE_PLAN_INTERVENTIONS,
} from '../data/ejecucionData';
import {
  Plus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Clock,
  Check,
  X,
  AlertTriangle,
  User,
  ShieldCheck,
  Ban,
  Activity,
  CheckCircle2,
  FileText,
  Pill,
  Syringe,
  Wind,
  FlaskConical,
  TestTube,
  HeartHandshake,
  Sparkles,
  Layers,
  SlidersHorizontal,
} from 'lucide-react';
import { NewInterventionModal } from './NewInterventionModal';
import { AcreditacionModal } from './AcreditacionModal';
import { ComentariosEventosModal } from './ComentariosEventosModal';

interface EjecucionViewProps {
  onShowToast: (text: string, type?: 'success' | 'info' | 'warning') => void;
}

interface SubTabItem {
  id: MarCategory;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
}

const SUBTABS: SubTabItem[] = [
  { id: 'all', label: 'Todas' },
  { id: 'scheduled', label: 'Agendadas' },
  { id: 'prn', label: 'PRN' },
  { id: 'continuous', label: 'Continuas' },
  { id: 'respiratory', label: 'Respiratorias' },
  { id: 'due_overdue', label: 'Vencidos / Pendientes' },
  { id: 'blood_draw', label: 'Extracciones' },
  { id: 'chemo', label: 'Quimioterapia' },
  { id: 'care_plan', label: 'Plan de Cuidados' },
];

export const EjecucionView: React.FC<EjecucionViewProps> = ({ onShowToast }) => {
  // MAR Subtab filter
  const [selectedCategory, setSelectedCategory] = useState<MarCategory>('all');

  // Date state
  const [currentDateStr, setCurrentDateStr] = useState<string>('Viernes 16/10/2026');
  const [rawDateValue, setRawDateValue] = useState<string>('2026-10-16');

  // Groups collapse state (Active, Completed, Discontinued)
  const [isGroupActiveOpen, setIsGroupActiveOpen] = useState<boolean>(true);
  const [isGroupCompletedOpen, setIsGroupCompletedOpen] = useState<boolean>(true);
  const [isGroupDiscontinuedOpen, setIsGroupDiscontinuedOpen] = useState<boolean>(true);

  // Expanded rows state (keyed by row id)
  const [expandedRowIds, setExpandedRowIds] = useState<Record<string, boolean>>({
    med_insulin_glargine: true, // Initially expanded to show rich dossier matching Image 3
  });

  // Current highlighted hour (defaults to 12:00 as in Image 1)
  const [highlightedHour, setHighlightedHour] = useState<string>('12:00');
  const [hoveredHour, setHoveredHour] = useState<string | null>(null);

  // Shared 24-hour horizontal scroll synchronization across header + all cards
  const headerScrollRef = useRef<HTMLDivElement | null>(null);
  const cardScrollRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const currentScrollLeftRef = useRef<number>(0);
  const activeScrollSourceRef = useRef<HTMLDivElement | null>(null);
  const scrollReleaseTimerRef = useRef<number | null>(null);
  const [hasHorizontalOverflow, setHasHorizontalOverflow] = useState<boolean>(false);

  const syncScrollFrom = useCallback((sourceEl: HTMLDivElement) => {
    if (activeScrollSourceRef.current && activeScrollSourceRef.current !== sourceEl) {
      return;
    }
    activeScrollSourceRef.current = sourceEl;
    const nextLeft = sourceEl.scrollLeft;
    currentScrollLeftRef.current = nextLeft;

    if (headerScrollRef.current && headerScrollRef.current !== sourceEl) {
      headerScrollRef.current.scrollLeft = nextLeft;
    }

    cardScrollRefs.current.forEach((el) => {
      if (el !== sourceEl && el.scrollLeft !== nextLeft) {
        el.scrollLeft = nextLeft;
      }
    });

    if (scrollReleaseTimerRef.current !== null) {
      window.clearTimeout(scrollReleaseTimerRef.current);
    }
    scrollReleaseTimerRef.current = window.setTimeout(() => {
      activeScrollSourceRef.current = null;
      scrollReleaseTimerRef.current = null;
    }, 80);
  }, []);

  const setCardScrollRef = useCallback(
    (id: string) => (el: HTMLDivElement | null) => {
      if (el) {
        cardScrollRefs.current.set(id, el);
        if (el.scrollLeft !== currentScrollLeftRef.current) {
          el.scrollLeft = currentScrollLeftRef.current;
        }
      } else {
        cardScrollRefs.current.delete(id);
      }
    },
    []
  );

  const handleStepHorizontalScroll = (direction: 'left' | 'right') => {
    const container = headerScrollRef.current;
    if (!container) return;
    activeScrollSourceRef.current = null;
    const stepPx = Math.max(240, Math.round((container.scrollWidth / 24) * 6));
    const targetLeft =
      direction === 'left'
        ? Math.max(0, container.scrollLeft - stepPx)
        : Math.min(container.scrollWidth - container.clientWidth, container.scrollLeft + stepPx);
    container.scrollTo({ left: targetLeft, behavior: 'smooth' });
  };

  React.useEffect(() => {
    const el = headerScrollRef.current;
    if (!el) return;
    const checkOverflow = () => {
      setHasHorizontalOverflow(el.scrollWidth > el.clientWidth + 2);
    };
    checkOverflow();

    // Initially center around 12:00 so daytime administrations are immediately visible
    const initialIndex = HOURS_LIST.indexOf('12:00');
    if (initialIndex >= 0 && el.scrollWidth > el.clientWidth) {
      const colWidth = el.scrollWidth / HOURS_LIST.length;
      const initialLeft = Math.max(0, Math.round(colWidth * initialIndex - el.clientWidth / 2 + colWidth / 2));
      currentScrollLeftRef.current = initialLeft;
      el.scrollLeft = initialLeft;
      cardScrollRefs.current.forEach((cardEl) => {
        cardEl.scrollLeft = initialLeft;
      });
    }

    const observer = new ResizeObserver(checkOverflow);
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (scrollReleaseTimerRef.current !== null) {
        window.clearTimeout(scrollReleaseTimerRef.current);
      }
    };
  }, []);

  // Medication orders
  const [medOrders, setMedOrders] = useState<MedicationOrder[]>(() => {
    const saved = localStorage.getItem('flowsheet_med_orders_v3');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= INITIAL_MEDICATION_ORDERS.length) return parsed;
      } catch (e) {
        console.error('Error reading med orders', e);
      }
    }
    return INITIAL_MEDICATION_ORDERS;
  });

  // Care plan interventions
  const [interventions, setInterventions] = useState<CarePlanIntervention[]>(() => {
    const saved = localStorage.getItem('flowsheet_care_interventions_v3');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= INITIAL_CARE_PLAN_INTERVENTIONS.length) return parsed;
      } catch (e) {
        console.error('Error reading interventions', e);
      }
    }
    return INITIAL_CARE_PLAN_INTERVENTIONS;
  });

  // Modals state: 1. Nueva Intervención
  const [isNewInterventionOpen, setIsNewInterventionOpen] = useState<boolean>(false);

  // Modals state: 2. Modal "Acreditación"
  const [acreditacionModal, setAcreditacionModal] = useState<{
    isOpen: boolean;
    itemType: 'farmaco' | 'cuidado';
    itemId: string;
    title: string;
    subtitle?: string;
    details?: string;
    frequency: string;
    prescribedBy?: string;
    hour: string;
    currentNote?: string;
  } | null>(null);

  // Modals state: 3. Modal "Comentarios / Eventos"
  const [comentariosModal, setComentariosModal] = useState<{
    isOpen: boolean;
    itemType: 'farmaco' | 'cuidado';
    itemId: string;
    title: string;
    subtitle?: string;
    hour: string;
    slot: ExecutionSlot;
  } | null>(null);

  // Persist state
  React.useEffect(() => {
    localStorage.setItem('flowsheet_med_orders_v3', JSON.stringify(medOrders));
  }, [medOrders]);

  React.useEffect(() => {
    localStorage.setItem('flowsheet_care_interventions_v3', JSON.stringify(interventions));
  }, [interventions]);

  // Toggle individual row expansion
  const toggleRowExpansion = (id: string) => {
    setExpandedRowIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Toggle all details (Show All Details / Hide All Details - Image 1)
  const isAnyCollapsed = useMemo(() => {
    const allIds = [...medOrders.map((m) => m.id), ...interventions.map((i) => i.id)];
    return allIds.some((id) => !expandedRowIds[id]);
  }, [medOrders, interventions, expandedRowIds]);

  const toggleAllDetails = () => {
    const allIds = [...medOrders.map((m) => m.id), ...interventions.map((i) => i.id)];
    if (isAnyCollapsed) {
      const expandedMap: Record<string, boolean> = {};
      allIds.forEach((id) => {
        expandedMap[id] = true;
      });
      setExpandedRowIds(expandedMap);
      onShowToast('Se desplegaron todos los detalles de las indicaciones', 'info');
    } else {
      setExpandedRowIds({});
      onShowToast('Se contrajeron los detalles', 'info');
    }
  };

  // "Go to Now" button action (centers / highlights current hour in shared header & all cards)
  const handleGoToNow = () => {
    const now = new Date();
    const currentH = `${String(now.getHours()).padStart(2, '0')}:00`;
    setHighlightedHour(currentH);
    const hourIndex = HOURS_LIST.indexOf(currentH);
    if (headerScrollRef.current && hourIndex >= 0) {
      activeScrollSourceRef.current = null;
      const container = headerScrollRef.current;
      const colWidth = container.scrollWidth / HOURS_LIST.length;
      const targetLeft = Math.max(
        0,
        colWidth * hourIndex - container.clientWidth / 2 + colWidth / 2
      );
      container.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
    onShowToast(`Línea de tiempo ubicada en la hora actual (${currentH}hs)`, 'info');
  };

  // Handler to add new intervention from modal
  const handleAddIntervention = (newIntervention: CarePlanIntervention) => {
    setInterventions((prev) => [newIntervention, ...prev]);
    onShowToast(
      `Intervención "${newIntervention.title.slice(0, 35)}..." agregada al Plan de Cuidados`,
      'success'
    );
  };

  // Handler for Confirming Accreditation (both Medication and Care Plan)
  const handleConfirmAcreditar = (data: {
    hour: string;
    effectiveTime: string;
    actionType: 'administer' | 'suspend';
    nurseName: string;
    suspendReason?: string;
    note?: string;
  }) => {
    if (!acreditacionModal) return;
    const { itemType, itemId, hour } = acreditacionModal;

    const newEvent = {
      id: `ev_${Date.now()}`,
      datetimeStr: `${currentDateStr.split(' ')[1] || '16/10'} ${data.effectiveTime}`,
      type: (data.actionType === 'administer' ? 'Aplicado' : 'NoAplicado') as 'Aplicado' | 'NoAplicado',
      observation:
        data.actionType === 'suspend'
          ? `[SUSPENDIDO] ${data.suspendReason || 'Sin motivo detallado'}${data.note ? ` - Obs: ${data.note}` : ''}`
          : data.note || 'Acreditación realizada según indicación.',
      user: data.nurseName,
    };

    if (itemType === 'farmaco') {
      setMedOrders((prev) =>
        prev.map((order) => {
          if (order.id === itemId) {
            const prevSlot = order.slots[hour];
            const updatedEvents = [...(prevSlot?.events || []), newEvent];

            return {
              ...order,
              slots: {
                ...order.slots,
                [hour]: {
                  hour,
                  status: data.actionType === 'administer' ? 'administered' : 'suspended',
                  timeStr: data.effectiveTime,
                  hasChatNote: Boolean(data.note || data.actionType === 'suspend'),
                  note:
                    data.actionType === 'suspend'
                      ? `[SUSPENDIDO] ${data.suspendReason}${data.note ? ` - ${data.note}` : ''}`
                      : data.note || prevSlot?.note,
                  administeredBy: data.nurseName,
                  colorVariant: data.actionType === 'suspend' ? 'red' : 'green',
                  badgeText:
                    data.actionType === 'administer'
                      ? `${data.effectiveTime} Administrado`
                      : `${data.effectiveTime} Suspendido`,
                  events: updatedEvents,
                },
              },
            };
          }
          return order;
        })
      );
      onShowToast(
        data.actionType === 'administer'
          ? `Fármaco acreditado correctamente a las ${data.effectiveTime}hs`
          : `Suspensión de fármaco registrada a las ${data.effectiveTime}hs`,
        data.actionType === 'administer' ? 'success' : 'warning'
      );
    } else {
      // Care Plan
      setInterventions((prev) =>
        prev.map((interv) => {
          if (interv.id === itemId) {
            const currentSlots = interv.slots || {};
            const prevSlot = currentSlots[hour];
            const updatedEvents = [...(prevSlot?.events || []), newEvent];

            return {
              ...interv,
              status: 'En curso',
              slots: {
                ...currentSlots,
                [hour]: {
                  hour,
                  status: data.actionType === 'administer' ? 'administered' : 'suspended',
                  timeStr: data.effectiveTime,
                  hasChatNote: Boolean(data.note || data.actionType === 'suspend'),
                  note:
                    data.actionType === 'suspend'
                      ? `[SUSPENDIDO] ${data.suspendReason}${data.note ? ` - ${data.note}` : ''}`
                      : data.note || prevSlot?.note,
                  administeredBy: data.nurseName,
                  colorVariant: data.actionType === 'suspend' ? 'red' : 'green',
                  badgeText:
                    data.actionType === 'administer'
                      ? `${data.effectiveTime} Realizado`
                      : `${data.effectiveTime} Suspendido`,
                  events: updatedEvents,
                },
              },
            };
          }
          return interv;
        })
      );
      onShowToast(
        data.actionType === 'administer'
          ? `Cuidado acreditado y aplicado a las ${data.effectiveTime}hs`
          : `Suspensión de cuidado registrada a las ${data.effectiveTime}hs`,
        data.actionType === 'administer' ? 'success' : 'warning'
      );
    }
  };

  // Handler for adding a new Comment or Event in ComentariosEventosModal
  const handleAddCommentOrEvent = (eventData: {
    type: 'Comentario' | 'Incidencia' | 'Aplicado' | 'NoAplicado';
    observation: string;
    user: string;
  }) => {
    if (!comentariosModal) return;
    const { itemType, itemId, hour } = comentariosModal;

    const newEvent = {
      id: `ev_${Date.now()}`,
      datetimeStr: `${currentDateStr.split(' ')[1] || '16/10'} ${hour}`,
      type: eventData.type,
      observation: eventData.observation,
      user: eventData.user,
    };

    if (itemType === 'farmaco') {
      setMedOrders((prev) =>
        prev.map((order) => {
          if (order.id === itemId) {
            const slot = order.slots[hour];
            if (!slot) return order;
            const updatedSlot: ExecutionSlot = {
              ...slot,
              hasChatNote: true,
              note: slot.note || eventData.observation,
              events: [...(slot.events || []), newEvent],
            };
            setComentariosModal((prevModal) =>
              prevModal ? { ...prevModal, slot: updatedSlot } : null
            );
            return {
              ...order,
              slots: {
                ...order.slots,
                [hour]: updatedSlot,
              },
            };
          }
          return order;
        })
      );
    } else {
      setInterventions((prev) =>
        prev.map((interv) => {
          if (interv.id === itemId) {
            const currentSlots = interv.slots || {};
            const slot = currentSlots[hour];
            if (!slot) return interv;
            const updatedSlot: ExecutionSlot = {
              ...slot,
              hasChatNote: true,
              note: slot.note || eventData.observation,
              events: [...(slot.events || []), newEvent],
            };
            setComentariosModal((prevModal) =>
              prevModal ? { ...prevModal, slot: updatedSlot } : null
            );
            return {
              ...interv,
              slots: {
                ...currentSlots,
                [hour]: updatedSlot,
              },
            };
          }
          return interv;
        })
      );
    }

    onShowToast('Comentario registrado en el pase de guardia', 'info');
  };

  // Handler for Reverting accreditation back to pending/empty
  const handleRevertAdministration = () => {
    if (!comentariosModal) return;
    const { itemType, itemId, hour } = comentariosModal;

    if (itemType === 'farmaco') {
      setMedOrders((prev) =>
        prev.map((order) => {
          if (order.id === itemId) {
            const { [hour]: removed, ...remainingSlots } = order.slots;
            return {
              ...order,
              slots: remainingSlots,
            };
          }
          return order;
        })
      );
    } else {
      setInterventions((prev) =>
        prev.map((interv) => {
          if (interv.id === itemId) {
            const currentSlots = { ...(interv.slots || {}) };
            delete currentSlots[hour];
            return {
              ...interv,
              slots: currentSlots,
            };
          }
          return interv;
        })
      );
    }

    onShowToast(`Acreditación de las ${hour}hs anulada`, 'warning');
  };

  // Filter helper matching selected MAR subtab
  const matchesSubtab = (item: MedicationOrder | CarePlanIntervention): boolean => {
    if (selectedCategory === 'all') return true;
    if (selectedCategory === 'care_plan') {
      return 'title' in item || item.category === 'care_plan';
    }
    if (selectedCategory === 'due_overdue') {
      // Check if any slot is pending or has due badge
      const slots = item.slots || {};
      return Object.values(slots).some(
        (s) => s.status === 'pending' || s.colorVariant === 'clock' || s.badgeText?.includes('Pendiente')
      );
    }
    return item.category === selectedCategory;
  };

  // Partition into the 3 requested groups: Activas, Completadas, Discontinuadas
  const groupItems = useMemo(() => {
    const combined: Array<
      | ({ type: 'farmaco' } & MedicationOrder)
      | ({ type: 'cuidado' } & CarePlanIntervention)
    > = [
      ...medOrders.map((m) => ({ ...m, type: 'farmaco' as const })),
      ...interventions.map((i) => ({ ...i, type: 'cuidado' as const })),
    ];

    const filtered = combined.filter(matchesSubtab);

    const activeList = filtered.filter(
      (it) => it.group === 'active' || (!it.group && it.status !== 'Finalizado' && it.status !== 'Suspendido')
    );
    const completedList = filtered.filter(
      (it) => it.group === 'completed' || it.status === 'Finalizado' || it.status === 'Realizada'
    );
    const discontinuedList = filtered.filter(
      (it) => it.group === 'discontinued' || it.status === 'Suspendido'
    );

    return {
      active: activeList,
      completed: completedList,
      discontinued: discontinuedList,
    };
  }, [medOrders, interventions, selectedCategory]);

  // Render a single MAR Item Row (Medication or Care Plan) with Expand/Collapse & Slots
  const renderMarRow = (
    item: ({ type: 'farmaco' } & MedicationOrder) | ({ type: 'cuidado' } & CarePlanIntervention),
    group: MarGroup
  ) => {
    const isExpanded = Boolean(expandedRowIds[item.id]);
    const isCarePlan = item.type === 'cuidado';
    const title = isCarePlan ? (item as CarePlanIntervention).title : (item as MedicationOrder).name;
    const subTitle = !isCarePlan && (item as MedicationOrder).childDrug ? `↑ ${(item as MedicationOrder).childDrug?.name}` : undefined;
    const details = !isCarePlan ? (item as MedicationOrder).details : `Frecuencia: ${item.frequency}`;

    // Background patterns for completed and discontinued matching Image 2
    const isCompleted = group === 'completed';
    const isDiscontinued = group === 'discontinued';

    return (
      <div
        key={item.id}
        className={`bg-white rounded border transition-all duration-150 shadow-2xs overflow-hidden ${
          isDiscontinued
            ? 'border-amber-300/80 bg-amber-50/20'
            : isCompleted
            ? 'border-slate-300 bg-slate-50/30'
            : 'border-slate-300 hover:border-blue-300'
        }`}
      >
        {/* ROW HEADER BAR: Drug/Intervention Name & prescription info (Image 1 & 2) */}
        <div
          onClick={() => toggleRowExpansion(item.id)}
          className="px-3 py-2 flex items-center justify-between gap-3 cursor-pointer select-none border-b border-slate-100 hover:bg-slate-50/80 transition-colors"
        >
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            {/* Type Icon */}
            {isCarePlan ? (
              <HeartHandshake className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : item.category === 'respiratory' ? (
              <Wind className="w-4 h-4 text-sky-600 shrink-0" />
            ) : item.category === 'chemo' ? (
              <FlaskConical className="w-4 h-4 text-purple-600 shrink-0" />
            ) : item.category === 'blood_draw' ? (
              <TestTube className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <Pill className="w-4 h-4 text-blue-700 shrink-0" />
            )}

            {/* Title Line formatted like Image 1: Name : Dose : Route : Frequency : Indication */}
            <span className="font-bold text-xs text-blue-900 tracking-tight leading-snug">
              {title}
            </span>

            {subTitle && (
              <span className="text-[11px] bg-blue-100/80 text-blue-800 font-semibold px-1.5 py-0.2 rounded border border-blue-200">
                {subTitle}
              </span>
            )}

            <span className="text-slate-400 text-xs">•</span>

            <span className="text-slate-600 text-xs font-medium">
              {item.dose ? `Dosis: ${item.dose}` : ''} {item.route ? `: ${item.route}` : ''} {item.frequency ? `: ${item.frequency}` : ''}
              {item.indicationReason ? ` : ${item.indicationReason}` : ''}
            </span>

            {/* Badges */}
            {item.priority === 'Urgente' && (
              <span className="bg-red-600 text-white text-[9.5px] font-bold px-1.5 py-0.2 rounded uppercase tracking-wider">
                Urgente
              </span>
            )}
            {item.category === 'chemo' && (
              <span className="bg-purple-100 text-purple-900 border border-purple-300 text-[9.5px] font-bold px-1.5 py-0.2 rounded uppercase">
                Citostático
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isDiscontinued && (
              <span className="flex items-center gap-1 text-amber-700 font-bold text-[10.5px] bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                <AlertTriangle className="w-3 h-3 text-amber-600" />
                <span>Discontinuado</span>
              </span>
            )}
            {isCompleted && (
              <span className="flex items-center gap-1 text-slate-700 font-bold text-[10.5px] bg-slate-200 px-2 py-0.5 rounded border border-slate-300">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                <span>Completado</span>
              </span>
            )}

            {/* Rx Symbol */}
            <span className="font-serif italic font-bold text-xs text-slate-400">
              ℞
            </span>

            {/* Expand / Collapse Chevron */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleRowExpansion(item.id);
              }}
              className="btn btn-outline-secondary btn-sm p-1 border-0"
              title={isExpanded ? 'Contraer detalles' : 'Desplegar más información'}
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4 text-blue-700" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* 24-HOUR HORIZONTAL SLOTS GRID (Aligned 1:1 with Shared Top 24h Header, min 15ch per cell) */}
        <div
          ref={setCardScrollRef(item.id)}
          onScroll={(e) => syncScrollFrom(e.currentTarget)}
          className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-b border-slate-200"
        >
          <table className="w-full table-fixed text-xs font-normal text-left border-collapse min-w-[360ch]">
            <colgroup>
              {HOURS_LIST.map((h) => (
                <col key={h} className="w-[4.166667%] min-w-[15ch]" />
              ))}
            </colgroup>
            <tbody onMouseLeave={() => setHoveredHour(null)}>
              <tr>
                {HOURS_LIST.map((hour, idx) => {
                  const slot = (item.slots || {})[hour];

                  // Striped backgrounds matching Image 2
                  const slotHatchedStyle = isDiscontinued
                    ? {
                        backgroundImage:
                          'repeating-linear-gradient(45deg, #fef9c3, #fef9c3 6px, #fef08a 6px, #fef08a 12px)',
                      }
                    : isCompleted
                    ? {
                        backgroundImage:
                          'repeating-linear-gradient(45deg, #fef3c7, #fef3c7 6px, #fde68a 6px, #fde68a 12px)',
                      }
                    : undefined;

                  return (
                    <td
                      key={hour}
                      onMouseEnter={() => setHoveredHour(hour)}
                      style={slotHatchedStyle}
                      className={`h-12 py-1.5 px-1 min-w-[15ch] align-middle text-center ${
                        idx < HOURS_LIST.length - 1 ? 'border-r border-slate-200' : ''
                      } relative group ${
                        highlightedHour === hour && !isCompleted && !isDiscontinued
                          ? 'bg-blue-50/60'
                          : hoveredHour === hour && !isCompleted && !isDiscontinued
                          ? 'bg-blue-50/35'
                          : 'bg-slate-50/30 hover:bg-slate-100/50'
                      }`}
                    >
                      {slot ? (
                        <div className="flex flex-col items-center justify-center gap-0.5">
                          {/* Chat bubble if comments/notes exist */}
                          {slot.hasChatNote && (
                            <button
                              type="button"
                              onClick={() =>
                                setComentariosModal({
                                  isOpen: true,
                                  itemType: item.type,
                                  itemId: item.id,
                                  title,
                                  subtitle: subTitle || details,
                                  hour,
                                  slot,
                                })
                              }
                              className="w-4 h-4 rounded-full border border-blue-400 bg-blue-50 hover:bg-blue-100 text-blue-700 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                              title={`Comentarios / Eventos: ${slot.note || 'Ver'}`}
                            >
                              <MessageSquare className="w-2.5 h-2.5 fill-blue-600 text-blue-600" />
                            </button>
                          )}

                          {slot.status === 'administered' ? (
                            /* Administered badge - full visible text without ellipsis */
                            <button
                              type="button"
                              onClick={() =>
                                setComentariosModal({
                                  isOpen: true,
                                  itemType: item.type,
                                  itemId: item.id,
                                  title,
                                  subtitle: subTitle || details,
                                  hour,
                                  slot,
                                })
                              }
                              className="btn btn-outline-success btn-sm w-100 px-1.5 py-1 text-[10px] leading-tight whitespace-normal break-words text-center"
                              title={`Administrado a las ${slot.timeStr || hour}hs por ${slot.administeredBy || 'Antonela Villavicencio, RN'}. Clic para ver Comentarios / Eventos.`}
                            >
                              <Check className="w-3 h-3 stroke-[3] shrink-0" />
                              <span className="whitespace-normal break-words">
                                {slot.badgeText || `${slot.timeStr || hour} Dado`}
                              </span>
                            </button>
                          ) : slot.status === 'suspended' ? (
                            /* Suspended/Stopped badge - full visible text without ellipsis */
                            <button
                              type="button"
                              onClick={() =>
                                setComentariosModal({
                                  isOpen: true,
                                  itemType: item.type,
                                  itemId: item.id,
                                  title,
                                  subtitle: subTitle || details,
                                  hour,
                                  slot,
                                })
                              }
                              className="btn btn-outline-secondary btn-sm w-100 px-1.5 py-1 text-[10px] leading-tight whitespace-normal break-words text-center"
                              title={`Pausado/Suspendido: ${slot.note || ''}. Clic para Comentarios / Eventos.`}
                            >
                              <X className="w-3 h-3 stroke-[3] text-red-600 shrink-0" />
                              <span className="whitespace-normal break-words">
                                {slot.badgeText || `${slot.timeStr || hour} Pausado`}
                              </span>
                            </button>
                          ) : (
                            /* Scheduled Due badge - full visible text without ellipsis */
                            <button
                              type="button"
                              onClick={() =>
                                setAcreditacionModal({
                                  isOpen: true,
                                  itemType: item.type,
                                  itemId: item.id,
                                  title,
                                  subtitle: subTitle,
                                  details,
                                  frequency: item.frequency,
                                  prescribedBy: item.prescribedBy,
                                  hour,
                                  currentNote: slot.note,
                                })
                              }
                              className="btn btn-primary btn-sm w-100 px-1.5 py-1 text-[10px] leading-tight whitespace-normal break-words text-center"
                              title={`Programado para ${hour}hs. Clic para Acreditar.`}
                            >
                              <Clock className="w-3 h-3 shrink-0" />
                              <span className="whitespace-normal break-words">
                                {slot.badgeText || `${hour} Pendiente`}
                              </span>
                            </button>
                          )}
                        </div>
                      ) : !isDiscontinued && !isCompleted ? (
                        /* Empty slot: subtle hover + button to initiate unscheduled administration */
                        <button
                          type="button"
                          onClick={() =>
                            setAcreditacionModal({
                              isOpen: true,
                              itemType: item.type,
                              itemId: item.id,
                              title,
                              subtitle: subTitle,
                              details,
                              frequency: item.frequency,
                              prescribedBy: item.prescribedBy,
                              hour,
                            })
                          }
                          className="w-4 h-4 rounded text-slate-300 hover:text-blue-600 hover:bg-blue-100/70 flex items-center justify-center mx-auto opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title={`Registrar aplicación a las ${hour}hs`}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>

        {/* COMPACT METADATA FOOTER BAR (Image 1) */}
        <div className="bg-slate-50/70 px-3 py-1.5 flex flex-wrap items-center justify-between text-[11px] text-slate-600 gap-3 border-t border-slate-100">
          <div className="flex items-center gap-4 flex-wrap">
            {item.orderedAdminAmount && (
              <span>
                Cantidad ordenada:{' '}
                <strong className="text-slate-800">{item.orderedAdminAmount}</strong>
              </span>
            )}
            <span className="text-slate-300">|</span>
            <span>
              Última aplicación:{' '}
              {(() => {
                const slots = item.slots || {};
                const adminHours = Object.keys(slots)
                  .filter((h) => slots[h]?.status === 'administered')
                  .sort();
                if (adminHours.length === 0) return <strong className="text-slate-400">-</strong>;
                const lastH = adminHours[adminHours.length - 1];
                const sl = slots[lastH];
                return (
                  <strong className="text-slate-900 font-mono">
                    Hoy {sl.timeStr || lastH}hs ({sl.administeredBy ? 'Antonela Villavicencio, RN' : 'Administrado'})
                  </strong>
                );
              })()}
            </span>
            {item.dispenseLocation && (
              <>
                <span className="text-slate-300">|</span>
                <span>
                  Dispensación:{' '}
                  <strong className="text-slate-800">{item.dispenseLocation}</strong>
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => toggleRowExpansion(item.id)}
            className="btn btn-outline-primary btn-sm py-0.5 px-2 text-[11px]"
          >
            <span>{isExpanded ? 'Contraer' : 'Ver detalle'}</span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* EXPANDED 3-COLUMN MAR DOSSIER (Image 3) */}
        {isExpanded && (
          <div className="p-3.5 bg-white border-t border-slate-200 text-xs text-slate-800 space-y-3 animate-fadeIn">
            {/* 3 Columns Grid matching Image 3 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              {/* Column 1: Prescription & Order Specs */}
              <div className="space-y-1 text-[11px] text-slate-700 border-r border-slate-200/80 pr-3">
                 {/*<div className="flex justify-between">
                  <span className="text-slate-500">Cantidad Ordenada:</span>
                  <span className="font-bold text-slate-900">{item.orderedAdminAmount || item.dose || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Frecuencia:</span>
                  <span className="font-semibold text-slate-800">{item.frequency}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Vía de administración:</span>
                  <span className="font-semibold text-slate-800">{item.route || 'No especificada'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Dosis de orden:</span>
                  <span className="font-semibold text-slate-800">{item.dose || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Ventana de admin.:</span>
                  <span className="text-slate-800">{item.adminWindow || '60 minutos respecto al horario'}</span>
                </div>*/}
                <div className="flex justify-between">
                  <span className="text-slate-500">Prioridad:</span>
                  <span className="font-semibold text-slate-800">{item.priority || 'Rutina'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">ID de Orden Médica:</span>
                  <span className="font-mono text-slate-800">{item.orderId || 'ORD-2270104'}</span>
                </div>
                {item.prescribedBy && (
                  <div className="flex justify-between pt-1 border-t border-slate-200">
                    <span className="text-slate-500">Indicado por:</span>
                    <span className="font-bold text-blue-900">{item.prescribedBy}</span>
                  </div>
                )}
              </div>

              {/* Column 2: Administration Timings & Life Cycle */}
              <div className="space-y-1 text-[11px] text-slate-700 border-r border-slate-200/80 pr-3">
               {/* <div>
                  <span className="text-slate-500 block">Última administración:</span>
                  <span className="font-bold text-slate-900">
                    {(() => {
                      const slots = item.slots || {};
                      const adminH = Object.keys(slots).filter((h) => slots[h]?.status === 'administered');
                      if (adminH.length === 0) return 'Sin registros previos en la fecha';
                      const lastH = adminH[adminH.length - 1];
                      return `Hoy 16/10/26 a las ${slots[lastH].timeStr || lastH}hs (${slots[lastH].administeredBy || 'Administrado'})`;
                    })()}
                  </span>
                </div>*/}

              
                {item.orderEndTime && (
                  <div className="pt-1">
                    <span className="text-slate-500 block">Fin / Discontinuación:</span>
                    <span className="text-slate-800">{item.orderEndTime}</span>
                  </div>
                )}

                {item.discontinueReason && (
                  <div className="p-2 bg-amber-50 rounded border border-amber-200 mt-2">
                    <span className="font-bold text-amber-900 block text-[10.5px]">Motivo de Suspensión:</span>
                    <span className="text-amber-800 text-[11px]">{item.discontinueReason}</span>
                  </div>
                )}

                {item.adminInstructions && (
                  <div className="pt-1">
                    <span className="text-slate-500 block font-semibold">Instrucciones de enfermería:</span>
                    <span className="text-slate-800 italic">{item.adminInstructions}</span>
                  </div>
                )}
              </div>

              {/* Column 3: Dispense Location & Recent Result Components (Image 3) */}
              <div className="space-y-1.5 text-[11px]">
                  <div className="">
                  <span className="text-slate-500 block">Inicio de orden:</span>
                  <span className="text-slate-800">{item.orderStartTime || 'Ayer 15/10/26 a las 17:30'}</span>
                </div>

                <div>
                  <span className="text-slate-500 block">Ubicación de dispensación:</span>
                  <span className="font-bold text-slate-900">{item.dispenseLocation || 'Farmacia Central EMH'}</span>
                </div>

                {/* Recent Result Components */}
                {/* <div className="pt-1">
                  <span className="font-bold text-slate-700 text-[10.5px] uppercase tracking-wide block text-[#854d0e]">
                    Resultados y Controles Recientes:
                  </span>
                  {item.recentResultComponents && item.recentResultComponents.length > 0 ? (
                    <div className="space-y-1 pt-1">
                      {item.recentResultComponents.map((res, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between bg-slate-50 border border-slate-200/80 rounded px-2 py-1"
                        >
                          <span className="text-slate-700 font-medium">{res.name}:</span>
                          <span className="font-bold text-slate-900 font-mono">
                            {res.value}{' '}
                            <span className="text-[9.5px] text-slate-400 font-normal">({res.collectedAt})</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-slate-400 italic text-[10.5px]">
                      Sin valores de laboratorio vinculados recientemente.
                    </span>
                  )}
                </div> */}
              </div>
            </div>

            {/* BOTTOM BAR: Environmental Hazards, Recent Actions & Next Actions (Image 3) */}
            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-[11px]">
              <div className="flex items-center gap-3 flex-wrap">
                {/* Hazard indicator */}
                {item.hazards && item.hazards.length > 0 ? (
                  item.hazards.map((haz, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 text-emerald-800 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-300"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span>{haz}</span>
                    </div>
                  ))
                ) : (
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                    <span>Sin alertas ambientales</span>
                  </div>
                )}

                {/* Recent Actions (green) */}
                {item.recentActions && item.recentActions.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-700">Acciones Recientes:</span>
                    <div className="flex items-center gap-1 flex-wrap">
                      {item.recentActions.map((act, idx) => (
                        <span
                          key={idx}
                          className="bg-emerald-50 border border-emerald-300 text-emerald-900 font-mono font-bold text-[10px] px-1.5 py-0.2 rounded"
                        >
                          {act.time} {act.status}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Next Actions (blue) */}
                {item.nextActions && item.nextActions.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-700">Próximas Acciones:</span>
                    <div className="flex items-center gap-1 flex-wrap">
                      {item.nextActions.map((act, idx) => (
                        <span
                          key={idx}
                          className="bg-blue-50 border border-blue-300 text-blue-900 font-mono font-bold text-[10px] px-1.5 py-0.2 rounded"
                        >
                          {act.time} {act.status}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Quick collapse icon */}
              <button
                type="button"
                onClick={() => toggleRowExpansion(item.id)}
                className="btn btn-outline-secondary btn-sm p-1 border-0"
                title="Contraer"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 min-w-0 bg-white overflow-hidden text-xs">
      {/* ======================================================== */}
      {/* 1. MAR SUBTABS NAVIGATION BAR (Image 1) */}
      {/* ======================================================== */}
      <div className="bg-[#f8fafc] border-b border-slate-300 px-3 pt-2 pb-0 flex items-center justify-between gap-2 overflow-x-auto scrollbar-none shrink-0">
        <div className="flex items-center space-x-1 overflow-x-auto">
          {SUBTABS.map((tab) => {
            const isActive = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedCategory(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-t border-t border-x transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-white text-blue-900 border-slate-300 border-b-white -mb-px z-10 shadow-2xs font-bold'
                    : 'bg-slate-200/50 text-slate-600 border-transparent hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. SUBHEADER TOOLBAR: Go to Now, Date Picker, Controls (Image 1) */}
      {/* ======================================================== */}
      <div className="bg-[#f0f4f9] border-b border-slate-300 px-3 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Go to Now button matching Image 1 */}
          <button
            type="button"
            onClick={handleGoToNow}
            className="btn btn-primary btn-sm"
            title="Ubicar la línea de tiempo en el horario actual"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Ir a la Hora Actual</span>
          </button>

          <span className="text-slate-400 text-xs font-medium">o</span>

          {/* Date Picker & Navigation matching Image 1: Friday September 13, 2019 */}
          <div className="flex items-center rounded border border-blue-900 bg-white shadow-2xs overflow-hidden">
            <button
              type="button"
              onClick={() => {
                setCurrentDateStr('Jueves 15/10/2026');
                onShowToast('Cargando registros del día 15/10/2026', 'info');
              }}
              className="btn btn-outline-secondary btn-sm border-0 rounded-0 px-2 py-1"
              title="Día anterior"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1.5 px-2.5 py-1 text-slate-800 font-bold text-xs tracking-wide border-x border-slate-300">
              <Calendar className="w-3.5 h-3.5 text-blue-700" />
              <span>{currentDateStr}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setCurrentDateStr('Sábado 17/10/2026');
                onShowToast('Cargando registros del día 17/10/2026', 'info');
              }}
              className="btn btn-outline-secondary btn-sm border-0 rounded-0 px-2 py-1"
              title="Día siguiente"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right side controls matching Image 1: Show All Details, + Nueva intervención, Legend */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={toggleAllDetails}
            className="btn btn-outline-secondary btn-sm"
            title="Expandir o colapsar detalles de todas las filas"
          >
            {isAnyCollapsed ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Desplegar Todos los Detalles</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Contraer Todos los Detalles</span>
              </>
            )}
          </button>

          {/* Button: + Nueva intervención */}
          <button
            type="button"
            onClick={() => setIsNewInterventionOpen(true)}
            className="btn btn-primary btn-sm"
            title="Abrir formulario para registrar nueva intervención de enfermería"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nueva intervención</span>
          </button>

          {/* Legend / Status Indicators */}
          <div className="hidden lg:flex items-center gap-2.5 text-[11px] text-slate-600 pl-2 border-l border-slate-300">
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
              <span>Administrado</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1e40af] inline-block"></span>
              <span>Pendiente</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400 inline-block"></span>
              <span>Pausado</span>
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3. MAIN MAR CONTENT: Sticky 24h Header + Scrollable 3 Groups */}
      {/* ======================================================== */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-slate-100">
        {/* CABECERA ÚNICA DE 24 HORAS (Compartida para todas las cards) */}
        <div className="sticky top-0 z-20 bg-[#e8eef7] border-b border-slate-300 px-2 sm:px-3 py-1.5 shadow-xs">
          <div className="bg-white rounded border border-slate-300 overflow-hidden relative">
            {hasHorizontalOverflow && (
              <>
                <button
                  type="button"
                  onClick={() => handleStepHorizontalScroll('left')}
                  className="absolute left-0 top-0 h-7 z-10 w-5 bg-white/95 hover:bg-blue-50 text-slate-600 hover:text-blue-800 border-r border-b border-slate-300 flex items-center justify-center shadow-xs cursor-pointer transition-colors"
                  title="Desplazar grilla horaria hacia la izquierda"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepHorizontalScroll('right')}
                  className="absolute right-0 top-0 h-7 z-10 w-5 bg-white/95 hover:bg-blue-50 text-slate-600 hover:text-blue-800 border-l border-b border-slate-300 flex items-center justify-center shadow-xs cursor-pointer transition-colors"
                  title="Desplazar grilla horaria hacia la derecha"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            <div
              ref={headerScrollRef}
              onScroll={(e) => syncScrollFrom(e.currentTarget)}
              className="overflow-x-auto scrollbar-thin"
            >
              <table className="w-full table-fixed text-xs font-normal text-left border-collapse min-w-[360ch]">
                <colgroup>
                  {HOURS_LIST.map((h) => (
                    <col key={h} className="w-[4.166667%] min-w-[15ch]" />
                  ))}
                </colgroup>
                <thead>
                  <tr className="bg-slate-100/95 text-slate-700 text-[11px] font-bold font-mono">
                    {HOURS_LIST.map((h, idx) => {
                      const isCurrent = highlightedHour === h;
                      const isHovered = hoveredHour === h;
                      return (
                        <th
                          key={h}
                          id={`hour-col-${h}`}
                          onClick={() => setHighlightedHour(h)}
                          className={`py-1.5 px-1 min-w-[15ch] text-center select-none cursor-pointer transition-colors ${
                            idx < HOURS_LIST.length - 1 ? 'border-r border-slate-200' : ''
                          } ${
                            isCurrent
                              ? 'bg-blue-100 text-[#1e3a8a] font-extrabold shadow-[inset_0_-2px_0_#1e40af]'
                              : isHovered
                              ? 'bg-blue-50 text-blue-800'
                              : 'hover:bg-slate-200/60'
                          }`}
                          title={`Resaltar columna de las ${h}hs`}
                        >
                          {h}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
              </table>
            </div>
          </div>
        </div>

        <div className="p-2 sm:p-3 space-y-4">
        {/* ========================================== */}
        {/* GRUPO 1: INDICACIONES ACTIVAS */}
        {/* ========================================== */}
        <div className="space-y-2">
          {/* Group Header Bar */}
          <div
            onClick={() => setIsGroupActiveOpen(!isGroupActiveOpen)}
            className="bg-[#1e3a8a] border border-slate-300 rounded px-3 py-2 flex items-center justify-between cursor-pointer select-none transition-colors shadow-2xs"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center">
                <Activity className="w-3.5 h-3.5 text-blue-700" />
              </div>
              <h4 className="font-bold text-xs uppercase tracking-wide text-white hover:text-blue-300 m-0">
                Indicaciones Activas
              </h4>
              <span className="bg-blue-600 text-white font-bold text-[10px] px-2 py-0.2 rounded-full">
                {groupItems.active.length}
              </span>
            </div>

            <div className="flex items-center gap-2 text-slate-500">
              <span className="text-[11px] font-medium hidden sm:inline">
                {isGroupActiveOpen ? 'Ocultar' : 'Mostrar'}
              </span>
              {isGroupActiveOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </div>

          {/* Group 1 Content */}
          {isGroupActiveOpen && (
            <div className="space-y-2.5">
              {groupItems.active.length === 0 ? (
                <div className="p-6 text-center text-slate-500 bg-white rounded border border-slate-200">
                  <p className="m-0 text-xs font-semibold">
                    No se registran indicaciones activas para la subpestaña seleccionada.
                  </p>
                </div>
              ) : (
                groupItems.active.map((item) => renderMarRow(item, 'active'))
              )}
            </div>
          )}
        </div>

        {/* ========================================== */}
        {/* GRUPO 2: INDICACIONES COMPLETADAS (Image 2: Completed Medications) */}
        {/* ========================================== */}
        <div className="space-y-2">
          {/* Group Header Bar matching Image 2 Dark Slate Header */}
          <div
            onClick={() => setIsGroupCompletedOpen(!isGroupCompletedOpen)}
            className="bg-secondary text-white from-slate-700 to-slate-800 rounded px-3 py-2 flex items-center justify-between cursor-pointer select-none hover:from-slate-800 hover:to-slate-900 transition-colors shadow-2xs border border-slate-800"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-white/10 text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <h4 className="font-bold text-xs uppercase tracking-wide m-0">
                Indicaciones Completadas
              </h4>
              <span className="bg-emerald-600 text-white font-bold text-[10px] px-2 py-0.2 rounded-full">
                {groupItems.completed.length}
              </span>
            </div>

            <div className="flex items-center gap-2 text-slate-300">
              <span className="text-[11px] font-medium hidden sm:inline">
                {isGroupCompletedOpen ? 'Ocultar' : 'Mostrar'}
              </span>
              {isGroupCompletedOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </div>

          {/* Group 2 Content */}
          {isGroupCompletedOpen && (
            <div className="space-y-2.5">
              {groupItems.completed.length === 0 ? (
                <div className="p-4 text-center text-slate-500 bg-white rounded border border-slate-200">
                  <p className="m-0 text-xs font-medium">
                    No hay indicaciones completadas en esta categoría.
                  </p>
                </div>
              ) : (
                groupItems.completed.map((item) => renderMarRow(item, 'completed'))
              )}
            </div>
          )}
        </div>

        {/* ========================================== */}
        {/* GRUPO 3: INDICACIONES DISCONTINUADAS */}
        {/* ========================================== */}
        <div className="space-y-2">
          {/* Group Header Bar */}
          <div
            onClick={() => setIsGroupDiscontinuedOpen(!isGroupDiscontinuedOpen)}
            className="bg-secondary text-white from-slate-700 to-slate-800 rounded px-3 py-2 flex items-center justify-between cursor-pointer select-none hover:from-slate-800 hover:to-slate-900 transition-colors shadow-2xs border border-slate-800"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-white/10 text-amber-400 flex items-center justify-center">
                <AlertTriangle className="w-3.5 h-3.5" />
              </div>
              <h4 className="font-bold text-xs uppercase tracking-wide m-0">
                Indicaciones Discontinuadas
              </h4>
              <span className="bg-amber-600 text-white font-bold text-[10px] px-2 py-0.2 rounded-full">
                {groupItems.discontinued.length}
              </span>
            </div>

            <div className="flex items-center gap-2 text-slate-300">
              <span className="text-[11px] font-medium hidden sm:inline">
                {isGroupDiscontinuedOpen ? 'Ocultar' : 'Mostrar'}
              </span>
              {isGroupDiscontinuedOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </div>

          {/* Group 3 Content */}
          {isGroupDiscontinuedOpen && (
            <div className="space-y-2.5">
              {groupItems.discontinued.length === 0 ? (
                <div className="p-4 text-center text-slate-500 bg-white rounded border border-slate-200">
                  <p className="m-0 text-xs font-medium">
                    No hay indicaciones discontinuadas en esta categoría.
                  </p>
                </div>
              ) : (
                groupItems.discontinued.map((item) => renderMarRow(item, 'discontinued'))
              )}
            </div>
          )}
        </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODALS */}
      {/* ======================================================== */}

      {/* MODAL 1: NUEVA INTERVENCIÓN */}
      <NewInterventionModal
        isOpen={isNewInterventionOpen}
        onClose={() => setIsNewInterventionOpen(false)}
        onAddIntervention={handleAddIntervention}
      />

      {/* MODAL 2: ACREDITACIÓN (Fármacos & Plan de Cuidados) */}
      {acreditacionModal && (
        <AcreditacionModal
          isOpen={acreditacionModal.isOpen}
          onClose={() => setAcreditacionModal(null)}
          itemType={acreditacionModal.itemType}
          title={acreditacionModal.title}
          subtitle={acreditacionModal.subtitle}
          details={acreditacionModal.details}
          frequency={acreditacionModal.frequency}
          prescribedBy={acreditacionModal.prescribedBy}
          hour={acreditacionModal.hour}
          currentNote={acreditacionModal.currentNote}
          onConfirmAcreditar={handleConfirmAcreditar}
        />
      )}

      {/* MODAL 3: COMENTARIOS / EVENTOS (Fármacos & Plan de Cuidados) */}
      {comentariosModal && (
        <ComentariosEventosModal
          isOpen={comentariosModal.isOpen}
          onClose={() => setComentariosModal(null)}
          itemType={comentariosModal.itemType}
          title={comentariosModal.title}
          subtitle={comentariosModal.subtitle}
          hour={comentariosModal.hour}
          slot={comentariosModal.slot}
          onAddEventOrComment={handleAddCommentOrEvent}
          onRevertAdministration={handleRevertAdministration}
        />
      )}
    </div>
  );
};
