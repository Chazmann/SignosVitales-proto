import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Activity,
  HeartPulse,
  Syringe,
  LogOut,
  Move,
  Scissors,
  FileSpreadsheet,
  History,
  Eye,
  FileCheck,
  ShieldAlert,
  FolderHeart,
  Pill,
  FileSearch,
  FlaskConical,
} from 'lucide-react';

interface SidebarNavProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  activeItem: string;
  onSelectItem: (item: string) => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  isCollapsed,
  onToggleCollapse,
  activeItem,
  onSelectItem,
}) => {
  const menuItems = [
    { id: 'anestesia', label: 'Anestesia', icon: Syringe },
    { id: 'egreso', label: 'Plan de Egreso', icon: LogOut },
    { id: 'movimientos', label: 'Movimientos', icon: Move },
    { id: 'cirugias', label: 'Cirugías', icon: Scissors },
    { id: 'resumen', label: 'Resumen HC', icon: FileSpreadsheet },
    { id: 'historial', label: 'Historial', icon: History },
    { id: 'visualizador', label: 'Visualizador HC', icon: Eye },
    { id: 'indicaciones', label: 'Indicaciones', icon: FileCheck },
    { id: 'cuidados', label: 'Plan de cuidados', icon: FolderHeart },
    { id: 'flowsheets', label: 'Monitoreo', icon: HeartPulse, isPrimary: true },
    { id: 'alertas', label: 'Alertas', icon: ShieldAlert },
    { id: 'antecedentes', label: 'Antecedentes', icon: Activity },
    { id: 'medicacion', label: 'Medicación Habitual', icon: Pill },
    { id: 'estudios', label: 'Estudios', icon: FileSearch },
    { id: 'laboratorio', label: 'Laboratorio', icon: FlaskConical },
  ];

  return (
    <aside
      className={`bg-white border-r border-slate-200 flex flex-col transition-all duration-200 select-none z-10 shrink-0 ${
        isCollapsed ? 'w-12' : 'w-44 xl:w-48'
      }`}
    >
      {/* Toggle button */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-austral-primary border-b border-slate-200 cursor-pointer transition-colors"
        title={isCollapsed ? 'Expandir Menú' : 'Contraer Menú'}
      >
        {isCollapsed ? (
          <ChevronRight className="w-4 h-4 mx-auto text-austral-secondary" />
        ) : (
          <>
            <ChevronLeft className="w-4 h-4 text-austral-secondary" />
            <span className="font-extrabold uppercase tracking-tight text-[11px]">Contraer</span>
          </>
        )}
      </button>

      {/* Nav List */}
      <nav className="flex-1 overflow-y-auto py-1 divide-y divide-slate-100 scrollbar-none">
        {menuItems.map((item) => {
          const isActive = activeItem === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectItem(item.id)}
              className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs font-medium cursor-pointer transition-all text-left ${
                isActive
                  ? 'bg-[#eaf1fb] text-[#2a3792] font-extrabold border-l-4 border-l-[#3a73cb]'
                  : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
              }`}
              title={item.label}
            >
              <Icon
                className={`w-3.5 h-3.5 shrink-0 ${
                  isActive ? 'text-[#3a73cb]' : 'text-slate-500'
                }`}
              />
              {!isCollapsed && (
                <span className="truncate leading-tight text-[11.5px]">{item.label}</span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
};
