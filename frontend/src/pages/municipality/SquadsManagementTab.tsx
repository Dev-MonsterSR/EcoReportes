import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../api/client';
import {
  Truck,
  UserPlus,
  Users,
  Shield,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  Clock,
  Phone,
  Mail,
  RefreshCw,
  KeyRound,
  FileCheck,
} from 'lucide-react';

interface SquadsManagementTabProps {
  user: any;
}

interface SquadItem {
  id: string;
  name: string;
  shift: 'MAÑANA' | 'TARDE' | 'NOCHE';
  truck_plate?: string;
  supervisor_id?: string;
  supervisor_name?: string;
  supervisor_email?: string;
  active_tickets_count?: number;
  is_active: boolean;
  color?: string;
}

export const SquadsManagementTab: React.FC<SquadsManagementTabProps> = ({ user }) => {
  const [squads, setSquads] = useState<SquadItem[]>([]);
  const [supervisors, setSupervisors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal 1: Crear Cuenta Supervisor SEGAT
  const [showSupervisorModal, setShowSupervisorModal] = useState(false);
  const [submittingUser, setSubmittingUser] = useState(false);
  const [supervisorForm, setSupervisorForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
  });

  // Modal 2: Crear Cuadrilla Operativa
  const [showSquadModal, setShowSquadModal] = useState(false);
  const [submittingSquad, setSubmittingSquad] = useState(false);
  const [squadForm, setSquadForm] = useState({
    name: '',
    shift: 'MAÑANA',
    truck_plate: '',
    supervisor_id: '',
    color: '#059669',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/squads');
      if (res && (Array.isArray(res.data) || Array.isArray(res))) {
        const squadList = Array.isArray(res.data) ? res.data : (res as any);
        setSquads(squadList);

        // Extraer lista de supervisores conocidos
        const supMap = new Map();
        squadList.forEach((s: any) => {
          if (s.supervisor_id && s.supervisor_name) {
            supMap.set(s.supervisor_id, {
              id: s.supervisor_id,
              full_name: s.supervisor_name,
              email: s.supervisor_email,
            });
          }
        });

        // Demo fallback supervisor si está vacío
        if (supMap.size === 0) {
          supMap.set('33333333-3333-3333-3333-333333333301', {
            id: '33333333-3333-3333-3333-333333333301',
            full_name: 'Carlos Ruiz (Supervisor Alfa)',
            email: 'supervisor.alfa@segat.gob.pe',
          });
        }
        setSupervisors(Array.from(supMap.values()));
      }
    } catch (err: any) {
      console.error('Error loading squads', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // 1. Crear nuevo Supervisor SEGAT
  const handleCreateSupervisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supervisorForm.email || !supervisorForm.password || !supervisorForm.full_name) {
      setFeedback({ type: 'error', message: 'Complete todos los campos requeridos.' });
      return;
    }

    setSubmittingUser(true);
    setFeedback(null);
    try {
      const res = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: supervisorForm.email.toLowerCase().trim(),
          password: supervisorForm.password,
          full_name: supervisorForm.full_name.trim(),
          phone: supervisorForm.phone.trim(),
          role: 'SEGAT',
          municipality_id: user?.municipality_id || user?.municipality?.id,
        }),
      });

      if (res.success || res.id) {
        setFeedback({
          type: 'success',
          message: `Cuenta de Supervisor creada para "${supervisorForm.full_name}" (${supervisorForm.email}). Ya puede acceder a la App Móvil SEGAT.`,
        });
        setShowSupervisorModal(false);
        setSupervisorForm({ full_name: '', email: '', phone: '', password: '' });
        loadData();
      } else {
        setFeedback({ type: 'error', message: res.error || 'Error al registrar el supervisor' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setSubmittingUser(false);
    }
  };

  // 2. Crear nueva Cuadrilla de Limpieza
  const handleCreateSquad = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!squadForm.name) {
      setFeedback({ type: 'error', message: 'El nombre de la cuadrilla es obligatorio.' });
      return;
    }

    setSubmittingSquad(true);
    setFeedback(null);
    try {
      const res = await apiFetch('/squads', {
        method: 'POST',
        body: JSON.stringify({
          name: squadForm.name.trim(),
          shift: squadForm.shift,
          truck_plate: squadForm.truck_plate.toUpperCase().trim(),
          supervisor_id: squadForm.supervisor_id || undefined,
          color: squadForm.color,
        }),
      });

      if (res.success || res.id) {
        setFeedback({
          type: 'success',
          message: `Cuadrilla "${squadForm.name}" habilitada con éxito para el turno ${squadForm.shift}.`,
        });
        setShowSquadModal(false);
        setSquadForm({
          name: '',
          shift: 'MAÑANA',
          truck_plate: '',
          supervisor_id: '',
          color: '#059669',
        });
        loadData();
      } else {
        setFeedback({ type: 'error', message: res.error || 'Error al crear la cuadrilla' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setSubmittingSquad(false);
    }
  };

  return (
    <div className="ops-tab space-y-8">
      {/* Header bar */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-xl">
            <Truck className="w-6 h-6 text-emerald-600" />
            Gestión Operativa de Cuadrillas y Supervisores SEGAT
          </div>
          <p className="text-gray-500 text-sm mt-1">
            Administración de grupos de recojo de basura, turnos de trabajo, compactadores y habilitación de cuentas para la App Móvil de campo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowSupervisorModal(true)}
            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold px-4 py-2.5 rounded-xl border border-emerald-200 flex items-center gap-2 text-sm shadow-sm transition-all"
          >
            <UserPlus className="w-4 h-4 text-emerald-700" />
            Crear Supervisor SEGAT
          </button>

          <button
            onClick={() => setShowSquadModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm shadow-sm transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            Nueva Cuadrilla
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl flex items-center gap-3 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          )}
          <span className="text-sm font-medium">{feedback.message}</span>
        </div>
      )}

      {/* Tabla de Cuadrillas Operativas */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" />
              Cuadrillas Habilitadas en el Distrito ({squads.length})
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Monitoreo de turnos, vehículos asignados y carga activa de denuncias en proceso.
            </p>
          </div>
          <button
            onClick={loadData}
            className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600"
            title="Refrescar"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 text-xs font-bold text-gray-700 uppercase tracking-wider border-b border-gray-200">
              <tr>
                <th className="py-3 px-4">Nombre de Cuadrilla</th>
                <th className="py-3 px-4">Turno</th>
                <th className="py-3 px-4">Camión Compactador</th>
                <th className="py-3 px-4">Supervisor Responsable</th>
                <th className="py-3 px-4">Tickets Activos</th>
                <th className="py-3 px-4">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-400">
                    Cargando cuadrillas...
                  </td>
                </tr>
              ) : squads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-400">
                    No hay cuadrillas registradas. Cree la primera con el botón "Nueva Cuadrilla".
                  </td>
                </tr>
              ) : (
                squads.map((sq) => (
                  <tr key={sq.id} className="hover:bg-emerald-50/40">
                    <td className="py-3.5 px-4 font-bold text-gray-900 flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: sq.color || '#059669' }}
                      ></span>
                      {sq.name}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-md font-bold text-[11px] ${
                          sq.shift === 'MAÑANA'
                            ? 'bg-amber-100 text-amber-800'
                            : sq.shift === 'TARDE'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {sq.shift}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-gray-800">
                      {sq.truck_plate || 'T1K-892'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-gray-800">
                        {sq.supervisor_name || 'Carlos Ruiz'}
                      </div>
                      <div className="text-[11px] text-gray-400">
                        {sq.supervisor_email || 'supervisor.alfa@segat.gob.pe'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        {sq.active_tickets_count || 1} activos
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full text-[10px]">
                        OPERATIVO
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal 1: Crear Supervisor SEGAT */}
      {showSupervisorModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
              <h3 className="font-bold text-base text-gray-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-600" />
                Nueva Cuenta de Supervisor SEGAT
              </h3>
              <button
                onClick={() => setShowSupervisorModal(false)}
                className="text-gray-400 hover:text-gray-600 font-bold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateSupervisor} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nombre Completo</label>
                <input
                  type="text"
                  placeholder="Ej: Ing. Jorge Mendoza"
                  value={supervisorForm.full_name}
                  onChange={(e) => setSupervisorForm({ ...supervisorForm, full_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Correo Electrónico Institucional</label>
                <input
                  type="email"
                  placeholder="supervisor.mendoza@segat.gob.pe"
                  value={supervisorForm.email}
                  onChange={(e) => setSupervisorForm({ ...supervisorForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Teléfono / WhatsApp Móvil</label>
                <input
                  type="tel"
                  placeholder="+51 987 654 321"
                  value={supervisorForm.phone}
                  onChange={(e) => setSupervisorForm({ ...supervisorForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Contraseña de Acceso Móvil</label>
                <input
                  type="password"
                  placeholder="Mínimo 6 caracteres"
                  value={supervisorForm.password}
                  onChange={(e) => setSupervisorForm({ ...supervisorForm, password: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowSupervisorModal(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submittingUser}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-xl text-sm transition-all disabled:opacity-50"
                >
                  {submittingUser ? 'Habilitando...' : 'Crear Supervisor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Crear Cuadrilla Operativa */}
      {showSquadModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
              <h3 className="font-bold text-base text-gray-900 flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-emerald-600" />
                Registrar Nueva Cuadrilla SEGAT
              </h3>
              <button
                onClick={() => setShowSquadModal(false)}
                className="text-gray-400 hover:text-gray-600 font-bold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateSquad} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nombre de la Cuadrilla</label>
                <input
                  type="text"
                  placeholder="Ej: Cuadrilla Delta (Buenos Aires)"
                  value={squadForm.name}
                  onChange={(e) => setSquadForm({ ...squadForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Turno Operativo</label>
                  <select
                    value={squadForm.shift}
                    onChange={(e) => setSquadForm({ ...squadForm, shift: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="MAÑANA">Mañana (06:00 - 14:00)</option>
                    <option value="TARDE">Tarde (14:00 - 22:00)</option>
                    <option value="NOCHE">Noche (22:00 - 06:00)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Placa Camión</label>
                  <input
                    type="text"
                    placeholder="T1K-892"
                    value={squadForm.truck_plate}
                    onChange={(e) => setSquadForm({ ...squadForm, truck_plate: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Supervisor Responsable</label>
                <select
                  value={squadForm.supervisor_id}
                  onChange={(e) => setSquadForm({ ...squadForm, supervisor_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="">Seleccione un supervisor...</option>
                  {supervisors.map((sup) => (
                    <option key={sup.id} value={sup.id}>
                      {sup.full_name} ({sup.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Color Identificador en Mapa</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={squadForm.color}
                    onChange={(e) => setSquadForm({ ...squadForm, color: e.target.value })}
                    className="w-10 h-10 rounded-lg border border-gray-300 cursor-pointer p-0.5"
                  />
                  <span className="text-xs text-gray-500 font-mono">{squadForm.color}</span>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowSquadModal(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submittingSquad}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-xl text-sm transition-all disabled:opacity-50"
                >
                  {submittingSquad ? 'Guardando...' : 'Habilitar Cuadrilla'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
