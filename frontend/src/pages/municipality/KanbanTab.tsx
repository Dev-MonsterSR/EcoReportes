import React, { useState, useEffect } from 'react';
import { apiFetch, BACKEND_URL } from '../../api/client';
import {
  Kanban,
  Truck,
  Clock,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  UserCheck,
  MapPin,
  Calendar,
  Layers,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface KanbanTabProps {
  user: any;
}

interface TicketItem {
  id: string;
  ticket_number: string;
  status: 'RECEIVED' | 'IN_REVIEW' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED';
  priority?: string;
  category_name?: string;
  address_reference?: string;
  created_at: string;
  squad_id?: string;
  squad_name?: string;
  photo_before_url?: string;
}

interface SquadItem {
  id: string;
  name: string;
  shift: string;
  truck_plate?: string;
  supervisor_name?: string;
  active_tickets_count?: number;
}

export const KanbanTab: React.FC<KanbanTabProps> = ({ user }) => {
  const [columns, setColumns] = useState<{
    RECEIVED: TicketItem[];
    IN_REVIEW: TicketItem[];
    IN_PROGRESS: TicketItem[];
    RESOLVED: TicketItem[];
  }>({
    RECEIVED: [],
    IN_REVIEW: [],
    IN_PROGRESS: [],
    RESOLVED: [],
  });

  const [squads, setSquads] = useState<SquadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Reassignment Modal State
  const [selectedTicketForReassign, setSelectedTicketForReassign] = useState<TicketItem | null>(null);
  const [targetSquadId, setTargetSquadId] = useState<string>('');
  const [reassignReason, setReassignReason] = useState<string>('Optimización de ruta');
  const [savingReassign, setSavingReassign] = useState<boolean>(false);

  const fetchKanbanData = async () => {
    setLoading(true);
    try {
      const [kanbanRes, squadsRes] = await Promise.all([
        apiFetch('/tickets/kanban'),
        apiFetch<{ data: SquadItem[] }>('/squads'),
      ]);

      if (kanbanRes && kanbanRes.data) {
        setColumns({
          RECEIVED: kanbanRes.data.RECEIVED || [],
          IN_REVIEW: kanbanRes.data.IN_REVIEW || [],
          IN_PROGRESS: kanbanRes.data.IN_PROGRESS || [],
          RESOLVED: kanbanRes.data.RESOLVED || [],
        });
      } else if (kanbanRes && kanbanRes.RECEIVED) {
        setColumns({
          RECEIVED: kanbanRes.RECEIVED || [],
          IN_REVIEW: kanbanRes.IN_REVIEW || [],
          IN_PROGRESS: kanbanRes.IN_PROGRESS || [],
          RESOLVED: kanbanRes.RESOLVED || [],
        });
      }

      if (squadsRes && Array.isArray(squadsRes.data)) {
        setSquads(squadsRes.data);
      } else if (Array.isArray(squadsRes)) {
        setSquads(squadsRes as any);
      }
    } catch (err: any) {
      console.error('Error fetching Kanban data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKanbanData();
  }, []);

  // Cambiar estado directo (ej: de RECEIVED a IN_REVIEW o IN_PROGRESS)
  const handleMoveStatus = async (ticket: TicketItem, newStatus: string) => {
    try {
      const res = await apiFetch(`/tickets/${ticket.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: newStatus,
          notes: `Movido a ${newStatus} desde el Tablero Kanban`,
        }),
      });

      if (res.success || res.id) {
        setFeedback({
          type: 'success',
          message: `Ticket ${ticket.ticket_number} actualizado a estado ${newStatus}.`,
        });
        fetchKanbanData();
      } else {
        setFeedback({ type: 'error', message: res.error || 'Error al cambiar estado' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  // Reasignar cuadrilla
  const handleConfirmReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicketForReassign || !targetSquadId) return;

    setSavingReassign(true);
    try {
      const res = await apiFetch(`/tickets/${selectedTicketForReassign.id}/reassign`, {
        method: 'PATCH',
        body: JSON.stringify({
          squad_id: targetSquadId,
          reason: reassignReason,
        }),
      });

      if (res.success || res.id) {
        setFeedback({
          type: 'success',
          message: `Ticket ${selectedTicketForReassign.ticket_number} reasignado exitosamente a la cuadrilla seleccionada.`,
        });
        setSelectedTicketForReassign(null);
        fetchKanbanData();
      } else {
        setFeedback({ type: 'error', message: res.error || 'Error reasignando cuadrilla' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setSavingReassign(false);
    }
  };

  const columnConfig = [
    {
      key: 'RECEIVED' as const,
      title: '1. Recibida',
      color: 'border-purple-300 bg-purple-50/40 text-purple-900',
      badgeColor: 'bg-purple-100 text-purple-800',
      nextStatus: 'IN_REVIEW',
      nextLabel: 'Iniciar Revisión',
    },
    {
      key: 'IN_REVIEW' as const,
      title: '2. En Revisión',
      color: 'border-blue-300 bg-blue-50/40 text-blue-900',
      badgeColor: 'bg-blue-100 text-blue-800',
      nextStatus: 'IN_PROGRESS',
      nextLabel: 'Despachar Cuadrilla',
    },
    {
      key: 'IN_PROGRESS' as const,
      title: '3. En Atención',
      color: 'border-amber-300 bg-amber-50/40 text-amber-900',
      badgeColor: 'bg-amber-100 text-amber-800',
      nextStatus: 'RESOLVED',
      nextLabel: 'Cerrar con Criterio',
    },
    {
      key: 'RESOLVED' as const,
      title: '4. Resuelta',
      color: 'border-emerald-300 bg-emerald-50/40 text-emerald-900',
      badgeColor: 'bg-emerald-100 text-emerald-800',
      nextStatus: null,
      nextLabel: null,
    },
  ];

  return (
    <div className="ops-tab space-y-6">
      {/* Header bar */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-xl">
            <Kanban className="w-6 h-6 text-emerald-600" />
            Tablero Kanban de Despacho y Operaciones SEGAT
          </div>
          <p className="text-gray-500 text-sm mt-1">
            Gestión de flujo de trabajo en 4 columnas. Reasigna casos entre cuadrillas y supervisa la transición operativa en tiempo real.
          </p>
        </div>

        <button
          onClick={fetchKanbanData}
          className="p-2.5 rounded-xl border border-gray-200 hover:border-emerald-500 hover:bg-emerald-50 text-gray-700 transition-all flex items-center gap-2 text-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
          <span>Actualizar Tablero</span>
        </button>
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

      {/* 4 Columnas Kanban */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {columnConfig.map((col) => {
          const items = columns[col.key] || [];
          return (
            <div
              key={col.key}
              className={`rounded-2xl border-2 p-4 flex flex-col ${col.color} min-h-[500px]`}
            >
              {/* Header de Columna */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-gray-200/60">
                <span className="font-black text-sm">{col.title}</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${col.badgeColor}`}>
                  {items.length}
                </span>
              </div>

              {/* Lista de Tarjetas */}
              <div className="space-y-3 flex-1 overflow-y-auto">
                {items.length === 0 ? (
                  <div className="text-center py-10 text-xs text-gray-400">
                    No hay denuncias en esta etapa
                  </div>
                ) : (
                  items.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 hover:shadow-md transition-all space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-emerald-800">
                          {ticket.ticket_number}
                        </span>
                        <span className="text-gray-400 text-[11px]">
                          {new Date(ticket.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <div className="font-bold text-gray-900 text-sm">
                        {ticket.category_name || 'Residuos Sólidos'}
                      </div>

                      <div className="text-xs text-gray-500 line-clamp-2">
                        {ticket.address_reference || 'Víctor Larco Herrera'}
                      </div>

                      {/* Cuadrilla asignada */}
                      <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100 text-xs flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-gray-700 font-medium truncate">
                          <Truck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{ticket.squad_name || 'Cuadrilla Alfa'}</span>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedTicketForReassign(ticket);
                            setTargetSquadId(ticket.squad_id || (squads[0]?.id ?? ''));
                          }}
                          className="text-emerald-700 font-bold hover:underline text-[11px] shrink-0 ml-1"
                        >
                          Reasignar
                        </button>
                      </div>

                      {/* Botón de Avanzar Etapa */}
                      {col.nextStatus && (
                        <button
                          onClick={() => handleMoveStatus(ticket, col.nextStatus!)}
                          className="w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold py-1.5 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all border border-emerald-200"
                        >
                          <span>{col.nextLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal de Reasignación de Cuadrilla */}
      {selectedTicketForReassign && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100">
              <h3 className="font-bold text-base text-gray-900 flex items-center gap-2">
                <Truck className="w-5 h-5 text-emerald-600" />
                Reasignar Cuadrilla Operativa
              </h3>
              <button
                onClick={() => setSelectedTicketForReassign(null)}
                className="text-gray-400 hover:text-gray-600 font-bold"
              >
                &times;
              </button>
            </div>

            <div className="mb-4 text-xs text-gray-600 bg-gray-50 p-3 rounded-xl border border-gray-200">
              Caso: <strong className="text-gray-900">{selectedTicketForReassign.ticket_number}</strong>
              <br />
              Ubicación: {selectedTicketForReassign.address_reference}
            </div>

            <form onSubmit={handleConfirmReassign} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Seleccionar Cuadrilla de Destino
                </label>
                <select
                  value={targetSquadId}
                  onChange={(e) => setTargetSquadId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                >
                  {squads.map((sq) => (
                    <option key={sq.id} value={sq.id}>
                      {sq.name} ({sq.shift}) • {sq.truck_plate || 'Sin placa'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Motivo de la Reasignación
                </label>
                <input
                  type="text"
                  value={reassignReason}
                  onChange={(e) => setReassignReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  placeholder="Ej: Cobertura geográfica o sobrecarga"
                  required
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setSelectedTicketForReassign(null)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingReassign}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-xl text-sm transition-all disabled:opacity-50"
                >
                  {savingReassign ? 'Reasignando...' : 'Confirmar Reasignación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
