import React, { useState } from 'react';
import {
  Home,
  ChevronRight,
  Printer,
  Plus,
  Stethoscope,
  Edit3,
  Bell,
  Star,
  Settings,
  User,
  LogOut,
  ChevronDown,
} from 'lucide-react';

interface HeaderNavProps {
  onOpenSensorConfig?: () => void;
  onPrint?: () => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({ onOpenSensorConfig, onPrint }) => {
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  return (
    <header className="relative bg-[#2a3792] text-white shadow-md border-b border-[#1b2566] select-none z-30">
      {/* 1. Diagonal "VERSIÓN DE PRUEBA" Ribbon (Top Left) */}
      <div className="ribbon-test-wrapper">
        <div className="ribbon-test">VERSIÓN DE PRUEBA</div>
      </div>

      {/* Row 1 Content */}
      <div className="flex items-center justify-between px-3 py-1.5 min-h-[44px] text-xs">
        {/* Left: Logo & Breadcrumbs */}
        <div className="flex items-center gap-3 pl-14 sm:pl-16">
          {/* Hospital Austral Logo */}
          <div className="flex items-center gap-1.5 cursor-pointer">
            <svg
              className="w-5 h-5 text-white shrink-0"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              {/* Austral Tree/Star emblem */}
              <path d="M12 2L14.4 7.2L20 8L16 12L17 17.6L12 15L7 17.6L8 12L4 8L9.6 7.2L12 2Z" opacity="0.9" />
              <path d="M12 15V22M8 19H16" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <div className="leading-tight">
              <span className="font-extrabold tracking-wide text-white text-[11px] block">
                HOSPITAL UNIVERSITARIO
              </span>
              <span className="font-bold tracking-widest text-blue-200 text-[10px] block -mt-0.5">
                AUSTRAL
              </span>
            </div>
          </div>

          <span className="text-blue-300/40 text-sm hidden sm:inline">|</span>

          {/* Breadcrumb Navigation */}
          <nav className="flex items-center gap-1.5 text-xs text-blue-100 font-medium overflow-hidden">
            <button
              type="button"
              className="btn btn-outline-light btn-sm border-0 p-1"
              title="Inicio"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
            <ChevronRight className="w-3 h-3 text-blue-300/70 shrink-0" />
            <span className="hover:text-white cursor-pointer transition-colors">
              HistoriaClinica
            </span>
            <ChevronRight className="w-3 h-3 text-blue-300/70 shrink-0" />
            <ChevronRight className="w-3 h-3 text-blue-300/70 shrink-0 -ml-1" />
            <span className="font-bold text-white tracking-wide bg-blue-900/40 px-2 py-0.5 rounded border border-blue-400/30">
              Flowsheets (Signos Vitales)
            </span>
          </nav>
        </div>

        {/* Right: Quick Action Icons & User Profile */}
        <div className="flex items-center gap-2 sm:gap-3 text-white">
          {/* Printer */}
          <button
            type="button"
            onClick={onPrint || (() => window.print())}
            className="btn btn-outline-light btn-sm border-0 p-1"
            title="Imprimir Flowsheet"
          >
            <Printer className="w-4 h-4" />
          </button>

          {/* Zoom / Plus dropdown */}
          <div className="flex items-center text-blue-100 hover:text-white p-1 rounded hover:bg-blue-800/60 transition-colors cursor-pointer">
            <Plus className="w-4 h-4" />
            <ChevronDown className="w-2.5 h-2.5 ml-0.5 opacity-80" />
          </div>

          {/* Stethoscope */}
          <button
            type="button"
            onClick={onOpenSensorConfig}
            className="btn btn-outline-light btn-sm border-0 p-1"
            title="Configurar Sensores Clínicos"
          >
            <Stethoscope className="w-4 h-4 text-orange-300" />
          </button>

          {/* Edit / Note */}
          <button
            type="button"
            className="btn btn-outline-light btn-sm border-0 p-1"
            title="Evolución Rápida"
          >
            <Edit3 className="w-4 h-4" />
          </button>

          {/* Notification Bell with '151' Badge */}
          <div className="relative cursor-pointer p-1">
            <Bell className="w-4 h-4 text-blue-100 hover:text-white" />
            <span className="absolute -top-1 -right-1 bg-red-600 text-white font-extrabold text-[9px] px-1 py-0.2 rounded-full shadow-xs">
              151
            </span>
          </div>

          {/* User Profile Pill */}
          <div
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2 bg-blue-900/40 hover:bg-blue-800/60 px-2 py-0.5 rounded cursor-pointer transition-colors border border-blue-400/20"
          >
            <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-800 flex items-center justify-center font-bold text-[10px] overflow-hidden border border-white shrink-0">
              <span className="text-austral-primary font-extrabold">VA</span>
            </div>
            <div className="text-left leading-tight hidden md:block">
              <div className="text-white font-bold text-[11px] tracking-tight">
                VILLAVICENCIO MARIA ANTONELA
              </div>
              <div className="text-blue-200 text-[10px] flex items-center gap-0.5">
                <span>ANATOMIA PATOLOGICA</span>
                <ChevronDown className="w-2.5 h-2.5" />
              </div>
            </div>
          </div>

          {/* Star Favorite */}
          <button
            type="button"
            className="btn btn-outline-light btn-sm border-0 p-1 hidden sm:inline-flex"
            title="Favoritos"
          >
            <Star className="w-4 h-4" />
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={onOpenSensorConfig}
            className="btn btn-outline-light btn-sm border-0 p-1 hidden sm:inline-flex"
            title="Ajustes de Sistema"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* User */}
          <button
            type="button"
            className="btn btn-outline-light btn-sm border-0 p-1 hidden sm:inline-flex"
            title="Mi Perfil"
          >
            <User className="w-4 h-4" />
          </button>

          {/* LogOut red square */}
          <button
            type="button"
            className="btn btn-danger btn-sm p-1.5"
            title="Cerrar Sesión"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
