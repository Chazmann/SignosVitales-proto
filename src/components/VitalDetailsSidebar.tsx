import React, { useState, useEffect } from 'react';
import { VitalSignDefinition, TimeColumn, VitalRecordValue, SensorSourceOption, ValidationStatus } from '../types/clinical';
import { VitalEvolutionChart } from './VitalEvolutionChart';
import { validateVitalValue, validateBloodPressure, calculateMAP } from '../data/initialRecords';
import {
  Activity,
  Calendar,
  Clock,
  User,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Trash2,
  Save,
  PlusCircle,
  FileText,
  Thermometer,
  Heart,
  Wind,
  Layers,
  PanelRightClose,
} from 'lucide-react';

interface VitalDetailsSidebarProps {
  vitalDef: VitalSignDefinition;
  linkedVitalDef?: VitalSignDefinition;
  allVitalDefs: VitalSignDefinition[];
  columns: TimeColumn[];
  records: VitalRecordValue[];
  selectedColumnId: string;
  tempSources: SensorSourceOption[];
  hrSources: SensorSourceOption[];
  onOpenSensorConfig: () => void;
  onSaveRecord: (colId: string, vitalId: string, val: string | number, source?: string, notes?: string) => void;
  onDeleteRecord: (recordId: string) => void;
  onSelectColumn: (colId: string) => void;
  onSelectVital: (vitalId: string) => void;
  isCollapsed?: boolean;
  onCollapse?: () => void;
}

export const VitalDetailsSidebar: React.FC<VitalDetailsSidebarProps> = ({
  vitalDef,
  linkedVitalDef,
  allVitalDefs,
  columns,
  records,
  selectedColumnId,
  tempSources,
  hrSources,
  onOpenSensorConfig,
  onSaveRecord,
  onDeleteRecord,
  onSelectColumn,
  onSelectVital,
  isCollapsed = false,
  onCollapse,
}) => {
  // If a source item was clicked (e.g. temp_source), let targetVital be the numeric one or vice versa
  const effectiveVitalDef = vitalDef.isSourceSelector && linkedVitalDef ? linkedVitalDef : vitalDef;
  const isTemp = effectiveVitalDef.id === 'temp';
  const isHR = effectiveVitalDef.id === 'hr';
  const isBP = effectiveVitalDef.id === 'bp';

  const selectedCol = columns.find((c) => c.id === selectedColumnId) || columns[columns.length - 1];

  // Current record in the active column
  const currentRecord = records.find(
    (r) => r.columnId === selectedCol?.id && r.vitalId === effectiveVitalDef.id
  );
  const currentSourceRecord = records.find(
    (r) => r.columnId === selectedCol?.id && r.vitalId === `${effectiveVitalDef.id}_source`
  );

  // Form states for quick entry
  const [inputValue, setInputValue] = useState<string>('');
  const [bpSystolic, setBpSystolic] = useState<string>('120');
  const [bpDiastolic, setBpDiastolic] = useState<string>('80');
  const [selectedSource, setSelectedSource] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [targetColId, setTargetColId] = useState<string>(selectedCol?.id || '');

  // Keypad temp helpers
  const [tempInt, setTempInt] = useState<number>(36);
  const [tempDec, setTempDec] = useState<number>(5);

  // Sync form when selected vital or column changes
  useEffect(() => {
    setTargetColId(selectedCol?.id || '');
    if (currentRecord) {
      if (isBP) {
        setInputValue(String(currentRecord.value));
        if (currentRecord.systolic) setBpSystolic(String(currentRecord.systolic));
        if (currentRecord.diastolic) setBpDiastolic(String(currentRecord.diastolic));
      } else {
        setInputValue(String(currentRecord.value));
        if (isTemp && typeof currentRecord.value === 'number') {
          const intPart = Math.floor(currentRecord.value);
          const decPart = Math.round((currentRecord.value - intPart) * 10);
          setTempInt(intPart);
          setTempDec(decPart);
        }
      }
      setNotes(currentRecord.notes || '');
    } else {
      setInputValue('');
      setNotes('');
    }

    // Set source
    if (currentSourceRecord) {
      setSelectedSource(String(currentSourceRecord.value));
    } else if (currentRecord?.sourceUsed) {
      setSelectedSource(currentRecord.sourceUsed);
    } else {
      if (isTemp) setSelectedSource(tempSources.find((s) => s.isActive)?.name || 'Oral');
      if (isHR) setSelectedSource(hrSources.find((s) => s.isActive)?.name || 'Monitor');
    }
  }, [effectiveVitalDef.id, selectedColumnId, currentRecord, currentSourceRecord, isBP, isTemp, isHR, tempSources, hrSources]);

  // Handle Temp Keypad clicks
  const handleKeypadInt = (val: number) => {
    setTempInt(val);
    const combined = Number(`${val}.${tempDec}`);
    setInputValue(String(combined));
  };

  const handleKeypadDec = (val: number) => {
    setTempDec(val);
    const combined = Number(`${tempInt}.${val}`);
    setInputValue(String(combined));
  };

  // Real-time validation computation
  const liveValidation: { status: ValidationStatus; label: string } = React.useMemo(() => {
    if (isBP) {
      const valStr = `${bpSystolic}/${bpDiastolic}`;
      const res = validateBloodPressure(valStr);
      if (res.status === 'critical') return { status: 'critical', label: 'Crítico: Hipotensión o Crisis Hipertensiva' };
      if (res.status === 'warning') return { status: 'warning', label: 'Alerta: Fuera de rango deseado' };
      return { status: 'normal', label: 'Normotensión (Rango Adecuado)' };
    }

    if (!inputValue) return { status: 'normal', label: 'Ingrese un valor' };
    const num = parseFloat(inputValue);
    if (isNaN(num)) return { status: 'normal', label: 'Formato no numérico' };

    const status = validateVitalValue(effectiveVitalDef, num);
    if (status === 'critical') {
      if (effectiveVitalDef.ranges && num >= effectiveVitalDef.ranges.maxCritical) {
        return { status: 'critical', label: '🔴 CRÍTICO: Severamente Alto' };
      }
      return { status: 'critical', label: '🔴 CRÍTICO: Severamente Bajo' };
    }
    if (status === 'warning') {
      if (effectiveVitalDef.ranges && num >= effectiveVitalDef.ranges.maxWarn) {
        return { status: 'warning', label: '⚠️ ALERTA: Elevado' };
      }
      return { status: 'warning', label: '⚠️ ALERTA: Bajo' };
    }
    return { status: 'normal', label: '✓ Rango Clínico Normal' };
  }, [inputValue, bpSystolic, bpDiastolic, isBP, effectiveVitalDef]);

  // Submit quick entry
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetColId) return;

    if (isBP) {
      const bpVal = `${bpSystolic}/${bpDiastolic}`;
      onSaveRecord(targetColId, 'bp', bpVal, undefined, notes);
      // Auto calculate MAP
      const s = parseInt(bpSystolic, 10);
      const d = parseInt(bpDiastolic, 10);
      if (!isNaN(s) && !isNaN(d)) {
        const mapVal = calculateMAP(s, d);
        onSaveRecord(targetColId, 'map', mapVal, undefined, 'Calculada automáticamente');
      }
    } else {
      if (!inputValue) return;
      const parsed = parseFloat(inputValue);
      const finalVal = isNaN(parsed) ? inputValue : parsed;
      onSaveRecord(targetColId, effectiveVitalDef.id, finalVal, selectedSource, notes);

      // If temperature or HR has a source selector, save the linked source record too
      if (isTemp && selectedSource) {
        onSaveRecord(targetColId, 'temp_source', selectedSource);
      }
      if (isHR && selectedSource) {
        onSaveRecord(targetColId, 'hr_source', selectedSource);
      }
    }
  };

  // Historical records for this vital across all columns
  const historyRecords = records
    .filter((r) => r.vitalId === effectiveVitalDef.id)
    .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));

  const availableSources = isTemp ? tempSources : isHR ? hrSources : [];

  if (isCollapsed) {
    return null;
  }

  return (
    <aside className="h-full flex flex-col bg-white border-l border-slate-300 shadow-xs overflow-y-auto mx-height-aside">
      {/* Top Header */}
      <div className="bg-slate-50 border-b border-slate-200 p-3 sticky top-0 z-20">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isTemp ? (
              <Thermometer className="w-5 h-5 text-orange-500 shrink-0" />
            ) : isHR ? (
              <Heart className="w-5 h-5 text-rose-500 shrink-0" />
            ) : isBP ? (
              <Activity className="w-5 h-5 text-austral-primary shrink-0" />
            ) : (
              <Layers className="w-5 h-5 text-austral-secondary shrink-0" />
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 m-0 leading-tight truncate">
                {effectiveVitalDef.fullName}
              </h3>
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5 flex-wrap">
                <span className="font-mono bg-blue-50 text-austral-secondary px-1 py-0.2 rounded font-semibold border border-blue-100">
                  {effectiveVitalDef.label}
                </span>
                <span>·</span>
                <span>Unidad: {effectiveVitalDef.unit || 'Texto'}</span>
                <span>·</span>
                <span className="text-slate-600 font-semibold">{selectedCol?.timeHsStr || `${selectedCol?.fullTime}hs`} ({selectedCol?.dateStr})</span>
              </div>
            </div>
          </div>

         
        </div>
      </div>

      <div className="p-3 space-y-4">
        {/* Evolution Chart (Chart.js) */}
        <section>
          <VitalEvolutionChart
            vitalDef={effectiveVitalDef}
            columns={columns}
            records={records}
            linkedRecords={records.filter((r) => r.vitalId === `${effectiveVitalDef.id}_source`)}
            selectedColumnId={selectedColumnId}
          />
        </section>

        {/* Quick Data Entry Form (Carga Dinámica) */}
        <section className="bg-slate-50 border border-slate-200 rounded p-3 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <PlusCircle className="w-4 h-4 text-austral-secondary" />
              Carga Rápida de Signo Vital
            </span>
            <span className="text-[10px] text-slate-500 font-mono">
              Col: <strong>{selectedCol?.timeHsStr || `${selectedCol?.fullTime}hs`}</strong>
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-2.5">
            {/* Column selector */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                  Hora de Registro:
                </label>
                <select
                  value={targetColId}
                  onChange={(e) => {
                    setTargetColId(e.target.value);
                    onSelectColumn(e.target.value);
                  }}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-austral-secondary focus:outline-none font-medium"
                >
                  {columns.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.timeHsStr || `${col.fullTime}hs`} - {col.dateStr} {col.isCurrent ? '• Actual / Nuevo' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sensor Source Selector (Temp Source / HR Source) */}
              {availableSources.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-semibold text-slate-600">
                      {effectiveVitalDef.label} Source:
                    </label>
                    <button
                      type="button"
                      onClick={onOpenSensorConfig}
                      className="btn btn-outline-primary btn-sm py-0 px-1.5 text-[10px]"
                      title="Personalizar lista de fuentes"
                    >
                      <Sliders className="w-2.5 h-2.5" />
                      Configurar
                    </button>
                  </div>
                  <select
                    value={selectedSource}
                    onChange={(e) => setSelectedSource(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-austral-secondary focus:outline-none font-medium"
                  >
                    {availableSources
                      .filter((s) => s.isActive)
                      .map((src) => (
                        <option key={src.id} value={src.name}>
                          {src.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            {/* Input Value with validation indicator */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                Valor ({effectiveVitalDef.unit || ''}):
              </label>

              {isBP ? (
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <div className="text-[10px] text-slate-500 mb-0.5">Sistólica (PAS)</div>
                    <input
                      type="number"
                      value={bpSystolic}
                      onChange={(e) => setBpSystolic(e.target.value)}
                      placeholder="120"
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-sm font-bold text-center font-mono focus:ring-1 focus:ring-austral-secondary focus:outline-none"
                    />
                  </div>
                  <span className="text-xl font-bold text-slate-400 pt-3">/</span>
                  <div className="flex-1">
                    <div className="text-[10px] text-slate-500 mb-0.5">Diastólica (PAD)</div>
                    <input
                      type="number"
                      value={bpDiastolic}
                      onChange={(e) => setBpDiastolic(e.target.value)}
                      placeholder="80"
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-sm font-bold text-center font-mono focus:ring-1 focus:ring-austral-secondary focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="relative">
                  <input
                    type="number"
                    step={effectiveVitalDef.ranges?.step || 1}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={`Ej: ${effectiveVitalDef.ranges?.normalMin || ''}`}
                    className={`w-full bg-white border rounded px-3 py-1.5 text-sm font-bold font-mono focus:outline-none transition-colors ${
                      liveValidation.status === 'critical'
                        ? 'border-red-500 text-red-700 bg-red-50/50'
                        : liveValidation.status === 'warning'
                        ? 'border-amber-500 text-amber-800 bg-amber-50/50'
                        : 'border-slate-300 text-slate-900 focus:border-austral-secondary'
                    }`}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                    {effectiveVitalDef.unit}
                  </span>
                </div>
              )}

              {/* Live Range Validation Badge */}
              <div className="mt-1 flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded ${
                    liveValidation.status === 'critical'
                      ? 'bg-red-100 text-red-800 border border-red-200'
                      : liveValidation.status === 'warning'
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  {liveValidation.status === 'critical' ? (
                    <AlertOctagon className="w-3 h-3 text-red-600" />
                  ) : liveValidation.status === 'warning' ? (
                    <AlertTriangle className="w-3 h-3 text-amber-600" />
                  ) : (
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  )}
                  {liveValidation.label}
                </span>

                {effectiveVitalDef.ranges && (
                  <span className="text-[10px] text-slate-500">
                    Normal: {effectiveVitalDef.ranges.normalMin} - {effectiveVitalDef.ranges.normalMax} {effectiveVitalDef.unit}
                  </span>
                )}
              </div>
            </div>

            {/* Quick Keypad for Temperature (like Epic Hyperspace screenshot) */}
            {isTemp && (
              <div className="bg-white border border-slate-200 rounded p-2 text-xs">
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>Teclado Rápido de Temperatura (°C)</span>
                  <span className="text-austral-secondary font-mono font-bold">{tempInt}.{tempDec} °C</span>
                </div>
                {/* Integer row */}
                <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
                  {[34, 35, 36, 37, 38, 39, 40, 41].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleKeypadInt(val)}
                      className={`btn btn-sm tabular-nums shrink-0 ${
                        tempInt === val ? 'btn-primary' : 'btn-outline-secondary'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
                {/* Decimal row */}
                <div className="flex gap-1 overflow-x-auto pt-1 scrollbar-none border-t border-slate-100">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((dec) => (
                    <button
                      key={dec}
                      type="button"
                      onClick={() => handleKeypadDec(dec)}
                      className={`btn btn-sm py-0.5 px-1.5 text-[11px] tabular-nums shrink-0 ${
                        tempDec === dec ? 'btn-primary' : 'btn-outline-secondary'
                      }`}
                    >
                      .{dec}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Clinical observation note */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                Nota u Observación Clínica (Opcional):
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej: Paciente en reposo, luego de medicación..."
                className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-austral-secondary focus:outline-none"
              />
            </div>

            {/* Save Button */}
            <button
              type="submit"
              className="btn btn-primary w-100"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar Registro</span>
            </button>
          </form>
        </section>

        {/* Clinical Ranges Reference (Mins / Maxes - Epic style) */}
        {effectiveVitalDef.ranges && (
          <section className="bg-white border border-slate-200 rounded p-3 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800">
                Rangos de Validación Clínica (Mins / Maxes)
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                {effectiveVitalDef.ranges.unit}
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between p-1 rounded bg-red-50 text-red-900">
                <span className="font-semibold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-600"></span>
                  Límite Crítico Máximo (Max):
                </span>
                <span className="font-bold tabular-nums">≥ {effectiveVitalDef.ranges.maxCritical}</span>
              </div>

              <div className="flex items-center justify-between p-1 rounded bg-amber-50 text-amber-900">
                <span className="font-semibold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  Alerta Advertencia (Warn Max):
                </span>
                <span className="font-bold tabular-nums">≥ {effectiveVitalDef.ranges.maxWarn}</span>
              </div>

              <div className="flex items-center justify-between p-1 rounded bg-emerald-50 text-emerald-900">
                <span className="font-semibold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                  Rango Normal Deseado:
                </span>
                <span className="font-bold tabular-nums">
                  {effectiveVitalDef.ranges.normalMin} - {effectiveVitalDef.ranges.normalMax}
                </span>
              </div>

              <div className="flex items-center justify-between p-1 rounded bg-amber-50 text-amber-900">
                <span className="font-semibold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  Alerta Advertencia (Warn Min):
                </span>
                <span className="font-bold tabular-nums">≤ {effectiveVitalDef.ranges.minWarn}</span>
              </div>

              <div className="flex items-center justify-between p-1 rounded bg-red-50 text-red-900">
                <span className="font-semibold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-600"></span>
                  Límite Crítico Mínimo (Min):
                </span>
                <span className="font-bold tabular-nums">≤ {effectiveVitalDef.ranges.minCritical}</span>
              </div>
            </div>
          </section>
        )}

        {/* Detailed History: Last Filed Values (24 hours) */}
        <section className="bg-white border border-slate-200 rounded p-3 shadow-2xs max-height-scroll">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-slate-500" />
              Histórico de Registros ({historyRecords.length})
            </span>
            <span className="text-[10px] text-slate-400">Últimas 24 hs</span>
          </div>

          {historyRecords.length === 0 ? (
            <p className="text-slate-400 text-xs italic text-center py-4 m-0">
              No hay mediciones registradas aún para este parámetro.
            </p>
          ) : (
            <div className="space-y-2">
              {historyRecords.map((rec) => {
                const col = columns.find((c) => c.id === rec.columnId);
                return (
                  <div
                    key={rec.id}
                    className="border border-slate-200 rounded p-2 text-xs bg-slate-50/50 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 text-sm tabular-nums">
                          {rec.value} {effectiveVitalDef.unit}
                        </span>
                        {rec.status === 'critical' ? (
                          <span className="bg-red-100 text-red-700 px-1.5 py-0.2 rounded font-bold text-[10px] flex items-center gap-0.5">
                            <AlertOctagon className="w-2.5 h-2.5" /> CRÍTICO
                          </span>
                        ) : rec.status === 'warning' ? (
                          <span className="bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-bold text-[10px] flex items-center gap-0.5">
                            <AlertTriangle className="w-2.5 h-2.5" /> ALERTA
                          </span>
                        ) : (
                          <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.2 rounded font-medium text-[10px]">
                            Normal
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteRecord(rec.id)}
                        className="btn btn-outline-danger btn-sm p-1 border-0"
                        title="Eliminar este registro"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="mt-1 text-[11px] text-slate-600 flex items-center justify-between">
                      <span>
                        Hora: <strong>{col?.fullTime || rec.recordedAt}</strong>
                      </span>
                      {rec.sourceUsed && (
                        <span className="bg-blue-50 text-austral-secondary px-1.5 py-0.5 rounded font-medium text-[10px]">
                          Fuente: {rec.sourceUsed}
                        </span>
                      )}
                    </div>

                    <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                      <User className="w-3 h-3 text-slate-400" />
                      <span>{rec.recordedBy}</span>
                    </div>

                    {rec.notes && (
                      <div className="mt-1 text-[11px] text-slate-700 bg-white border border-slate-200 rounded p-1.5 italic">
                        "{rec.notes}"
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
};
