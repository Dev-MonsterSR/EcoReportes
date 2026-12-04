import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  CheckCircle,
  XCircle,
  AlertTriangle,
  UserPlus,
  RefreshCw,
  Building,
  MapPin,
  FileCheck2,
} from 'lucide-react';
import { apiFetch } from '../../api/client';

export const PeruDirectoryTab: React.FC = () => {
  const [municipalities, setMunicipalities] = useState<any[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>({ total: 0, totalPages: 1 });

  // Modal Crear Administrador
  const [selectedMuniForAdmin, setSelectedMuniForAdmin] = useState<any | null>(null);
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('EcoReportes2026!');
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminSuccessMsg, setAdminSuccessMsg] = useState<string | null>(null);

  const loadDirectory = async () => {
    setLoading(true);
    const query = new URLSearchParams({
      page: page.toString(),
      limit: '15',
      search: search.trim(),
      department: selectedDept,
      status: selectedStatus,
    });

    const res = await apiFetch(`/municipalities/directory?${query.toString()}`);
    setLoading(false);

    if (res.success && res.data) {
      setMunicipalities(res.data);
      setDepartments(res.departments || []);
      setStats(res.stats || null);
      setMeta(res.meta || { total: 0, totalPages: 1 });
    }
  };

  useEffect(() => {
    loadDirectory();
  }, [page, selectedDept, selectedStatus]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadDirectory();
  };

  const handleToggleStatus = async (muni: any, newStatus: string) => {
    const res = await apiFetch(`/municipalities/${muni.id}/subscription`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus }),
    });

    if (res.success) {
      loadDirectory();
    } else {
      alert(`Error al actualizar estado: ${res.error}`);
    }
  };

  const handlePlanChange = async (muni: any, plan: string) => {
    const res = await apiFetch(`/municipalities/${muni.id}/subscription`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: muni.status,
        subscription_plan: plan,
      }),
    });

    if (res.success) {
      loadDirectory();
    }
  };

  const handleCreateAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMuniForAdmin) return;
    setAdminLoading(true);
    setAdminSuccessMsg(null);

    const res = await apiFetch(`/municipalities/${selectedMuniForAdmin.id}/create-admin`, {
      method: 'POST',
      body: JSON.stringify({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
      }),
    });

    setAdminLoading(false);
    if (res.success) {
      setAdminSuccessMsg(`¡Usuario ${adminEmail} creado exitosamente!`);
      setTimeout(() => {
        setSelectedMuniForAdmin(null);
        setAdminSuccessMsg(null);
        setAdminName('');
        setAdminEmail('');
      }, 2000);
    } else {
      alert(`Error: ${res.error}`);
    }
  };

  return (
    <div className="ops-tab space-y-6">
      {/* Resumen Superior de Métricas Nacionales */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Total en Directorio
          </div>
          <div className="text-2xl font-black text-slate-800 mt-1">
            {stats?.total_national || meta.total || 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Municipalidades Precargadas</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-eco-200 shadow-sm bg-eco-50/30">
          <div className="text-xs font-bold text-eco-700 uppercase tracking-wider">
            Suscripciones Activas
          </div>
          <div className="text-2xl font-black text-eco-700 mt-1">
            {stats?.total_active || 0}
          </div>
          <div className="text-[11px] text-eco-600 mt-0.5">Enrutando con PostGIS</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-amber-200 shadow-sm bg-amber-50/30">
          <div className="text-xs font-bold text-amber-700 uppercase tracking-wider">
            Suspendidas
          </div>
          <div className="text-2xl font-black text-amber-700 mt-1">
            {stats?.total_suspended || 0}
          </div>
          <div className="text-[11px] text-amber-600 mt-0.5">Mora o Mantenimiento</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Por Habilitar
          </div>
          <div className="text-2xl font-black text-slate-600 mt-1">
            {stats?.total_inactive || 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Catálogo Listo para 1 Clic</div>
        </div>
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
        <form onSubmit={handleSearchSubmit} className="w-full md:w-96 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por Nombre, Distrito o UBIGEO..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-eco-500 focus:bg-white transition"
          />
        </form>

        <div className="flex flex-wrap gap-2.5 w-full md:w-auto items-center">
          {/* Filtro Departamento */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedDept}
              onChange={(e) => {
                setSelectedDept(e.target.value);
                setPage(1);
              }}
              className="bg-transparent focus:outline-none text-slate-700 font-medium cursor-pointer"
            >
              <option value="ALL">Todos los Departamentos (24)</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro Estado */}
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setPage(1);
            }}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none cursor-pointer"
          >
            <option value="ALL">Todos los Estados</option>
            <option value="ACTIVE">🟢 Activas</option>
            <option value="SUSPENDED">🟡 Suspendidas</option>
            <option value="INACTIVE">⚪ Inactivas</option>
          </select>

          <button
            onClick={() => loadDirectory()}
            className="p-2 text-slate-600 hover:text-eco-700 hover:bg-eco-50 rounded-lg border border-slate-200 transition"
            title="Recargar Directorio"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabla Interactiva de Municipalidades */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">UBIGEO / Entidad</th>
                <th className="py-3 px-4">Ubicación Territorial</th>
                <th className="py-3 px-4">Plan SaaS</th>
                <th className="py-3 px-4">Estado Suscripción</th>
                <th className="py-3 px-4">Actividad GIS</th>
                <th className="py-3 px-4 text-right">Acciones Rápidas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Cargando directorio nacional de municipalidades...
                  </td>
                </tr>
              ) : municipalities.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No se encontraron municipalidades con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                municipalities.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-eco-100 text-eco-800 flex items-center justify-center font-bold text-xs shrink-0">
                          🏛️
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{m.name}</div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500">
                            <span className="font-mono bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">
                              UBIGEO {m.ubigeo || 'N/A'}
                            </span>
                            <span>• {m.code}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">
                        {m.department}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Prov. {m.province} | {m.district || m.municipality_type}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <select
                        value={m.subscription_plan}
                        onChange={(e) => handlePlanChange(m, e.target.value)}
                        className="bg-white border border-slate-200 rounded px-2 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-1 focus:ring-eco-500"
                      >
                        <option value="PILOT_FREE">Piloto Gratuito</option>
                        <option value="ANNUAL_B2G">Suscripción Anual B2G</option>
                        <option value="ENTERPRISE">Enterprise Full GIS</option>
                      </select>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          m.status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : m.status === 'SUSPENDED'
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-slate-100 text-slate-600 border border-slate-300'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            m.status === 'ACTIVE'
                              ? 'bg-emerald-600 animate-pulse'
                              : m.status === 'SUSPENDED'
                              ? 'bg-amber-600'
                              : 'bg-slate-400'
                          }`}
                        />
                        {m.status}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="text-[11px]">
                        <span className="font-semibold text-slate-800">{m.total_tickets_count}</span> tickets •{' '}
                        <span className="font-semibold text-eco-700">{m.active_squads_count}</span> cuadrillas
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Geocerca: PostGIS 4326 ✓
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Botón Toggle Estado */}
                        {m.status === 'ACTIVE' ? (
                          <button
                            onClick={() => handleToggleStatus(m, 'SUSPENDED')}
                            className="px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-50 rounded border border-amber-200 transition"
                            title="Suspender cuenta"
                          >
                            Suspender
                          </button>
                        ) : (
                          <button
                            onClick={() => handleToggleStatus(m, 'ACTIVE')}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-eco-600 hover:bg-eco-700 rounded shadow-sm transition"
                            title="Habilitar suscripción"
                          >
                            Habilitar
                          </button>
                        )}

                        {/* Botón Crear Admin */}
                        <button
                          onClick={() => {
                            setSelectedMuniForAdmin(m);
                            setAdminEmail(`admin@${m.code.toLowerCase().replace(/_/g, '')}.gob.pe`);
                            setAdminName(`Gerencia Ambiental - ${m.name}`);
                          }}
                          className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded border border-slate-200 transition"
                          title="Crear Usuario Administrador"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <div>
            Mostrando página <span className="font-bold">{meta.page}</span> de{' '}
            <span className="font-bold">{meta.totalPages}</span> ({meta.total} municipalidades)
          </div>
          <div className="flex gap-1.5">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-40 font-semibold cursor-pointer"
            >
              Anterior
            </button>
            <button
              disabled={page >= meta.totalPages}
              onClick={() => setPage(page + 1)}
              className="px-3 py-1 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-40 font-semibold cursor-pointer"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>

      {/* Modal Crear Administrador */}
      {selectedMuniForAdmin && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative">
            <h3 className="text-lg font-black text-slate-800 flex items-center gap-2 mb-1">
              <UserPlus className="w-5 h-5 text-indigo-600" />
              Crear Administrador Municipal
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Para: <span className="font-bold text-slate-700">{selectedMuniForAdmin.name}</span>
            </p>

            {adminSuccessMsg && (
              <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                {adminSuccessMsg}
              </div>
            )}

            <form onSubmit={handleCreateAdminSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre Completo / Cargo
                </label>
                <input
                  type="text"
                  required
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Correo Institucional (Login)
                </label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Contraseña Inicial
                </label>
                <input
                  type="text"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>

              <div className="pt-3 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedMuniForAdmin(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={adminLoading}
                  className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition disabled:opacity-50"
                >
                  {adminLoading ? 'Creando...' : 'Crear Cuenta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
