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
  ChartOptions,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { VitalSignDefinition, TimeColumn, VitalRecordValue } from '../types/clinical';
import { Activity, TrendingUp, AlertTriangle } from 'lucide-react';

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

interface VitalEvolutionChartProps {
  vitalDef: VitalSignDefinition;
  columns: TimeColumn[];
  records: VitalRecordValue[];
  linkedRecords?: VitalRecordValue[]; // e.g. temp_source records
  selectedColumnId: string;
}

export const VitalEvolutionChart: React.FC<VitalEvolutionChartProps> = ({
  vitalDef,
  columns,
  records,
  linkedRecords = [],
  selectedColumnId,
}) => {
  const [unitMode, setUnitMode] = useState<'C' | 'F'>('C');

  // Filter records for this vital
  const sortedData = useMemo(() => {
    return columns.map((col) => {
      const rec = records.find((r) => r.columnId === col.id && r.vitalId === vitalDef.id);
      const linkedRec = linkedRecords.find((r) => r.columnId === col.id);
      const source = rec?.sourceUsed || (linkedRec?.value ? String(linkedRec.value) : undefined);

      let numVal: number | null = null;
      let sysVal: number | null = null;
      let diaVal: number | null = null;

      if (rec) {
        if (typeof rec.value === 'number') {
          numVal = rec.value;
        } else if (vitalDef.id === 'bp' && rec.systolic && rec.diastolic) {
          sysVal = rec.systolic;
          diaVal = rec.diastolic;
        } else {
          const parsed = parseFloat(String(rec.value));
          if (!isNaN(parsed)) numVal = parsed;
        }
      }

      return {
        column: col,
        record: rec,
        source,
        value: numVal,
        systolic: sysVal,
        diastolic: diaVal,
        status: rec?.status || 'normal',
      };
    });
  }, [columns, records, linkedRecords, vitalDef.id]);

  // Handle BP special case (dual lines: Systolic and Diastolic)
  const isBP = vitalDef.id === 'bp';

  // Compute stats
  const numericValues = sortedData
    .map((d) => (unitMode === 'F' && d.value !== null && vitalDef.id === 'temp' ? (d.value * 9) / 5 + 32 : d.value))
    .filter((v): v is number => v !== null);

  const stats = useMemo(() => {
    if (numericValues.length === 0) return null;
    const min = Math.min(...numericValues);
    const max = Math.max(...numericValues);
    const avg = numericValues.reduce((a, b) => a + b, 0) / numericValues.length;
    const latest = numericValues[numericValues.length - 1];
    return { min, max, avg, latest };
  }, [numericValues]);

  // Chart dataset preparation
  const chartData = useMemo(() => {
    const labels = sortedData.map((d) => d.column.timeHsStr || `${d.column.fullTime}hs`);

    if (isBP) {
      const sysPoints = sortedData.map((d) => d.systolic);
      const diaPoints = sortedData.map((d) => d.diastolic);

      return {
        labels,
        datasets: [
          {
            label: 'PAS (Sistólica)',
            data: sysPoints,
            borderColor: '#2a3792',
            backgroundColor: 'rgba(42, 55, 146, 0.1)',
            borderWidth: 2.5,
            pointBackgroundColor: '#2a3792',
            pointRadius: 5,
            pointHoverRadius: 7,
            tension: 0.25,
          },
          {
            label: 'PAD (Diastólica)',
            data: diaPoints,
            borderColor: '#3a73cb',
            backgroundColor: 'rgba(58, 115, 203, 0.1)',
            borderWidth: 2,
            borderDash: [4, 4],
            pointBackgroundColor: '#3a73cb',
            pointRadius: 5,
            pointHoverRadius: 7,
            tension: 0.25,
          },
        ],
      };
    }

    const values = sortedData.map((d) => {
      if (d.value === null) return null;
      if (vitalDef.id === 'temp' && unitMode === 'F') {
        return Number(((d.value * 9) / 5 + 32).toFixed(1));
      }
      return d.value;
    });

    // Custom point colors based on status
    const pointColors = sortedData.map((d) => {
      if (!d.record) return '#94a3b8';
      if (d.status === 'critical') return '#ef4444';
      if (d.status === 'warning') return '#f59e0b';
      return '#3a73cb';
    });

    const pointRadius = sortedData.map((d) => (d.column.id === selectedColumnId ? 7 : 5));

    return {
      labels,
      datasets: [
        {
          label: `${vitalDef.label} (${vitalDef.id === 'temp' ? `°${unitMode}` : vitalDef.unit || ''})`,
          data: values,
          borderColor: '#3a73cb',
          backgroundColor: 'rgba(58, 115, 203, 0.08)',
          fill: true,
          borderWidth: 2.5,
          pointBackgroundColor: pointColors,
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius,
          pointHoverRadius: 8,
          tension: 0.3,
        },
      ],
    };
  }, [sortedData, isBP, vitalDef, unitMode, selectedColumnId]);

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: isBP,
        position: 'top',
        labels: {
          boxWidth: 12,
          font: { size: 11, family: 'Plus Jakarta Sans' },
        },
      },
      tooltip: {
        backgroundColor: '#0f172a',
        titleFont: { size: 12, weight: 'bold' },
        bodyFont: { size: 11 },
        padding: 10,
        callbacks: {
          title: (context) => {
            const item = sortedData[context[0].dataIndex];
            return `${item.column.timeHsStr || item.column.fullTime + 'hs'} · Fecha: ${item.column.dateStr}`;
          },
          label: (context) => {
            const index = context.dataIndex;
            const item = sortedData[index];
            const rawVal = context.raw;
            if (rawVal === null || rawVal === undefined) return 'Sin registro';

            const unit = vitalDef.id === 'temp' ? `°${unitMode}` : vitalDef.unit || '';
            const statusLabel =
              item.status === 'critical' ? '🔴 CRÍTICO' : item.status === 'warning' ? '⚠️ ALERTA' : '✓ Normal';
            const sourceStr = item.source ? ` | Fuente: ${item.source}` : '';
            return `${context.dataset.label}: ${rawVal} ${unit} (${statusLabel})${sourceStr}`;
          },
          afterBody: (context) => {
            const index = context[0].dataIndex;
            const item = sortedData[index];
            if (item?.record?.notes) {
              return `Nota: "${item.record.notes}"`;
            }
            return '';
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: true,
          color: '#f1f5f9',
        },
        ticks: {
          font: { size: 10, family: 'JetBrains Mono' },
          color: '#64748b',
        },
      },
      y: {
        grid: {
          color: '#e2e8f0',
        },
        ticks: {
          font: { size: 10, family: 'JetBrains Mono' },
          color: '#64748b',
        },
        suggestedMin: vitalDef.ranges
          ? vitalDef.id === 'temp' && unitMode === 'F'
            ? 95
            : vitalDef.ranges.minWarn - 1
          : undefined,
        suggestedMax: vitalDef.ranges
          ? vitalDef.id === 'temp' && unitMode === 'F'
            ? 105
            : vitalDef.ranges.maxWarn + 1
          : undefined,
      },
    },
  };

  return (
    <div className="bg-white rounded border border-slate-200 p-3 shadow-2xs">
      {/* Chart sub-header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <TrendingUp className="w-4 h-4 text-austral-secondary" />
          <span className="font-bold text-xs text-slate-800">Evolución Temporal Interactiva</span>
        </div>

        {vitalDef.id === 'temp' && (
          <div className="btn-group btn-group-sm" role="group" aria-label="Unidad de temperatura">
            <button
              type="button"
              onClick={() => setUnitMode('C')}
              className={`btn ${unitMode === 'C' ? 'btn-primary' : 'btn-outline-secondary'}`}
            >
              °C
            </button>
            <button
              type="button"
              onClick={() => setUnitMode('F')}
              className={`btn ${unitMode === 'F' ? 'btn-primary' : 'btn-outline-secondary'}`}
            >
              °F
            </button>
          </div>
        )}
      </div>

      {/* Responsive Chart Container */}
      <div className="h-44 w-full">
        <Line data={chartData} options={options} />
      </div>

      {/* KPI Stats Strip */}
      {stats && (
        <div className="grid grid-cols-4 gap-2 mt-2 pt-2 border-t border-slate-100 text-center">
          <div className="bg-slate-50 p-1 rounded">
            <span className="block text-[10px] text-slate-500 font-medium">Último</span>
            <span className="text-xs font-bold text-slate-900 tabular-nums">
              {stats.latest?.toFixed(vitalDef.id === 'temp' ? 1 : 0)}
            </span>
          </div>
          <div className="bg-slate-50 p-1 rounded">
            <span className="block text-[10px] text-slate-500 font-medium">Mínimo</span>
            <span className="text-xs font-bold text-blue-700 tabular-nums">
              {stats.min.toFixed(vitalDef.id === 'temp' ? 1 : 0)}
            </span>
          </div>
          <div className="bg-slate-50 p-1 rounded">
            <span className="block text-[10px] text-slate-500 font-medium">Promedio</span>
            <span className="text-xs font-bold text-slate-700 tabular-nums">
              {stats.avg.toFixed(vitalDef.id === 'temp' ? 1 : 0)}
            </span>
          </div>
          <div className="bg-slate-50 p-1 rounded">
            <span className="block text-[10px] text-slate-500 font-medium">Máximo</span>
            <span className="text-xs font-bold text-orange-700 tabular-nums">
              {stats.max.toFixed(vitalDef.id === 'temp' ? 1 : 0)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
