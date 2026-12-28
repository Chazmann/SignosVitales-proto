import React, { useState } from 'react';
import {
  Info,
  Users,
  Bell,
  Bed,
  FileText,
  Calendar,
  X,
  AlertCircle,
  Activity,
  CheckCircle,
} from 'lucide-react';
import { PatientData } from '../types/clinical';

interface PatientHeaderProps {
  patient: PatientData;
  onCloseHC: () => void;
  onOpenPatientInfo?: () => void;
  dispCount?: number;
}

export const PatientHeader: React.FC<PatientHeaderProps> = ({
  patient,
  onCloseHC,
  onOpenPatientInfo,
  dispCount = 0,
}) => {
  const [showInfoModal, setShowInfoModal] = useState(false);

  return (
    <>
      <div className="bg-[#EAF1FB] border-b border-[#cbd9ee] px-3 py-2 text-xs select-none shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Patient Avatar & Demographic Details */}
          <div className="flex items-center gap-2.5">
            {/* Dark Avatar Circle */}
            <div className="w-10 h-10 rounded-full bg-[#1e2a5e] text-white flex items-center justify-center font-black text-sm tracking-wide shadow-xs shrink-0">
              {patient.initials || 'AR'}
            </div>

            <div>
              {/* Line 1: Patient Name, Actions, Status Dots & Alert Bell */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-slate-900 text-sm tracking-tight">
                  {patient.name}
                </span>

                {/* (i) Info icon button */}
                <button
                  type="button"
                  onClick={() => setShowInfoModal(true)}
                  className="btn btn-primary btn-sm rounded-circle p-0 w-5 h-5"
                  title="Ver Ficha y Alergias del Paciente"
                >
                  <Info className="w-3 h-3" />
                </button>

                {/* Users / Family Icon button */}
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm p-0 w-5 h-5"
                  title="Acompañantes / Contactos"
                >
                  <Users className="w-3 h-3" />
                </button>

                {/* 3 Status/Triage Dots (Red/Orange) */}
                <div className="flex items-center gap-1 ml-1">
                  <span
                    className="w-4 h-4 rounded-full bg-red-600 shadow-xs inline-block"
                    title="Alerta de Triage: Nivel 1"
                  ></span>
                  <span
                    className="w-4 h-4 rounded-full bg-red-500 shadow-xs inline-block"
                    title="Alerta de Triage: Nivel 2"
                  ></span>
                  <span
                    className="w-4 h-4 rounded-full bg-orange-500 shadow-xs inline-block"
                    title="Alerta de Triage: Nivel 3"
                  ></span>
                </div>

                {/* Bell Icon inside circle */}
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm rounded-circle p-0 w-6 h-6 ml-0.5"
                  title="Alertas Activas del Paciente"
                >
                  <Bell className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Line 2: Demographic string exactly formatted */}
              <div className="text-[11px] text-slate-700 font-medium mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span>DNI: <strong className="tabular-nums font-bold text-slate-900">{patient.dni}</strong></span>
                <span className="text-slate-400">·</span>
                <span>Edad : <strong className="tabular-nums text-slate-900">{patient.age} años</strong></span>
                <span className="text-slate-400">·</span>
                <span>HC <strong className="tabular-nums font-bold text-slate-900">{patient.hc}</strong></span>
                <span className="text-slate-400">·</span>
                <span>Sexo: <strong className="text-slate-900">{patient.sex} Biológico</strong></span>
              </div>
            </div>
          </div>

          {/* Middle & Right: Clinical Cards & "Cerrar HC" */}
          <div className="flex items-center gap-2 flex-wrap ml-auto">
            {/* EVAT Card (Escala de Valoración de Alerta Temprana) */}
            <div className="border-2 border-[#3b4b8a] rounded bg-white overflow-hidden text-center shadow-2xs min-w-[48px]">
              <div className="bg-[#3b4b8a] text-white text-[10px] font-black px-1.5 py-0.2">
                EVAT
              </div>
              <div className="text-xs font-bold text-slate-700 py-0.5">
                -
              </div>
            </div>

            {/* DISP Card (Dispositivos / Accesos) */}
            <div className="border-2 border-blue-700 rounded bg-white overflow-hidden text-center shadow-2xs min-w-[48px]">
              <div className="bg-blue-700 text-white text-[10px] font-black px-1.5 py-0.2">
                DISP
              </div>
              <div className="text-xs font-bold text-slate-900 py-0.5 tabular-nums">
                {dispCount}
              </div>
            </div>

            {/* Bed & Diagnosis Card (Yellow/Amber Border) */}
            <div className="hidden sm:flex items-center gap-3 bg-white border-2 border-amber-400/90 rounded px-3 py-1 shadow-2xs">
              {/* Bed Icon & Box */}
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 border-r border-slate-200 pr-3">
                <Bed className="w-3.5 h-3.5 text-slate-600" />
                <span>{patient.bed ? `CAMA ${patient.bed}` : 'BOX 6'}</span>
              </div>

              {/* Diagnosis Icon & Diagnosis Text */}
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800">
                <FileText className="w-3.5 h-3.5 text-slate-600" />
                <span className="uppercase tracking-tight">
                  {patient.diagnosis || 'SÍNDROME DE DOLOR ABDOMINAL FUNCIONAL'}
                </span>
              </div>
            </div>

            {/* "Dar Turnos" Button Card */}
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm flex-col gap-0.5 py-1"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Dar Turnos</span>
            </button>

            {/* "Cerrar HC" Button Card */}
            <button
              type="button"
              onClick={onCloseHC}
              className="btn btn-outline-primary btn-sm flex-col gap-0.5 py-1"
              title="Cerrar Historia Clínica del Paciente"
            >
              <X className="w-4 h-4" />
              <span>Cerrar HC</span>
            </button>
          </div>
        </div>
      </div>

      {/* Patient Info Modal when clicking (i) */}
      {showInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden border border-slate-300">
            <div className="bg-[#2a3792] text-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-orange-400" />
                <h5 className="text-sm font-bold m-0">Ficha del Paciente: {patient.name}</h5>
              </div>
              <button
                type="button"
                onClick={() => setShowInfoModal(false)}
                className="btn-close btn-close-white"
                aria-label="Cerrar"
              />
            </div>

            <div className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded border border-slate-200">
                <div>
                  <span className="text-slate-500 block text-[10px]">Historia Clínica:</span>
                  <span className="font-bold text-slate-800">{patient.hc}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">DNI:</span>
                  <span className="font-bold text-slate-800">{patient.dni}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Edad y Sexo:</span>
                  <span className="font-bold text-slate-800">{patient.age} años ({patient.sex})</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Ubicación:</span>
                  <span className="font-bold text-austral-secondary">BOX 6 / {patient.bed}</span>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-300 rounded p-2.5">
                <span className="font-bold text-amber-900 block mb-1">Alergias Registradas:</span>
                <div className="flex gap-1.5 flex-wrap">
                  {patient.allergies.map((allergy) => (
                    <span
                      key={allergy}
                      className="bg-amber-200 text-amber-900 font-bold px-2 py-0.5 rounded text-[11px]"
                    >
                      {allergy}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded p-2.5">
                <span className="font-bold text-blue-900 block mb-0.5">Diagnóstico Principal:</span>
                <span className="text-blue-800">{patient.diagnosis}</span>
              </div>

              <div className="text-[11px] text-slate-500">
                Médico a cargo: <strong>{patient.attendingPhysician}</strong>
              </div>
            </div>

            <div className="bg-slate-50 px-4 py-2 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowInfoModal(false)}
                className="btn btn-outline-secondary btn-sm"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
