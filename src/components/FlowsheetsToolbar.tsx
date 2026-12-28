import React from 'react';
import {
  Plus,
  Sliders,
  Search,
  Clock,
  Cpu,
  UserCheck,
  PanelRightOpen,
  PanelRightClose,
} from 'lucide-react';

interface FlowsheetsToolbarProps {
  onAddColumn: () => void;
  onOpenSensorConfig: () => void;
  onOpenProfilesModal: () => void;
  onSimulateTelemetry: () => void;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedSubtab: string;
  onSelectSubtab: (subtab: string) => void;
  activeProfileName?: string;
  isVitalDetailsCollapsed?: boolean;
  onToggleVitalDetails?: () => void;
}

export const FlowsheetsToolbar: React.FC<FlowsheetsToolbarProps> = ({
  onAddColumn,
  onOpenSensorConfig,
  onOpenProfilesModal,
  onSimulateTelemetry,
  searchTerm,
  onSearchChange,
  selectedSubtab,
  onSelectSubtab,
  activeProfileName,
  isVitalDetailsCollapsed = true,
  onToggleVitalDetails,
}) => {
  const subtabs = [
    { id: 'vitals', label: 'Signos Vitales' },
    { id: 'graficos', label: 'Gráficos' },
    { id: 'basic', label: 'Balance' },
    { id: 'io', label: 'Escalas' },
    { id: 'cuidado', label: 'Ejecución' },
  ];

  return (
    <div className="bg-[#f0f4f9] border-b border-slate-300 px-3 py-1.5 text-xs">
      {/* Subtabs row */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center space-x-1 overflow-x-auto scrollbar-none">
          {subtabs.map((tab) => {
            const isActive = selectedSubtab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectSubtab(tab.id)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-t border-t border-x transition-colors cursor-pointer whitespace-nowrap nav-item-Monitor ${
                  isActive
                    ? 'bg-white text-austral-secondary border-slate-300 border-b-white -mb-px z-10 shadow-2xs nav-item-Monitor_active'
                    : 'bg-slate-200/60 text-slate-600 border-transparent hover:bg-slate-200 hover:text-slate-800 nav-item-Monitor_standBy'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search bar inside flowsheet (only for vitals) */}
        {selectedSubtab === 'vitals' && (
          <div className="relative w-48 sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar signo vital (Alt+Comma)..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded pl-7 pr-2 py-1 text-xs focus:outline-none focus:border-austral-secondary focus:ring-1 focus:ring-austral-secondary/20"
            />
          </div>
        )}
      </div>

      {/* Action buttons toolbar row (for vitals) */}
      {selectedSubtab === 'vitals' && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={onAddColumn}
              className="btn btn-primary btn-sm"
              title="Añadir nueva columna horaria de medición"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo registro</span>
            </button>

            <button
              type="button"
              onClick={onOpenProfilesModal}
              className="btn btn-outline-secondary btn-sm"
              title="Configurar perfiles profesionales y parámetros visibles de signos vitales"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Perfiles</span>
              {activeProfileName && (
                <span className="bg-blue-50 text-austral-secondary text-[10px] font-bold px-1.5 py-0.2 rounded border border-blue-200">
                  {activeProfileName}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSensorConfig}
              className="btn btn-outline-secondary btn-sm"
              title="Personalizar fuentes y tipos de sensores (Temp Source, HR Source...)"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Configurar Sensores</span>
            </button>

            <button
              type="button"
              onClick={onSimulateTelemetry}
              className="btn btn-outline-primary btn-sm"
              title="Simular adquisición de datos desde el monitor multiparamétrico de cama"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Adquirir desde Monitor</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-slate-500 text-[11px] flex-wrap">
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Intervalo: <strong>2h</strong></span>
            </div>
            <span className="text-slate-300">|</span>
            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-medium">
              ● Telemetría en línea
            </span>
            {onToggleVitalDetails && (
              <button
                type="button"
                onClick={onToggleVitalDetails}
                className={`btn btn-sm ${
                  isVitalDetailsCollapsed ? 'btn-outline-primary' : 'btn-outline-secondary'
                }`}
                title={
                  isVitalDetailsCollapsed
                    ? 'Mostrar panel de detalle de signos vitales'
                    : 'Colapsar panel de detalle de signos vitales'
                }
              >
                {isVitalDetailsCollapsed ? (
                  <>
                    <PanelRightOpen className="w-3.5 h-3.5" />
                    <span>Mostrar panel</span>
                  </>
                ) : (
                  <>
                    <PanelRightClose className="w-3.5 h-3.5" />
                    <span>Ocultar panel</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
