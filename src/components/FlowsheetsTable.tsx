import React, { useEffect, useRef, useState } from 'react';
import { VitalSignDefinition, TimeColumn, VitalRecordValue, SensorSourceOption } from '../types/clinical';
import {
  AlertTriangle,
  AlertOctagon,
  Sliders,
  ChevronDown,
  ChevronRight,
  Lock,
} from 'lucide-react';
import { calculateMAP, validateVitalValue } from '../data/initialRecords';

interface FlowsheetsTableProps {
  vitalDefs: VitalSignDefinition[];
  columns: TimeColumn[];
  records: VitalRecordValue[];
  selectedVitalId: string;
  selectedColumnId: string;
  editableColumnId: string;
  tempSources: SensorSourceOption[];
  hrSources: SensorSourceOption[];
  onSelectVital: (vitalId: string) => void;
  onSelectColumn: (colId: string) => void;
  onSetEditableColumn: (colId: string) => void;
  onSaveRecord: (colId: string, vitalId: string, val: string | number, source?: string) => void;
  onOpenSensorConfig: () => void;
  onToggleLockColumn: (colId: string) => void;
  onRequestDeleteColumn: (col: TimeColumn) => void;
  onClearColumnValues: (colId: string) => void;
  onAddColumn?: () => void;
  onExpandVitalDetails?: () => void;
}

export const FlowsheetsTable: React.FC<FlowsheetsTableProps> = ({
  vitalDefs,
  columns,
  records,
  selectedVitalId,
  selectedColumnId,
  editableColumnId,
  tempSources,
  hrSources,
  onSelectVital,
  onSelectColumn,
  onSetEditableColumn,
  onSaveRecord,
  onOpenSensorConfig,
  onToggleLockColumn,
  onRequestDeleteColumn,
  onClearColumnValues,
  onAddColumn,
  onExpandVitalDetails,
}) => {
  const [isVitalsExpanded, setIsVitalsExpanded] = useState<boolean>(true);
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [openMenuColId, setOpenMenuColId] = useState<string | null>(null);

  // References for keyboard navigation across editable inputs
  const inputRefs = useRef<Record<string, HTMLElement | null>>({});

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (openMenuColId && !(e.target as HTMLElement).closest('.col-dropdown-container')) {
        setOpenMenuColId(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [openMenuColId]);

  // Helper to get record
  const getRecord = (colId: string, vitalId: string) => {
    return records.find((r) => r.columnId === colId && r.vitalId === vitalId);
  };

  // Keyboard navigation: move between rows in the editable column
  const focusRow = (rowIndex: number, colId: string) => {
    if (rowIndex < 0 || rowIndex >= vitalDefs.length) return;
    const nextVital = vitalDefs[rowIndex];
    const key = `${colId}_${nextVital.id}`;
    const el = inputRefs.current[key];
    if (el) {
      onSelectVital(nextVital.id);
      requestAnimationFrame(() => {
        el.focus();
        if (el instanceof HTMLInputElement) {
          el.select();
        }
      });
    }
  };

  const handleInputKeyDown = (
    e: React.KeyboardEvent,
    rowIndex: number,
    colId: string,
    vital: VitalSignDefinition
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) {
        focusRow(rowIndex - 1, colId);
      } else {
        focusRow(rowIndex + 1, colId);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusRow(rowIndex + 1, colId);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusRow(rowIndex - 1, colId);
    }
  };

  // When clicking on historical locked cells
  const handleHistoricalCellClick = (col: TimeColumn, vital: VitalSignDefinition) => {
    onSelectColumn(col.id);
    onSelectVital(vital.id);
    onExpandVitalDetails?.();
    setLockedNotice(
      `Medición de las ${col.fullTime}hs seleccionada. Datos protegidos en la tabla: use el menú de 3 puntos (⋮) para Desbloquear o edite desde el panel derecho.`
    );
    setTimeout(() => {
      setLockedNotice(null);
    }, 4500);
  };

  // Ref to track which column has already had its initial focus performed
  const lastFocusedColIdRef = useRef<string | null>(null);

  // Auto-focus the first cell ONLY ONCE when a new editable column is designated or changed
  useEffect(() => {
    if (editableColumnId && editableColumnId !== lastFocusedColIdRef.current) {
      lastFocusedColIdRef.current = editableColumnId;

      // Only auto-focus if the user doesn't already have focus inside another table input
      const activeEl = document.activeElement;
      const isAlreadyInside =
        activeEl && Object.values(inputRefs.current).some((ref) => ref === activeEl);

      if (!isAlreadyInside && vitalDefs.length > 0) {
        const firstVitalKey = `${editableColumnId}_${vitalDefs[0].id}`;
        const timer = setTimeout(() => {
          const el = inputRefs.current[firstVitalKey];
          if (el) {
            el.focus();
            if (el instanceof HTMLInputElement) {
              el.select();
            }
          }
        }, 50);
        return () => clearTimeout(timer);
      }
    }
  }, [editableColumnId]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-white border-r border-slate-300">
      {/* Notice bar for historical locked data */}
      {lockedNotice && (
        <div className="bg-amber-50 border-b border-amber-200 px-3 py-1.5 text-xs text-amber-900 flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>{lockedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setLockedNotice(null)}
            className="btn btn-outline-secondary btn-sm py-0 px-1.5 ms-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Table Container */}
      <div className="flex-1 overflow-auto">
        {columns.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-slate-50">
            <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-austral-secondary text-2xl mb-3 shadow-2xs">
              <i className="fa-solid fa-table-columns"></i>
            </div>
            <h4 className="text-base font-bold text-slate-800">
              No hay columnas de registro horario
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mt-1 mb-4">
              Se han eliminado todas las columnas de la hoja. Puede insertar una nueva columna con el horario actual para comenzar a registrar signos vitales.
            </p>
            {onAddColumn && (
              <button
                type="button"
                onClick={onAddColumn}
                className="btn btn-primary"
              >
                <i className="fa-solid fa-plus text-xs"></i>
                <span>+ Insertar Columna Horaria</span>
              </button>
            )}
          </div>
        ) : (
          <table className="w-full flowsheet-table select-none">
            <thead>
              <tr className="bg-[#eef4fb] text-slate-700">
                {/* Frozen Left Corner Header */}
                <th className="flowsheet-row-header w-64 text-left p-2 font-bold text-xs border-slate-300">
                  <div className="flex items-center justify-between">
                    <span>Parámetro Clínico</span>
                    <span className="text-[10px] text-slate-400 font-normal">
                      Flechas ↑ ↓ para navegar
                    </span>
                  </div>
                </th>

                {/* Time Columns Headers */}
                {columns.map((col) => {
                  const isSelectedCol = col.id === selectedColumnId;
                  const isEditable = (col.id === editableColumnId || col.isLocked === false) && col.isLocked !== true;
                  const isMenuOpen = openMenuColId === col.id;

                  return (
                    <th
                      key={col.id}
                      onClick={() => {
                        onSelectColumn(col.id);
                      }}
                      className={`text-center py-2 px-2 border-slate-300 transition-colors cursor-pointer min-w-[125px] relative group ${
                        isEditable
                          ? 'bg-austral-primary text-white font-black shadow-md border-b-2 border-b-orange-400'
                          : isSelectedCol
                          ? 'bg-blue-100 text-austral-primary font-bold'
                          : 'hover:bg-blue-50 text-slate-800 font-bold'
                      }`}
                    >
                      <div className="flex flex-col items-center justify-center relative">
                        {/* 3-Dots Dropdown Trigger Button */}
                        <div className="absolute -top-1 -right-1 col-dropdown-container">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuColId(isMenuOpen ? null : col.id);
                            }}
                            className={`w-6 h-6 rounded flex items-center justify-center transition-colors cursor-pointer ${
                              isEditable
                                ? 'text-white/80 hover:text-white hover:bg-white/20'
                                : 'text-slate-400 hover:text-slate-800 hover:bg-slate-200/70'
                            }`}
                            title="Opciones del registro horario (Eliminar, Bloquear/Desbloquear)"
                          >
                            <i className="fa-solid fa-ellipsis-vertical text-xs"></i>
                          </button>

                          {/* Dropdown Menu */}
                          {isMenuOpen && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute top-full right-0 mt-1 w-56 bg-white rounded-md shadow-xl border border-slate-300 z-50 py-1 text-left text-slate-800 font-normal animate-fadeIn"
                            >
                              {/* Menu Header with time & status badge */}
                              <div className="px-3 py-1.5 border-b border-slate-100 bg-slate-50 text-[11px] font-semibold text-slate-700 flex items-center justify-between">
                                <span className="font-bold text-slate-800 font-mono">
                                  {col.timeHsStr || `${col.fullTime}hs`}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                    isEditable
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                      : 'bg-slate-200 text-slate-700'
                                  }`}
                                >
                                  {isEditable ? '🔓 Editable' : '🔒 Bloqueado'}
                                </span>
                              </div>

                              {/* Action 1: BLOQUEAR / DESBLOQUEAR */}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuColId(null);
                                  onToggleLockColumn(col.id);
                                }}
                                className="w-full px-3 py-2 text-xs text-left hover:bg-slate-100 flex items-center gap-2 cursor-pointer transition-colors"
                              >
                                {isEditable ? (
                                  <>
                                    <i className="fa-solid fa-lock text-slate-600 w-4 text-center"></i>
                                    <span>
                                      <strong>Bloquear</strong> (Solo lectura)
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <i className="fa-solid fa-lock-open text-emerald-600 w-4 text-center"></i>
                                    <span>
                                      <strong>Desbloquear</strong> (Carga directa)
                                    </span>
                                  </>
                                )}
                              </button>

                              {/* Action 2: Ver en gráfico evolutivo */}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuColId(null);
                                  onSelectColumn(col.id);
                                  onExpandVitalDetails?.();
                                }}
                                className="w-full px-3 py-2 text-xs text-left hover:bg-slate-100 flex items-center gap-2 cursor-pointer transition-colors"
                              >
                                <i className="fa-solid fa-chart-line text-blue-600 w-4 text-center"></i>
                                <span>Ver en gráfica evolutiva</span>
                              </button>

                              {/* Action 3: Limpiar valores del horario */}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuColId(null);
                                  onClearColumnValues(col.id);
                                }}
                                className="w-full px-3 py-2 text-xs text-left hover:bg-slate-100 flex items-center gap-2 cursor-pointer transition-colors text-slate-700"
                              >
                                <i className="fa-solid fa-broom text-amber-600 w-4 text-center"></i>
                                <span>Vaciar valores del horario</span>
                              </button>

                              <div className="border-t border-slate-100 my-1"></div>

                              {/* Action 4: ELIMINAR REGISTRO COMPLETO */}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuColId(null);
                                  onRequestDeleteColumn(col);
                                }}
                                className="w-full px-3 py-2 text-xs text-left text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer font-bold transition-colors"
                              >
                                <i className="fa-solid fa-trash-can text-red-600 w-4 text-center"></i>
                                <span>Eliminar registro completo</span>
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Column Time & Badges */}
                        <div className="flex items-center justify-center gap-1.5 pr-3">
                          <span
                            className={`h5 font-bold mb-0 tracking-tight leading-tight ${
                              isEditable ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            {col.timeHsStr || `${col.fullTime}hs`}
                          </span>
                          {isEditable ? (
                            <span
                              className="bg-orange-500 text-white text-[9px] px-1 py-0.2 rounded font-extrabold uppercase shadow-2xs whitespace-nowrap flex items-center gap-0.5"
                              title="Columna habilitada para carga directa de datos"
                            >
                              <i className="fa-solid fa-pen text-[8px]"></i>
                              <span>Edición</span>
                            </span>
                          ) : (
                            <span title="Registro protegido (solo lectura en tabla). Use el menú ⋮ para desbloquear.">
                              <i className="fa-solid fa-lock text-slate-400 text-[10px] opacity-75"></i>
                            </span>
                          )}
                        </div>

                        {/* Date subtitle */}
                        <span
                          className={`text-muted text-[11px] font-normal leading-tight mt-0.5 ${
                            isEditable ? 'text-white' : 'text-slate-500'
                          }`}
                        >
                          {col.dateStr}
                        </span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {/* Group Header: Vital Signs */}
              <tr className="bg-[#e2edf9] border-b border-slate-300">
                <td
                  colSpan={columns.length + 1}
                  className="py-1 px-2 font-bold text-xs text-austral-primary border-slate-300"
                >
                  <button
                    onClick={() => setIsVitalsExpanded(!isVitalsExpanded)}
                    className="flex items-center gap-1.5 hover:text-austral-secondary font-bold text-xs cursor-pointer"
                  >
                    {isVitalsExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                    <span>Signos Vitales (Vital Signs)</span>
                  </button>
                </td>
              </tr>

              {isVitalsExpanded &&
                vitalDefs.map((vital, rowIndex) => {
                  const isRowSelected = selectedVitalId === vital.id;

                  return (
                    <tr
                      key={vital.id}
                      onClick={() => {
                        onSelectVital(vital.id);
                        onExpandVitalDetails?.();
                      }}
                      className={`transition-colors cursor-pointer ${
                        isRowSelected ? 'bg-blue-50/70 font-medium' : 'hover:bg-slate-50'
                      }`}
                    >
                      {/* Row Header Cell */}
                      <th
                        className={`flowsheet-row-header text-left py-1.5 px-2.5 text-xs border-slate-300 ${
                          isRowSelected
                            ? 'bg-[#dbeafe] bg-austral-secondary text-white font-bold border-l-4 border-l-austral-secondary'
                            : 'text-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <span>{vital.label}</span>
                            {vital.unit && (
                              <span className="text-[10px] text-slate-500 font-normal">
                                ({vital.unit})
                              </span>
                            )}
                          </div>

                          {/* Sensor settings icon for source rows */}
                          {vital.isSourceSelector && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenSensorConfig();
                              }}
                              className="btn btn-outline-secondary btn-sm p-0.5 border-0"
                              title="Personalizar lista de fuentes de sensor"
                            >
                              <Sliders className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </th>

                      {/* Value Cells for each column */}
                      {columns.map((col) => {
                        const rec = getRecord(col.id, vital.id);
                        const isEditableCol =
                          (col.id === editableColumnId || col.isLocked === false) &&
                          col.isLocked !== true;
                        const isCellSelected =
                          selectedVitalId === vital.id && selectedColumnId === col.id;

                        // 1. EDITABLE COLUMN: Direct input inside the cell
                        if (isEditableCol) {
                          const cellKey = `${col.id}_${vital.id}`;
                          const currentVal = rec ? String(rec.value) : '';

                          // Evaluate live validation status
                          let valStatus = rec?.status || 'normal';
                          if (currentVal && vital.ranges && typeof rec?.value === 'number') {
                            valStatus = validateVitalValue(vital, rec.value);
                          }

                          const isWarn = valStatus === 'warning';
                          const isCrit = valStatus === 'critical';

                          return (
                            <td
                              key={cellKey}
                              onClick={() => {
                                onSelectColumn(col.id);
                                onSelectVital(vital.id);
                              }}
                              className={`p-1 border-slate-300 transition-colors ${
                                isCrit
                                  ? 'bg-red-50/80'
                                  : isWarn
                                  ? 'bg-amber-50/80'
                                  : 'bg-blue-50/20'
                              } ${
                                isCellSelected
                                  ? 'ring-2 ring-inset ring-austral-secondary'
                                  : ''
                              }`}
                            >
                              {vital.isSourceSelector ? (
                                /* Selector de Sensor en la celda (Temp Source / HR Source) */
                                <div className="flex items-center gap-1">
                                  <select
                                    ref={(el) => {
                                      inputRefs.current[cellKey] = el;
                                    }}
                                    value={currentVal || ''}
                                    onChange={(e) => {
                                      onSaveRecord(col.id, vital.id, e.target.value);
                                    }}
                                    onFocus={() => {
                                      onSelectColumn(col.id);
                                      onSelectVital(vital.id);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        if (e.shiftKey) {
                                          focusRow(rowIndex - 1, col.id);
                                        } else {
                                          focusRow(rowIndex + 1, col.id);
                                        }
                                      }
                                    }}
                                    className="w-full bg-white border border-slate-300 rounded px-1 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-austral-secondary focus:border-austral-secondary shadow-2xs"
                                  >
                                    <option value="" disabled>
                                      Seleccionar sensor...
                                    </option>
                                    {(vital.id === 'temp_source' ? tempSources : hrSources)
                                      .filter((s) => s.isActive)
                                      .map((src) => (
                                        <option key={src.id} value={src.name}>
                                          {src.name}
                                        </option>
                                      ))}
                                  </select>
                                </div>
                              ) : (
                                /* Input directo en la celda para valores numéricos o texto */
                                <div className="relative flex items-center">
                                  <input
                                    ref={(el) => {
                                      inputRefs.current[cellKey] = el;
                                    }}
                                    type="text"
                                    inputMode={vital.id === 'bp' ? 'text' : 'decimal'}
                                    value={currentVal}
                                    placeholder={
                                      vital.id === 'bp'
                                        ? '120/80'
                                        : vital.ranges
                                        ? String(vital.ranges.normalMin)
                                        : '0'
                                    }
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      let parsed: string | number = val;
                                      if (vital.isNumeric && val.trim() !== '') {
                                        if (val.endsWith('.') || val.endsWith(',')) {
                                          parsed = val;
                                        } else {
                                          const normalized = val.replace(',', '.');
                                          const n = parseFloat(normalized);
                                          if (!isNaN(n)) parsed = n;
                                        }
                                      }
                                      onSaveRecord(col.id, vital.id, parsed);

                                      // If BP, auto calculate MAP
                                      if (vital.id === 'bp' && val.includes('/')) {
                                        const parts = val.split('/');
                                        const s = parseInt(parts[0], 10);
                                        const d = parseInt(parts[1], 10);
                                        if (!isNaN(s) && !isNaN(d)) {
                                          const map = calculateMAP(s, d);
                                          onSaveRecord(col.id, 'map', map);
                                        }
                                      }
                                    }}
                                    onFocus={() => {
                                      onSelectColumn(col.id);
                                      onSelectVital(vital.id);
                                    }}
                                    onKeyDown={(e) =>
                                      handleInputKeyDown(e, rowIndex, col.id, vital)
                                    }
                                    className={`w-full bg-white border rounded px-1.5 py-1 text-xs font-bold text-center tabular-nums shadow-2xs transition-colors focus:outline-none ${
                                      isCrit
                                        ? 'border-red-500 text-red-700 bg-red-50 focus:ring-1 focus:ring-red-400'
                                        : isWarn
                                        ? 'border-amber-500 text-amber-800 bg-amber-50 focus:ring-1 focus:ring-amber-400'
                                        : 'border-slate-300 text-slate-900 focus:border-austral-secondary focus:ring-1 focus:ring-austral-secondary'
                                    }`}
                                  />

                                  {/* Alerta icon overlay inside cell if out of range */}
                                  {isCrit && (
                                    <AlertOctagon className="w-3 h-3 text-red-600 absolute right-1 pointer-events-none" />
                                  )}
                                  {isWarn && (
                                    <AlertTriangle className="w-3 h-3 text-amber-600 absolute right-1 pointer-events-none" />
                                  )}
                                </div>
                              )}
                            </td>
                          );
                        }

                        // 2. HISTORICAL COLUMN: Read-only in table (editable via right sidebar or by unlocking column)
                        let cellStatusClass = '';
                        if (rec) {
                          if (rec.status === 'critical') {
                            cellStatusClass = 'flowsheet-danger-cell';
                          } else if (rec.status === 'warning') {
                            cellStatusClass = 'flowsheet-warn-cell';
                          }
                        }

                        return (
                          <td
                            key={`${col.id}_${vital.id}`}
                            onClick={() => handleHistoricalCellClick(col, vital)}
                            className={`text-center py-1.5 px-2 text-xs border-slate-300 relative transition-all cursor-pointer ${
                              cellStatusClass
                            } ${isCellSelected ? 'flowsheet-cell-selected' : ''}`}
                            title="Dato protegido en tabla. Puede editarlo desde el panel derecho o desbloquear la columna con el menú de 3 puntos (⋮)."
                          >
                            <div className="flex items-center justify-center gap-1 min-h-[22px]">
                              {/* Warning / Critical Icon */}
                              {rec?.status === 'critical' && (
                                <AlertOctagon className="w-3 h-3 text-red-700 shrink-0" />
                              )}
                              {rec?.status === 'warning' && (
                                <AlertTriangle className="w-3 h-3 text-amber-700 shrink-0" />
                              )}

                              {/* Value Display */}
                              {rec ? (
                                <div className="flex items-baseline gap-1">
                                  <span className="tabular-nums font-bold">
                                    {rec.value}
                                  </span>

                                  {/* Aux °F conversion for Temp like Epic */}
                                  {vital.id === 'temp' && typeof rec.value === 'number' && (
                                    <span className="text-[10px] text-slate-500 font-normal">
                                      ({((rec.value * 9) / 5 + 32).toFixed(1)})
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-300 text-[10px]">-</span>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}
      </div>

      {/* Legend & Help Footer Bar */}
      <div className="bg-[#f8fafc] border-t border-slate-300 p-2 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2 select-none">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-slate-700 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-orange-500"></span>
            Columna en Edición (
            {columns.find((c) => (c.id === editableColumnId || c.isLocked === false) && c.isLocked !== true)?.timeHsStr ||
              columns.find((c) => (c.id === editableColumnId || c.isLocked === false) && c.isLocked !== true)?.fullTime ||
              'Ninguna'}
            ):
          </span>
          <span className="text-slate-700">
            Inserción directa en celdas · Navegación con flechas{' '}
            <kbd className="bg-slate-200 text-slate-800 px-1 py-0.2 rounded font-mono text-[10px]">
              ↑
            </kbd>{' '}
            <kbd className="bg-slate-200 text-slate-800 px-1 py-0.2 rounded font-mono text-[10px]">
              ↓
            </kbd>{' '}
            y{' '}
            <kbd className="bg-slate-200 text-slate-800 px-1 py-0.2 rounded font-mono text-[10px]">
              Enter
            </kbd>
          </span>
        </div>

        <div className="flex items-center gap-3 text-slate-500">
          <span className="flex items-center gap-1">
            <i className="fa-solid fa-ellipsis-vertical text-slate-400"></i>
            <span>Menú de columna: <strong>Eliminar, Bloquear/Desbloquear</strong></span>
          </span>
          <span>·</span>
          <span className="flex items-center gap-1">
            <Lock className="w-3 h-3 text-slate-400" />
            <span>Columnas bloqueadas: Solo lectura en tabla (o editar en panel derecho)</span>
          </span>
        </div>
      </div>
    </div>
  );
};
