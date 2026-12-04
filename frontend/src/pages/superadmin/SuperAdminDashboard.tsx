import React, { useState } from 'react';
import { useEntranceMotion } from '../../hooks/useEntranceMotion';
import { PeruDirectoryTab } from './PeruDirectoryTab';
import { NationalGisMapTab } from './NationalGisMapTab';
import { CategoriesTab } from './CategoriesTab';
import { SystemHealthTab } from './SystemHealthTab';
import { Activity, Building2, MapPin, Shield, Tag } from 'lucide-react';

interface SuperAdminDashboardProps {
  user: any;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'directory' | 'gis' | 'categories' | 'health'>('directory');
  const scope = useEntranceMotion<HTMLDivElement>('[data-ui-reveal]');
  const tabs = [
    { id: 'directory', label: 'Directorio nacional', helper: 'UBIGEO, planes y administradores', icon: Building2 },
    { id: 'gis', label: 'Cobertura territorial', helper: 'Geocercas y suscripciones', icon: MapPin },
    { id: 'categories', label: 'Catálogo ciudadano', helper: 'Categorías, SLA y guías', icon: Tag },
    { id: 'health', label: 'Estado de plataforma', helper: 'Salud y auditoría', icon: Activity },
  ] as const;

  return (
    <div ref={scope} className="w-full space-y-6">
      <section data-ui-reveal className="overflow-hidden rounded-[1.75rem] bg-[#111b2a] text-white shadow-[0_28px_70px_-38px_rgba(15,23,42,.75)]">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-end lg:p-10">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-emerald-300"><Shield className="h-3.5 w-3.5" /> Consola central · Perú</div>
            <h1 className="mt-3 font-[Manrope] text-3xl font-extrabold tracking-[-0.05em] sm:text-4xl">Control nacional de EcoReportes</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">Administra la presencia territorial, catálogo y operación de la plataforma B2G desde una única consola.</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[.06] p-4 text-sm"><span className="block text-xs text-slate-400">Sesión de control</span><strong className="mt-1 block max-w-64 truncate text-emerald-100">{user?.name || user?.full_name || 'Super Administrador'}</strong><span className="mt-1 block truncate text-xs text-slate-400">{user?.email}</span></div>
        </div>
      </section>

      <div data-ui-reveal className="grid gap-6 lg:grid-cols-[15.5rem_minmax(0,1fr)]">
        <nav role="tablist" aria-label="Módulos de administración nacional" className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_20px_50px_-42px_rgba(15,23,42,.45)] lg:flex-col lg:overflow-visible">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button key={tab.id} role="tab" aria-selected={isActive} onClick={() => setActiveTab(tab.id)} className={`min-w-[13.75rem] rounded-xl p-3 text-left transition lg:min-w-0 ${isActive ? 'bg-[#111b2a] text-white shadow-lg shadow-slate-900/15' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
                <span className="flex items-center gap-3"><span className={`grid h-9 w-9 place-items-center rounded-lg ${isActive ? 'bg-white/10 text-emerald-200' : 'bg-slate-100 text-slate-700'}`}><Icon className="h-4 w-4" /></span><span><span className="block text-sm font-extrabold">{tab.label}</span><span className={`mt-0.5 block text-[11px] ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>{tab.helper}</span></span></span>
              </button>
            );
          })}
        </nav>
        <div data-ui-reveal className="dashboard-panel min-w-0">
          {activeTab === 'directory' && <PeruDirectoryTab />}
          {activeTab === 'gis' && <NationalGisMapTab />}
          {activeTab === 'categories' && <CategoriesTab />}
          {activeTab === 'health' && <SystemHealthTab />}
        </div>
      </div>
    </div>
  );
};
