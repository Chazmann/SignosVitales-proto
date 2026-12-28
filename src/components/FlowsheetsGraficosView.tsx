import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartData,
  ChartOptions,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { ArrowLeftRight, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { TimeColumn, VitalRecordValue, VitalSignDefinition } from '../types/clinical';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface FlowsheetsGraficosViewProps {
  vitalDefs: VitalSignDefinition[];
  columns: TimeColumn[];
  records: VitalRecordValue[];
  onSwitchToVitals?: () => void;
}

interface ComparableVitalMeta {
  id: string;
  cardTitle: string;
  unit: string;
  tolerableMin: number;
  tolerableMax: number;
  suggestedMin: number;
  suggestedMax: number;
  isPrimarySix: boolean;
}

const COMPARABLE_VITAL_CONFIG: Record<string, Omit<ComparableVitalMeta, 'id'>> = {
  hr: {
    cardTitle: 'Frecuencia Cardíaca',
    unit: 'lpm',
    tolerableMin: 60,
    tolerableMax: 100,
    suggestedMin: 40,
    suggestedMax: 110,
    isPrimarySix: true,
  },
  bp: {
    cardTitle: 'Presión Arterial',
    unit: 'mmHg',
    tolerableMin: 90,
    tolerableMax: 130,
    suggestedMin: 80,
    suggestedMax: 150,
    isPrimarySix: true,
  },
  temp: {
    cardTitle: 'Temperatura',
    unit: '°C',
    tolerableMin: 36.0,
    tolerableMax: 37.5,
    suggestedMin: 34,
    suggestedMax: 40,
    isPrimarySix: true,
  },
  resp: {
    cardTitle: 'Frecuencia Respiratoria',
    unit: 'rpm',
    tolerableMin: 12,
    tolerableMax: 20,
    suggestedMin: 10,
    suggestedMax: 25,
    isPrimarySix: true,
  },
  spo2: {
    cardTitle: 'Saturación de Oxígeno',
    unit: '%',
    tolerableMin: 95,
    tolerableMax: 100,
    suggestedMin: 80,
    suggestedMax: 100,
    isPrimarySix: true,
  },
  glucose: {
    cardTitle: 'Glucosa',
    unit: 'mg/dL',
    tolerableMin: 75,
    tolerableMax: 140,
    suggestedMin: 65,
    suggestedMax: 160,
    isPrimarySix: true,
  },
  map: {
    cardTitle: 'Presión Arterial Media',
    unit: 'mmHg',
    tolerableMin: 70,
    tolerableMax: 105,
    suggestedMin: 55,
    suggestedMax: 120,
    isPrimarySix: false,
  },
  pain: {
    cardTitle: 'Dolor (EVA)',
    unit: '/10',
    tolerableMin: 0,
    tolerableMax: 3,
    suggestedMin: 0,
    suggestedMax: 10,
    isPrimarySix: false,
  },
};

const DISPLAY_ORDER = ['hr', 'bp', 'temp', 'resp', 'spo2', 'glucose', 'map', 'pain'];

function parseNumericPoint(vitalId: string, rec?: VitalRecordValue): number | null {
  if (!rec || rec.value === '' || rec.value === undefined || rec.value === null) {
    return null;
  }
  if (vitalId === 'bp') {
    if (typeof rec.systolic === 'number' && !isNaN(rec.systolic)) {
      return rec.systolic;
    }
    const parts = String(rec.value).split('/');
    const sys = parseInt(parts[0]?.trim() || '', 10);
    return isNaN(sys) ? null : sys;
  }
  const num = typeof rec.value === 'number' ? rec.value : parseFloat(String(rec.value).replace(',', '.'));
  return isNaN(num) ? null : num;
}

function isPointOutOfRange(meta: ComparableVitalMeta, rec?: VitalRecordValue): boolean {
  const num = parseNumericPoint(meta.id, rec);
  if (num === null) return false;
  if (meta.id === 'bp') {
    let dia: number | null = typeof rec?.diastolic === 'number' ? rec.diastolic : null;
    if (dia === null && rec?.value) {
      const parts = String(rec.value).split('/');
      const parsedDia = parseInt(parts[1]?.trim() || '', 10);
      if (!isNaN(parsedDia)) dia = parsedDia;
    }
    if (dia !== null && (dia < 60 || dia > 85)) {
      return true;
    }
  }
  return num < meta.tolerableMin || num > meta.tolerableMax;
}

function formatAxisTimestamp(col: TimeColumn): string {
  const datePart = col.dateStr || '';
  return datePart ? `${datePart}, ${col.fullTime}` : `${col.fullTime} hs`;
}

export const FlowsheetsGraficosView: React.FC<FlowsheetsGraficosViewProps> = ({
  vitalDefs,
  columns,
  records,
  onSwitchToVitals,
}) => {
  const [comparedIds, setComparedIds] = useState<string[]>(['hr', 'bp']);
  const [showExtraParams, setShowExtraParams] = useState<boolean>(false);

  // Build ordered comparable vital metadata from definitions
  const allComparableMetas = useMemo<ComparableVitalMeta[]>(() => {
    const availableDefs = vitalDefs.filter((v) => !v.isSourceSelector && COMPARABLE_VITAL_CONFIG[v.id]);
    return DISPLAY_ORDER.map((id) => {
      const def = availableDefs.find((d) => d.id === id);
      if (!def) return null;
      const cfg = COMPARABLE_VITAL_CONFIG[id];
      const tolerableMin =
        id === 'bp'
          ? def.ranges?.minWarn ?? cfg.tolerableMin
          : id === 'temp'
          ? def.ranges?.minWarn ?? cfg.tolerableMin
          : def.ranges?.normalMin ?? cfg.tolerableMin;
      const tolerableMax = def.ranges?.normalMax ?? cfg.tolerableMax;

      return {
        id,
        cardTitle: cfg.cardTitle,
        unit: def.unit || cfg.unit,
        tolerableMin,
        tolerableMax,
        suggestedMin: cfg.suggestedMin,
        suggestedMax: cfg.suggestedMax,
        isPrimarySix: cfg.isPrimarySix,
      };
    }).filter((item): item is ComparableVitalMeta => item !== null);
  }, [vitalDefs]);

  const visibleMetas = useMemo(() => {
    if (showExtraParams) return allComparableMetas;
    return allComparableMetas.filter((m) => m.isPrimarySix || comparedIds.includes(m.id));
  }, [allComparableMetas, showExtraParams, comparedIds]);

  const extraParamsCount = useMemo(
    () => allComparableMetas.filter((m) => !m.isPrimarySix).length,
    [allComparableMetas]
  );

  // Filter columns to those containing at least one recorded comparable vital sign
  const activeColumns = useMemo(() => {
    const comparableSet = new Set(allComparableMetas.map((m) => m.id));
    return columns.filter((col) =>
      records.some(
        (r) =>
          r.columnId === col.id &&
          comparableSet.has(r.vitalId) &&
          r.value !== '' &&
          r.value !== null &&
          r.value !== undefined
      )
    );
  }, [columns, records, allComparableMetas]);

  // Lookup map: `${colId}_${vitalId}` -> VitalRecordValue
  const recordLookup = useMemo(() => {
    const map = new Map<string, VitalRecordValue>();
    for (const r of records) {
      map.set(`${r.columnId}_${r.vitalId}`, r);
    }
    return map;
  }, [records]);

  const handleToggleCompare = (vitalId: string) => {
    setComparedIds((prev) => {
      if (prev.includes(vitalId)) {
        return prev.filter((id) => id !== vitalId);
      }
      if (prev.length >= 2) {
        // FIFO swap so selecting a new parameter immediately compares with the most recently selected one
        return [prev[1], vitalId];
      }
      return [...prev, vitalId];
    });
  };

  const handleSwapAxes = () => {
    if (comparedIds.length === 2) {
      setComparedIds([comparedIds[1], comparedIds[0]]);
    }
  };

  const comparedMetas = useMemo(
    () =>
      comparedIds
        .map((id) => allComparableMetas.find((m) => m.id === id))
        .filter((m): m is ComparableVitalMeta => Boolean(m)),
    [comparedIds, allComparableMetas]
  );

  const xLabels = useMemo(() => activeColumns.map(formatAxisTimestamp), [activeColumns]);

  // Dual-axis comparison chart configuration
  const comparisonChartConfig = useMemo(() => {
    if (comparedMetas.length === 0 || activeColumns.length === 0) return null;

    const palette = [
      {
        border: '#3ec1c1',
        fill: 'rgba(62, 193, 193, 0.22)',
        axisId: 'y',
      },
      {
        border: '#f06a8a',
        fill: 'rgba(240, 106, 138, 0.22)',
        axisId: 'y1',
      },
    ];

    const datasets = comparedMetas.map((meta, idx) => {
      const colors = palette[idx] || palette[0];
      const points = activeColumns.map((col) => {
        const rec = recordLookup.get(`${col.id}_${meta.id}`);
        return parseNumericPoint(meta.id, rec);
      });

      return {
        label: meta.cardTitle,
        data: points,
        yAxisID: colors.axisId,
        borderColor: colors.border,
        backgroundColor: colors.fill,
        pointBackgroundColor: colors.border,
        pointBorderColor: '#ffffff',
        pointBorderWidth: 1,
        pointRadius: 3.5,
        pointHoverRadius: 5.5,
        borderWidth: 2.2,
        tension: 0.12,
        fill: 'origin' as const,
        spanGaps: true,
      };
    });

    const firstMeta = comparedMetas[0];
    const secondMeta = comparedMetas[1];

    const data: ChartData<'line'> = {
      labels: xLabels,
      datasets,
    };

    const options: ChartOptions<'line'> = {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          labels: {
            boxWidth: 28,
            boxHeight: 10,
            padding: 14,
            color: '#475569',
            font: {
              size: 11,
              weight: 500,
            },
          },
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.94)',
          titleFont: { size: 11, weight: 'bold' },
          bodyFont: { size: 11 },
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const meta = comparedMetas[ctx.datasetIndex];
              if (!meta) return '';
              const col = activeColumns[ctx.dataIndex];
              const rec = col ? recordLookup.get(`${col.id}_${meta.id}`) : undefined;
              const rawDisplay = rec?.value !== undefined ? String(rec.value) : String(ctx.parsed.y ?? '—');
              const out = isPointOutOfRange(meta, rec);
              return ` ${meta.cardTitle}: ${rawDisplay} ${meta.unit}${out ? ' (Fuera de rango)' : ''}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: {
            color: '#e2e8f0',
          },
          ticks: {
            color: '#64748b',
            font: { size: 10 },
            maxRotation: 0,
            autoSkip: true,
          },
        },
        y: {
          type: 'linear',
          display: true,
          position: 'left',
          title: {
            display: true,
            text: `${firstMeta.cardTitle} (${firstMeta.unit})`,
            color: '#475569',
            font: { size: 11, weight: 500 },
          },
          grid: {
            color: '#e2e8f0',
          },
          ticks: {
            color: '#475569',
            font: { size: 10 },
          },
        },
        ...(secondMeta
          ? {
              y1: {
                type: 'linear' as const,
                display: true,
                position: 'right' as const,
                title: {
                  display: true,
                  text: `${secondMeta.cardTitle} (${secondMeta.unit})`,
                  color: '#475569',
                  font: { size: 11, weight: 500 },
                },
                grid: {
                  drawOnChartArea: false,
                },
                ticks: {
                  color: '#475569',
                  font: { size: 10 },
                },
              },
            }
          : {}),
      },
    };

    return { data, options };
  }, [comparedMetas, activeColumns, recordLookup, xLabels]);

  const reversedColumns = useMemo(() => [...activeColumns].reverse(), [activeColumns]);

  // Empty state if all flowsheet records were cleared
  if (activeColumns.length === 0) {
    return (
      <div className="flex-1 overflow-y-auto bg-[#f4f7fb] p-4 flex items-center justify-center">
        <div className="bg-white border border-slate-300 rounded-xl p-6 max-w-md text-center">
          <h5 className="text-sm font-bold text-slate-800 mb-1.5">
            Sin mediciones registradas para graficar
          </h5>
          <p className="text-xs text-slate-600 mb-3">
            Registrá signos vitales en la planilla o adquirí datos desde el monitor multiparamétrico para visualizar las curvas de tendencia y comparaciones.
          </p>
          {onSwitchToVitals && (
            <button
              type="button"
              onClick={onSwitchToVitals}
              className="btn btn-primary btn-sm whitespace-nowrap"
            >
              Ir a Signos Vitales
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-[#f4f7fb] p-3 space-y-3">
      {/* Top Container: Vital Sign Cards Grid */}
      <section className="bg-white border border-slate-300 rounded-xl p-3">
        {/* Subtle Legend & Optional Parameter Expansion Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2 border-b border-slate-200/80 text-[11px] text-slate-600">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-semibold text-slate-700">
              Seleccioná hasta 2 signos vitales con &ldquo;Comparar&rdquo; para correlacionar su evolución
            </span>
            <div className="flex items-center gap-3 text-slate-500">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-4 border-t-2 border-dashed border-orange-400 inline-block" />
                Máx. tolerable
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-4 border-t-2 border-dashed border-rose-400 inline-block" />
                Mín. tolerable
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-red-600 inline-block" />
                Valor fuera de rango
              </span>
            </div>
          </div>

          {extraParamsCount > 0 && (
            <button
              type="button"
              onClick={() => setShowExtraParams((prev) => !prev)}
              className="btn btn-outline-secondary btn-sm whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>
                {showExtraParams
                  ? 'Ver 6 signos principales'
                  : `Mostrar PAM y Dolor (+${extraParamsCount})`}
              </span>
            </button>
          )}
        </div>

        {/* 3x2 Responsive Grid of Vital Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {visibleMetas.map((meta) => {
            const isSelected = comparedIds.includes(meta.id);

            const dataValues: (number | null)[] = [];
            const pointBgColors: string[] = [];
            const pointBorderColors: string[] = [];
            const pointRadii: number[] = [];

            activeColumns.forEach((col) => {
              const rec = recordLookup.get(`${col.id}_${meta.id}`);
              const val = parseNumericPoint(meta.id, rec);
              const outOfRange = isPointOutOfRange(meta, rec);

              dataValues.push(val);
              if (outOfRange) {
                pointBgColors.push('#ef4444');
                pointBorderColors.push('#dc2626');
                pointRadii.push(5);
              } else {
                pointBgColors.push('#2997ea');
                pointBorderColors.push('#2997ea');
                pointRadii.push(2.5);
              }
            });

            const numericOnly = dataValues.filter((v): v is number => v !== null);
            const dataMin = numericOnly.length > 0 ? Math.min(...numericOnly) : meta.suggestedMin;
            const dataMax = numericOnly.length > 0 ? Math.max(...numericOnly) : meta.suggestedMax;
            const yMin = Math.min(meta.suggestedMin, Math.floor(dataMin - (meta.id === 'temp' ? 0.8 : 4)));
            const yMax = Math.max(meta.suggestedMax, Math.ceil(dataMax + (meta.id === 'temp' ? 0.8 : 4)));

            const cardChartData: ChartData<'line'> = {
              labels: xLabels,
              datasets: [
                {
                  label: meta.cardTitle,
                  data: dataValues,
                  borderColor: '#2997ea',
                  backgroundColor: 'rgba(41, 151, 234, 0.18)',
                  borderWidth: 2,
                  fill: 'origin',
                  tension: 0.12,
                  spanGaps: true,
                  pointBackgroundColor: pointBgColors,
                  pointBorderColor: pointBorderColors,
                  pointRadius: pointRadii,
                  pointHoverRadius: 6,
                  order: 1,
                },
                {
                  label: 'Máx. tolerable',
                  data: activeColumns.map(() => meta.tolerableMax),
                  borderColor: '#fb923c',
                  borderWidth: 1.3,
                  borderDash: [5, 5],
                  pointRadius: 0,
                  pointHoverRadius: 0,
                  fill: false,
                  order: 2,
                },
                {
                  label: 'Mín. tolerable',
                  data: activeColumns.map(() => meta.tolerableMin),
                  borderColor: '#fb7185',
                  borderWidth: 1.3,
                  borderDash: [5, 5],
                  pointRadius: 0,
                  pointHoverRadius: 0,
                  fill: false,
                  order: 3,
                },
              ],
            };

            const cardChartOptions: ChartOptions<'line'> = {
              responsive: true,
              maintainAspectRatio: false,
              interaction: {
                mode: 'index',
                intersect: false,
              },
              plugins: {
                legend: {
                  display: false,
                },
                tooltip: {
                  backgroundColor: 'rgba(15, 23, 42, 0.94)',
                  titleFont: { size: 11, weight: 'bold' },
                  bodyFont: { size: 11 },
                  padding: 8,
                  filter: (item) => item.datasetIndex === 0,
                  callbacks: {
                    label: (ctx) => {
                      const col = activeColumns[ctx.dataIndex];
                      const rec = col ? recordLookup.get(`${col.id}_${meta.id}`) : undefined;
                      const displayVal =
                        rec?.value !== undefined ? String(rec.value) : String(ctx.parsed.y ?? '—');
                      const out = isPointOutOfRange(meta, rec);
                      return `${meta.cardTitle}: ${displayVal} ${meta.unit}${out ? ' (Fuera de rango)' : ''}`;
                    },
                    afterLabel: () =>
                      `Rango tolerable: ${meta.tolerableMin} – ${meta.tolerableMax} ${meta.unit}`,
                  },
                },
              },
              scales: {
                x: {
                  grid: {
                    color: '#f1f5f9',
                  },
                  ticks: {
                    color: '#64748b',
                    font: { size: 9.5 },
                    maxRotation: 22,
                    minRotation: 18,
                    autoSkip: false,
                  },
                },
                y: {
                  min: yMin,
                  max: yMax,
                  grid: {
                    color: '#e2e8f0',
                  },
                  ticks: {
                    color: '#64748b',
                    font: { size: 10 },
                    maxTicksLimit: 5,
                  },
                },
              },
            };

            return (
              <div
                key={meta.id}
                className={`border rounded-lg bg-white flex flex-col overflow-hidden transition-colors ${
                  isSelected ? 'border-blue-400 ring-1 ring-blue-500/20' : 'border-slate-300'
                }`}
              >
                {/* Card Header */}
                <div className="px-3 py-2 border-b border-slate-200 flex items-center justify-between gap-2 bg-white">
                  <h5 className="text-[13px] font-bold text-slate-800 m-0 truncate">
                    {meta.cardTitle}
                  </h5>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      onClick={() => handleToggleCompare(meta.id)}
                      className="text-xs font-medium text-slate-700 cursor-pointer select-none whitespace-nowrap"
                    >
                      Comparar
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isSelected}
                      aria-label={`Comparar ${meta.cardTitle}`}
                      onClick={() => handleToggleCompare(meta.id)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus:outline-none ${
                        isSelected ? 'bg-[#2563eb]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                          isSelected ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Card Chart Body */}
                <div className="p-2.5 h-[180px] w-full">
                  <Line data={cardChartData} options={cardChartOptions} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Container: Comparative Table + Dual-Axis Comparison Chart */}
      <section className="bg-white border border-slate-300 rounded-xl p-3">
        {comparedMetas.length === 0 ? (
          <div className="py-8 px-4 text-center">
            <h5 className="text-sm font-bold text-slate-800 mb-1">
              Ningún parámetro seleccionado para comparar
            </h5>
            <p className="text-xs text-slate-600 mb-3">
              Activá el interruptor &ldquo;Comparar&rdquo; en dos tarjetas superiores para analizar la correlación clínica entre parámetros.
            </p>
            <button
              type="button"
              onClick={() => setComparedIds(['hr', 'bp'])}
              className="btn btn-outline-primary btn-sm whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Comparar Frecuencia Cardíaca vs Presión Arterial</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
            {/* Left Side: Comparative Data Table */}
            <div className="lg:col-span-4 overflow-x-auto">
              <table className="w-full border-collapse border border-slate-300 text-xs tabular-nums">
                <thead>
                  <tr className="bg-[#2563eb] text-white">
                    <th className="py-2 px-2.5 text-center font-semibold border border-blue-700/40 whitespace-nowrap">
                      Fecha
                    </th>
                    {comparedMetas.map((meta) => (
                      <th
                        key={meta.id}
                        className="py-2 px-2.5 text-center font-semibold border border-blue-700/40 whitespace-nowrap"
                      >
                        {meta.cardTitle}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {reversedColumns.map((col, rowIdx) => (
                    <tr
                      key={col.id}
                      className={
                        rowIdx % 2 === 1
                          ? 'bg-slate-100/80 hover:bg-blue-50/40 transition-colors'
                          : 'bg-white hover:bg-blue-50/40 transition-colors'
                      }
                    >
                      <td className="py-2 px-2.5 text-center text-slate-800 border border-slate-200 whitespace-nowrap">
                        {formatAxisTimestamp(col)}
                      </td>
                      {comparedMetas.map((meta) => {
                        const rec = recordLookup.get(`${col.id}_${meta.id}`);
                        const rawVal =
                          rec && rec.value !== '' && rec.value !== undefined && rec.value !== null
                            ? String(rec.value)
                            : '—';
                        const outOfRange = isPointOutOfRange(meta, rec);

                        return (
                          <td
                            key={meta.id}
                            className={`py-2 px-2.5 text-center border border-slate-200 whitespace-nowrap ${
                              outOfRange ? 'text-red-600 font-bold' : 'text-slate-800 font-medium'
                            }`}
                            title={
                              outOfRange
                                ? `Fuera de rango tolerable (${meta.tolerableMin} – ${meta.tolerableMax} ${meta.unit})`
                                : `${meta.cardTitle}: dentro de parámetros`
                            }
                          >
                            {rawVal}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>

              {comparedMetas.length === 1 && (
                <p className="text-[11px] text-slate-500 mt-2 mb-0">
                  Activá &ldquo;Comparar&rdquo; en un segundo signo vital para superponer el eje derecho de comparación.
                </p>
              )}
            </div>

            {/* Right Side: Combined Comparison Chart Card */}
            <div className="lg:col-span-8 border border-slate-300 rounded-lg bg-white flex flex-col overflow-hidden">
              <div className="px-3.5 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/60">
                <h5 className="text-[13px] font-semibold text-slate-800 m-0">
                  Comparación:{' '}
                  {comparedMetas.map((m) => m.cardTitle).join(' vs ')}
                </h5>

                {comparedMetas.length === 2 && (
                  <button
                    type="button"
                    onClick={handleSwapAxes}
                    className="btn btn-outline-secondary btn-sm whitespace-nowrap"
                    title="Invertir ejes izquierdo y derecho"
                  >
                    <ArrowLeftRight className="w-3 h-3" />
                    <span>Invertir ejes</span>
                  </button>
                )}
              </div>

              <div className="p-3 flex-1 min-h-[250px]">
                {comparisonChartConfig && (
                  <Line
                    data={comparisonChartConfig.data}
                    options={comparisonChartConfig.options}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
