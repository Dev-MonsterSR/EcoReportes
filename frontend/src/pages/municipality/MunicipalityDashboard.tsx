import React, { useState } from 'react';
import { useEntranceMotion } from '../../hooks/useEntranceMotion';
import { KpiReportsTab } from './KpiReportsTab';
import { HeatmapGisTab } from './HeatmapGisTab';
import { KanbanTab } from './KanbanTab';
import { SquadsManagementTab } from './SquadsManagementTab';
import { BarChart3, Building2, CheckCircle2, Kanban, MapPin, Truck } from 'lucide-react';

interface MunicipalityDashboardProps {
  user: any;
}

export const MunicipalityDashboard: React.FC<MunicipalityDashboardProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'kpis' | 'gis' | 'kanban' | 'squads'>('kpis');
  const municipalityName = user?.municipality?.name || 'Municipalidad Distrital de Víctor Larco Herrera';
  const department = user?.municipality?.department || 'La Libertad';
  const province = user?.municipality?.province || 'Trujillo';
  const scope = useEntranceMotion<HTMLDivElement>('[data-ui-reveal]');

  const tabs = [
    { id: 'kpis', label: 'Resumen operativo', helper: 'KPIs y reportes oficiales', icon: BarChart3 },
    { id: 'gis', label: 'Territorio', helper: 'Mapa GIS y evidencia', icon: MapPin },
    { id: 'kanban', label: 'Despacho', helper: 'Flujo de cuadrillas', icon: Kanban },
    { id: 'squads', label: 'Equipo de campo', helper: 'Cuadrillas y supervisores', icon: Truck },
  ] as const;

  return (
    <div ref={scope} className="w-full space-y-6">
      <section data-ui-reveal className="overflow-hidden rounded-[1.75rem] bg-[#0a2e25] text-white shadow-[0_28px_70px_-38px_rgba(6,78,59,.7)]">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-end lg:p-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-200"><Building2 className="h-3.5 w-3.5" /> Operación municipal · {province}, {department}</div>
            <h1 className="mt-3 max-w-3xl font-[Manrope] text-3xl font-extrabold tracking-[-0.05em] sm:text-4xl">{municipalityName}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-emerald-50/70">Centro de control territorial para reportes ciudadanos, cuadrillas SEGAT y evidencia de cierre.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3"><span className="block text-emerald-100/60">Plan</span><strong className="mt-1 block text-emerald-100">{user?.municipality?.subscription_plan || 'ANNUAL_B2G'}</strong></div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3"><span className="block text-emerald-100/60">Control</span><strong className="mt-1 block text-emerald-100">Antifraude &lt;50m</strong></div>
            <div className="col-span-2 rounded-xl border border-emerald-200/15 bg-emerald-300/10 p-3 sm:col-span-1"><span className="block text-emerald-100/60">Sesión</span><strong className="mt-1 block truncate text-emerald-100">{user?.name || user?.full_name || 'Gestor Ambiental'}</strong></div>
          </div>
        </div>
      </section>

      <div data-ui-reveal className="grid gap-6 lg:grid-cols-[15.5rem_minmax(0,1fr)]">
        <nav role="tablist" aria-label="Módulos municipales" className="flex gap-2 overflow-x-auto rounded-2xl border border-emerald-950/10 bg-white p-2 shadow-[0_20px_50px_-42px_rgba(6,78,59,.5)] lg:flex-col lg:overflow-visible">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button key={tab.id} role="tab" aria-selected={isActive} onClick={() => setActiveTab(tab.id)} className={`min-w-[13.75rem] rounded-xl p-3 text-left transition lg:min-w-0 ${isActive ? 'bg-[#0c5c49] text-white shadow-lg shadow-emerald-950/15' : 'text-slate-600 hover:bg-emerald-50 hover:text-[#073d32]'}`}>
                <span className="flex items-center gap-3"><span className={`grid h-9 w-9 place-items-center rounded-lg ${isActive ? 'bg-white/10 text-emerald-100' : 'bg-emerald-100 text-emerald-800'}`}><Icon className="h-4 w-4" /></span><span><span className="block text-sm font-extrabold">{tab.label}</span><span className={`mt-0.5 block text-[11px] ${isActive ? 'text-emerald-100/75' : 'text-slate-500'}`}>{tab.helper}</span></span></span>
              </button>
            );
          })}
          <div className="hidden rounded-xl border border-emerald-950/10 bg-[#f5f8f6] p-3 text-[11px] leading-5 text-slate-600 lg:block"><CheckCircle2 className="mb-2 h-4 w-4 text-emerald-700" />La información operativa se actualiza desde los módulos correspondientes.</div>
        </nav>
        <div data-ui-reveal className="dashboard-panel min-w-0">
          {activeTab === 'kpis' && <KpiReportsTab user={user} />}
          {activeTab === 'gis' && <HeatmapGisTab user={user} />}
          {activeTab === 'kanban' && <KanbanTab user={user} />}
          {activeTab === 'squads' && <SquadsManagementTab user={user} />}
        </div>
      </div>
    </div>
  );
};
