import React, { useState } from 'react';
import { ClinicalDevice, SecurityEvent, ShiftPatientPlan } from '../../types/cuidados';
import { X, Clock, QrCode, Check } from 'lucide-react';

// ============================================================================
// 1. MODAL: BUNDLE DEL TURNO
// ============================================================================
interface BundleModalProps {
  device: ClinicalDevice | null;
  onClose: () => void;
  onSaveBundle: (deviceId: string, checks: Record<string, boolean>, allComplete: boolean) => void;
  onReportSecurityEvent: (event: Omit<SecurityEvent, 'id' | 'time'>) => void;
}

export const BundleModal: React.FC<BundleModalProps> = ({
  device,
  onClose,
  onSaveBundle,
  onReportSecurityEvent,
}) => {
  if (!device) return null;

  const isUrinary = device.name.toLowerCase().includes('sonda');
  const items = isUrinary
    ? [
        { id: 'hand_hygiene', label: 'Higiene de manos previa' },
        { id: 'closed_system', label: 'Circuito cerrado íntegro y permeable' },
        { id: 'bag_below_bladder', label: 'Bolsa colectora por debajo del nivel vesical sin tocar el piso' },
        { id: 'proper_fixation', label: 'Fijación adecuada sin tracción uretral y fecha rotulada' },
        { id: 'line_traced', label: 'Línea trazada desde la paciente hasta su origen' },
      ]
    : [
        { id: 'hand_hygiene', label: 'Higiene de manos previa' },
        { id: 'clean_dressing', label: 'Apósito limpio, seco y adherido' },
        { id: 'no_phlebitis', label: 'Sitio sin signos de flebitis' },
        { id: 'date_labeled', label: 'Fecha de colocación rotulada' },
        { id: 'line_traced', label: 'Línea trazada desde la paciente hasta su origen' },
      ];

  const [checks, setChecks] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    items.forEach((it) => {
      initial[it.id] = Boolean(device.bundleChecklist?.[it.id]);
    });
    return initial;
  });

  const [showErrorReport, setShowErrorReport] = useState(false);
  const [errorClassification, setErrorClassification] =
    useState<SecurityEvent['classification']>('Cuasi-falla');
  const [errorDescription, setErrorDescription] = useState('');

  const toggleCheck = (id: string) => {
    setChecks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleReportSubmit = () => {
    if (!errorDescription.trim()) return;
    onReportSecurityEvent({
      deviceTitle: `${device.name} · ${device.spec}`,
      classification: errorClassification,
      description: errorDescription.trim(),
      reportedBy: 'Lic. M. Paz',
    });
    setErrorDescription('');
    setShowErrorReport(false);
  };

  const handleSave = () => {
    const allComplete = items.every((it) => Boolean(checks[it.id]));
    onSaveBundle(device.id, checks, allComplete);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-3"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-2xl w-full max-w-xl overflow-hidden border border-slate-300 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Unified Primary Modal Header */}
        <div className="bg-[#1e3a8a] text-white px-2 py-1.5 flex items-center justify-between border-b border-blue-900">
          <h5 className="font-bold text-sm m-0 text-white truncate">
            Bundle del turno · {device.name}
          </h5>
          <button
            type="button"
            onClick={onClose}
            className="btn-close btn-close-white shrink-0"
            title="Cerrar modal"
            aria-label="Cerrar modal"
          />
        </div>

        {/* Body */}
        <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="px-2.5 py-1.5 rounded bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>Especificación: <strong className="text-slate-800">{device.spec}</strong></span>
            <span>Día {device.dayCount}</span>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-800">Verificación</div>
            <div className="space-y-2">
              {items.map((item) => {
                const checked = Boolean(checks[item.id]);
                return (
                  <label
                    key={item.id}
                    className="d-flex items-center gap-2.5 cursor-pointer select-none py-0.5 text-xs text-slate-700 hover:text-slate-900"
                  >
                    <button
                      type="button"
                      onClick={() => toggleCheck(item.id)}
                      className={`w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                        checked
                          ? 'bg-[#1e3a8a] border-[#1e3a8a] text-white'
                          : 'bg-white border-slate-400 hover:border-slate-600'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Connection Safety Report */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="text-xs font-bold text-slate-900">¿Encontraste algo mal conectado?</div>
            <p className="text-xs text-slate-500 leading-relaxed m-0">
              Por ejemplo, una tubuladura conectada a una vía equivocada. Reportarlo aunque no haya llegado a la paciente ayuda a prevenir un evento centinela.
            </p>

            {!showErrorReport ? (
              <button
                type="button"
                onClick={() => setShowErrorReport(true)}
                className="btn btn-outline-danger btn-sm"
              >
                Reportar error de conexión
              </button>
            ) : (
              <div className="p-2 rounded-lg bg-rose-50/70 border border-rose-200 space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {(['Cuasi-falla', 'Evento adverso', 'Evento centinela'] as const).map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setErrorClassification(cls)}
                      className={`btn btn-sm ${
                        errorClassification === cls ? 'btn-danger' : 'btn-outline-secondary'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={errorDescription}
                  onChange={(e) => setErrorDescription(e.target.value)}
                  placeholder="Describí brevemente qué conexión estaba invertida o desconectada..."
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:border-rose-500"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowErrorReport(false)}
                    className="btn btn-outline-secondary btn-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleReportSubmit}
                    disabled={!errorDescription.trim()}
                    className="btn btn-danger btn-sm"
                  >
                    Registrar evento de seguridad
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <span className="text-xs text-slate-500">
            Podés guardar incompleto: queda registrado qué faltó.
          </span>
          <button
            type="button"
            onClick={handleSave}
            className="btn btn-primary"
          >
            Guardar bundle
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. MODAL: CURACIÓN DE DISPOSITIVO
// ============================================================================
interface CuracionModalProps {
  device: ClinicalDevice | null;
  onClose: () => void;
  onSaveCuracion: (data: {
    deviceId: string;
    time: string;
    maddoxScore: string;
    dressingType: string;
    observation: string;
  }) => void;
}

export const CuracionModal: React.FC<CuracionModalProps> = ({
  device,
  onClose,
  onSaveCuracion,
}) => {
  const [time, setTime] = useState('10:43');
  const [maddoxScore, setMaddoxScore] = useState<string>('');
  const [dressingType, setDressingType] = useState<string>('');
  const [observation, setObservation] = useState<string>('');

  if (!device) return null;

  const isUrinary = device.name.toLowerCase().includes('sonda');
  const siteOptions = isUrinary
    ? [
        'Meato sin signos inflamatorios',
        'Eritema perimeatal leve',
        'Secreción periuretral',
        'Dolor o molestia vesical',
      ]
    : [
        '0 · sin signos',
        '1 · eritema leve',
        '2 · dolor con eritema o edema',
        '3 o más · cordón palpable',
      ];

  const dressingOptions = isUrinary
    ? ['Higiene perineal aséptica', 'Cambio de fijación en muslo', 'Sin recambio de fijación']
    : ['Transparente', 'Gasa', 'Sin cambio de apósito'];

  const canSave = Boolean(maddoxScore && dressingType);

  const handleSave = () => {
    if (!canSave) return;
    onSaveCuracion({
      deviceId: device.id,
      time,
      maddoxScore,
      dressingType,
      observation: observation.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-3"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-300 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Unified Primary Modal Header */}
        <div className="bg-[#1e3a8a] text-white px-2 py-1.5 flex items-center justify-between border-b border-blue-900">
          <h5 className="font-bold text-sm m-0 text-white truncate">
            Curación · {device.name}
          </h5>
          <button
            type="button"
            onClick={onClose}
            className="btn-close btn-close-white shrink-0"
            title="Cerrar modal"
            aria-label="Cerrar modal"
          />
        </div>

        {/* Body */}
        <div className="p-4 space-y-3.5">
          <div className="px-2.5 py-1.5 rounded bg-slate-50 border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <span>Dispositivo: <strong className="text-slate-800">{device.spec}</strong></span>
            <span>Última curación: <strong className="text-slate-800">{device.lastDressingAt}</strong></span>
          </div>

          {/* Time */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-800">
              Hora real de la curación
            </label>
            <div className="relative w-40">
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-blue-700"
              />
              <Clock className="w-4 h-4 text-slate-400 pointer-events-none hidden" />
            </div>
          </div>

          {/* Maddox / Site Assessment */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-800">
              {isUrinary ? 'Valoración del sitio y permeabilidad' : 'Escala de Maddox (flebitis)'}{' '}
              <span className="text-rose-600">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {siteOptions.map((opt) => {
                const selected = maddoxScore === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setMaddoxScore(opt)}
                    className={`btn btn-sm ${selected ? 'btn-primary' : 'btn-outline-secondary'}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dressing */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-800">
              {isUrinary ? 'Cuidado aplicado' : 'Apósito'}{' '}
              <span className="text-rose-600">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {dressingOptions.map((opt) => {
                const selected = dressingType === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDressingType(opt)}
                    className={`btn btn-sm ${selected ? 'btn-primary' : 'btn-outline-secondary'}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Observation */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-800">Observación</label>
            <input
              type="text"
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="Se conserva y se ve en la nota de turno"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-700"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <span className="text-xs text-slate-500 tabular-nums">
            Queda con tu nombre y la hora que indicaste ({time}).
          </span>
          <button
            type="button"
            disabled={!canSave}
            onClick={handleSave}
            className="btn btn-primary"
          >
            Guardar curación
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. MODAL: RETIRO DE DISPOSITIVO
// ============================================================================
interface RetiroModalProps {
  device: ClinicalDevice | null;
  onClose: () => void;
  onConfirmRetiro: (data: {
    deviceId: string;
    reason: string;
    intactTip: 'Sí' | 'No';
    lengthMatches: 'Sí' | 'No';
    hemostasisCompression: boolean;
    occlusiveDressing: boolean;
  }) => void;
}

export const RetiroModal: React.FC<RetiroModalProps> = ({
  device,
  onClose,
  onConfirmRetiro,
}) => {
  const [reason, setReason] = useState<string>('');
  const [intactTip, setIntactTip] = useState<'Sí' | 'No' | ''>('');
  const [lengthMatches, setLengthMatches] = useState<'Sí' | 'No' | ''>('');
  const [hemostasisCompression, setHemostasisCompression] = useState(false);
  const [occlusiveDressing, setOcclusiveDressing] = useState(false);

  if (!device) return null;

  const reasons = [
    'Fin de tratamiento',
    'Flebitis',
    'Obstrucción',
    'Retiro accidental',
    'Recambio programado',
  ];

  const canConfirm = Boolean(reason && intactTip && lengthMatches);

  const handleConfirm = () => {
    if (!reason || !intactTip || !lengthMatches) return;
    onConfirmRetiro({
      deviceId: device.id,
      reason,
      intactTip,
      lengthMatches,
      hemostasisCompression,
      occlusiveDressing,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-3"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-300 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Unified Primary Modal Header */}
        <div className="bg-[#1e3a8a] text-white px-2 py-1.5 flex items-center justify-between border-b border-blue-900">
          <h5 className="font-bold text-sm m-0 text-white truncate">
            Retiro · {device.name}
          </h5>
          <button
            type="button"
            onClick={onClose}
            className="btn-close btn-close-white shrink-0"
            title="Cerrar modal"
            aria-label="Cerrar modal"
          />
        </div>

        {/* Body */}
        <div className="p-4 space-y-3.5">
          <div className="px-2.5 py-1.5 rounded bg-slate-50 border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2 tabular-nums">
            <span>Dispositivo: <strong className="text-slate-800">{device.spec}</strong></span>
            <span>Colocado: <strong className="text-slate-800">{device.placedAt}</strong></span>
          </div>

          {/* Reason */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-800">
              Motivo <span className="text-rose-600">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {reasons.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className={`btn btn-sm ${reason === r ? 'btn-primary' : 'btn-outline-secondary'}`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Intact Tip */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-800">
              Catéter íntegro, punta completa <span className="text-rose-600">*</span>
            </label>
            <div className="flex gap-1.5">
              {(['Sí', 'No'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setIntactTip(opt)}
                  className={`btn btn-sm px-3 ${
                    intactTip === opt ? 'btn-primary' : 'btn-outline-secondary'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Length matches */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-800">
              Longitud coincide con la registrada <span className="text-rose-600">*</span>
            </label>
            <div className="flex gap-1.5">
              {(['Sí', 'No'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setLengthMatches(opt)}
                  className={`btn btn-sm px-3 ${
                    lengthMatches === opt ? 'btn-primary' : 'btn-outline-secondary'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Al retirar */}
          <div className="space-y-1.5 pt-1">
            <div className="text-xs font-bold text-slate-800">Al retirar</div>
            <label className="d-flex items-center gap-2.5 cursor-pointer select-none text-xs text-slate-700">
              <button
                type="button"
                onClick={() => setHemostasisCompression(!hemostasisCompression)}
                className={`w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                  hemostasisCompression
                    ? 'bg-[#1e3a8a] border-[#1e3a8a] text-white'
                    : 'bg-white border-slate-400'
                }`}
              >
                {hemostasisCompression && <Check className="w-3 h-3 stroke-[3]" />}
              </button>
              <span>Compresión del sitio hasta hemostasia</span>
            </label>

            <label className="d-flex items-center gap-2.5 cursor-pointer select-none text-xs text-slate-700">
              <button
                type="button"
                onClick={() => setOcclusiveDressing(!occlusiveDressing)}
                className={`w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                  occlusiveDressing
                    ? 'bg-[#1e3a8a] border-[#1e3a8a] text-white'
                    : 'bg-white border-slate-400'
                }`}
              >
                {occlusiveDressing && <Check className="w-3 h-3 stroke-[3]" />}
              </button>
              <span>Apósito oclusivo en el sitio</span>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <span className="text-xs text-slate-500">
            Se guarda la hora real del retiro y el contador DISP se actualiza.
          </span>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleConfirm}
            className="btn btn-primary"
          >
            Registrar retiro
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. MODAL: COLOCAR DISPOSITIVO (4-Step Wizard)
// ============================================================================
interface ColocarDispositivoModalProps {
  isOpen: boolean;
  patient: ShiftPatientPlan;
  onClose: () => void;
  onAddDevice: (newDevice: ClinicalDevice) => void;
}

export const ColocarDispositivoModal: React.FC<ColocarDispositivoModalProps> = ({
  isOpen,
  patient,
  onClose,
  onAddDevice,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [verifiedName, setVerifiedName] = useState(false);
  const [verifiedDni, setVerifiedDni] = useState(false);

  const [deviceName, setDeviceName] = useState('Catéter venoso periférico');
  const [gauge, setGauge] = useState('20 G');
  const [anatomicalSite, setAnatomicalSite] = useState('MSD · antebrazo');
  const [usageLabel, setUsageLabel] = useState('Hidratación y medicación EV');

  const [antisepsis, setAntisepsis] = useState('Clorhexidina alcohólica 2%');
  const [attempts, setAttempts] = useState('1 intento');
  const [labeledDate, setLabeledDate] = useState(true);
  const [lineTracedNow, setLineTracedNow] = useState(true);

  if (!isOpen) return null;

  const canAdvanceStep1 = verifiedName && verifiedDni;

  const handleScanWristband = () => {
    setVerifiedName(true);
    setVerifiedDni(true);
  };

  const handleFinish = () => {
    const newDev: ClinicalDevice = {
      id: `dev_${Date.now()}`,
      name: deviceName,
      spec: `${gauge} · ${anatomicalSite}`,
      shortLocation: anatomicalSite,
      dayCount: 1,
      placedAt: '05/10 10:44',
      placedBy: 'Lic. M. Paz',
      placedAgoLabel: 'recién colocado',
      lastDressingAt: '05/10 10:44',
      lastDressingBy: 'Lic. M. Paz',
      siteAssessment: deviceName.toLowerCase().includes('sonda') ? 'Permeable' : 'Maddox 0',
      usageLabel,
      twoIdentifiersVerified: true,
      lineTracedInShift: lineTracedNow,
      bundleCompletedInShift: labeledDate && lineTracedNow,
      bundleScheduledHour: '11:00',
    };
    onAddDevice(newDev);
    onClose();
  };

  const steps = [
    { num: 1, label: '1 · Paciente' },
    { num: 2, label: '2 · Dispositivo' },
    { num: 3, label: '3 · Técnica' },
    { num: 4, label: '4 · Rotulado' },
  ] as const;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-3"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-300 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Unified Primary Modal Header */}
        <div className="bg-[#1e3a8a] text-white px-2 py-1.5 flex items-center justify-between border-b border-blue-900">
          <h5 className="font-bold text-sm m-0 text-white truncate">
            Colocar dispositivo · Cama {patient.bed}
          </h5>
          <button
            type="button"
            onClick={onClose}
            className="btn-close btn-close-white shrink-0"
            title="Cerrar modal"
            aria-label="Cerrar modal"
          />
        </div>

        {/* Stepper Bar */}
        <div className="px-4 pt-3">
          <div className="grid grid-cols-4 gap-1.5">
            {steps.map((s) => {
              const active = step === s.num;
              const completed = step > s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  disabled={s.num !== 1 && !canAdvanceStep1}
                  onClick={() => {
                    if (s.num === 1 || canAdvanceStep1) setStep(s.num);
                  }}
                  className={`btn btn-sm w-100 ${
                    active
                      ? 'btn-primary'
                      : completed
                      ? 'btn-outline-primary'
                      : 'btn-outline-secondary'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step Body */}
        <div className="p-4 min-h-[210px]">
          {step === 1 && (
            <div className="space-y-3">
              <div>
                <div className="text-xs font-bold text-slate-900">
                  Identificá a la paciente con dos identificadores
                </div>
                <p className="text-xs text-slate-500 mt-1 mb-0 leading-relaxed">
                  Contra la pulsera y preguntándole su nombre. Evita el procedimiento en paciente equivocado, que la Joint Commission considera evento centinela.
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="d-flex items-center gap-2.5 cursor-pointer select-none text-xs text-slate-800">
                  <button
                    type="button"
                    onClick={() => setVerifiedName(!verifiedName)}
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                      verifiedName
                        ? 'bg-[#1e3a8a] border-[#1e3a8a] text-white'
                        : 'bg-white border-slate-400'
                    }`}
                  >
                    {verifiedName && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                  <span>Nombre y apellido: <strong>{patient.fullName}</strong></span>
                </label>

                <label className="d-flex items-center gap-2.5 cursor-pointer select-none text-xs text-slate-800">
                  <button
                    type="button"
                    onClick={() => setVerifiedDni(!verifiedDni)}
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                      verifiedDni
                        ? 'bg-[#1e3a8a] border-[#1e3a8a] text-white'
                        : 'bg-white border-slate-400'
                    }`}
                  >
                    {verifiedDni && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                  <span className="tabular-nums">DNI / HC: <strong>{patient.dni}</strong></span>
                </label>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleScanWristband}
                  className="btn btn-outline-secondary btn-sm"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Escanear pulsera</span>
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-800">Tipo de dispositivo</label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { name: 'Catéter venoso periférico', defaultGauge: '20 G', defaultSite: 'MSD · antebrazo' },
                    { name: 'Sonda vesical', defaultGauge: '16 Fr', defaultSite: 'Uretral' },
                    { name: 'Sonda nasogástrica', defaultGauge: '14 Fr', defaultSite: 'Nasal derecha' },
                  ].map((opt) => (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => {
                        setDeviceName(opt.name);
                        setGauge(opt.defaultGauge);
                        setAnatomicalSite(opt.defaultSite);
                      }}
                      className={`btn btn-sm ${
                        deviceName === opt.name ? 'btn-primary' : 'btn-outline-secondary'
                      }`}
                    >
                      {opt.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Calibre</label>
                  <input
                    type="text"
                    value={gauge}
                    onChange={(e) => setGauge(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">Sitio anatómico</label>
                  <input
                    type="text"
                    value={anatomicalSite}
                    onChange={(e) => setAnatomicalSite(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Indicación / uso principal</label>
                <input
                  type="text"
                  value={usageLabel}
                  onChange={(e) => setUsageLabel(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-blue-700"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-800">Antisepsia y técnica aséptica</label>
                <div className="flex flex-wrap gap-1.5">
                  {['Clorhexidina alcohólica 2%', 'Alcohol 70%', 'Iodopovidona estéril'].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAntisepsis(opt)}
                      className={`btn btn-sm ${
                        antisepsis === opt ? 'btn-primary' : 'btn-outline-secondary'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-800">Número de punciones / intentos</label>
                <div className="flex flex-wrap gap-1.5">
                  {['1 intento', '2 intentos', '3 intentos'].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAttempts(opt)}
                      className={`btn btn-sm ${
                        attempts === opt ? 'btn-primary' : 'btn-outline-secondary'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <div className="p-2 rounded bg-slate-50 border border-slate-200 text-xs space-y-0.5">
                <div className="font-bold text-slate-900">
                  {deviceName} · {gauge} · {anatomicalSite}
                </div>
                <div className="text-slate-600">
                  Antisepsia: {antisepsis} · {attempts} · Uso: {usageLabel}
                </div>
              </div>

              <div className="space-y-2">
                <label className="d-flex items-center gap-2.5 cursor-pointer select-none text-xs text-slate-800">
                  <button
                    type="button"
                    onClick={() => setLabeledDate(!labeledDate)}
                    className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer ${
                      labeledDate ? 'bg-[#1e3a8a] border-[#1e3a8a] text-white' : 'bg-white border-slate-400'
                    }`}
                  >
                    {labeledDate && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                  <span>Rótulo colocado con fecha, calibre y firma responsable</span>
                </label>

                <label className="d-flex items-center gap-2.5 cursor-pointer select-none text-xs text-slate-800">
                  <button
                    type="button"
                    onClick={() => setLineTracedNow(!lineTracedNow)}
                    className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer ${
                      lineTracedNow ? 'bg-[#1e3a8a] border-[#1e3a8a] text-white' : 'bg-white border-slate-400'
                    }`}
                  >
                    {lineTracedNow && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                  <span>Línea trazada de extremo a extremo al finalizar colocación</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 tabular-nums">Paso {step} de 4</span>
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev - 1) as 1 | 2 | 3 | 4)}
                className="btn btn-outline-secondary btn-sm"
              >
                Anterior
              </button>
            )}
          </div>

          {step < 4 ? (
            <button
              type="button"
              disabled={step === 1 && !canAdvanceStep1}
              onClick={() => setStep((prev) => (prev + 1) as 1 | 2 | 3 | 4)}
              className="btn btn-primary"
            >
              Continuar
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="btn btn-primary"
            >
              Confirmar colocación
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
