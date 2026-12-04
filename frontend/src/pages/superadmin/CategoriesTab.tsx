import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../api/client';
import {
  Tag,
  Clock,
  PlusCircle,
  BookOpen,
  CheckCircle,
  AlertCircle,
  Layers,
  Sparkles,
  Calendar,
  Compass,
} from 'lucide-react';

interface Category {
  id: string;
  code: string;
  name: string;
  description: string;
  sla_hours: number;
  icon?: string;
  is_active: boolean;
}

interface Guide {
  id: string;
  category: string;
  title: string;
  read_time_mins: number;
  summary: string;
  tips: string[];
  schedule?: {
    frequency: string;
    morning_shift?: string;
    evening_shift?: string;
  };
}

export const CategoriesTab: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form state
  const [showModal, setShowModal] = useState(false);
  const [newCat, setNewCat] = useState({
    code: '',
    name: '',
    description: '',
    sla_hours: 24,
    icon: 'trash-2',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [catRes, guideRes] = await Promise.all([
        apiFetch<Category[]>('/categories'),
        apiFetch<{ data: Guide[] }>('/mobile/citizen/educational-guides'),
      ]);

      if (catRes && (Array.isArray(catRes.data) || Array.isArray(catRes))) {
        setCategories(Array.isArray(catRes.data) ? catRes.data : (catRes as any));
      }
      if (guideRes && Array.isArray(guideRes.data)) {
        setGuides(guideRes.data);
      } else if (Array.isArray(guideRes)) {
        setGuides(guideRes as any);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: 'Error cargando datos de catálogo: ' + err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCat.code || !newCat.name) {
      setFeedback({ type: 'error', message: 'El código y el nombre son obligatorios.' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiFetch('/categories', {
        method: 'POST',
        body: JSON.stringify({
          code: newCat.code.toUpperCase().trim(),
          name: newCat.name.trim(),
          description: newCat.description.trim(),
          sla_hours: Number(newCat.sla_hours) || 24,
          icon: newCat.icon,
        }),
      });

      if (res.success || res.id) {
        setFeedback({ type: 'success', message: `Categoría "${newCat.name}" agregada con éxito al catálogo nacional.` });
        setShowModal(false);
        setNewCat({ code: '', name: '', description: '', sla_hours: 24, icon: 'trash-2' });
        loadData();
      } else {
        setFeedback({ type: 'error', message: res.error || 'Error al guardar la categoría' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: 'Fallo al conectar: ' + err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ops-tab space-y-8">
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-xl">
            <Layers className="w-6 h-6 text-emerald-600" />
            Catálogo Global de Problemas Ambientales y Guías
          </div>
          <p className="text-gray-500 text-sm mt-1">
            Administración centralizada de categorías de denuncias con tiempos de SLA y cápsulas educativas ciudadanas.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-sm transition-all"
        >
          <PlusCircle className="w-5 h-5" />
          Nueva Categoría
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
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          )}
          <span className="text-sm font-medium">{feedback.message}</span>
        </div>
      )}

      {/* Grid of Categories */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
          <Tag className="w-5 h-5 text-emerald-600" />
          Categorías de Denuncia Activas ({categories.length})
        </h3>

        {loading ? (
          <div className="p-12 text-center text-gray-400">Cargando catálogo...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat) => (
              <div
                key={cat.id || cat.code}
                className="bg-white rounded-2xl p-5 border border-gray-200 hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="bg-emerald-50 text-emerald-800 text-xs font-mono font-bold px-2.5 py-1 rounded-lg border border-emerald-200">
                      {cat.code}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                      <Clock className="w-3.5 h-3.5" />
                      SLA: {cat.sla_hours} hrs
                    </span>
                  </div>
                  <h4 className="font-bold text-gray-900 text-base mb-2">{cat.name}</h4>
                  <p className="text-gray-600 text-sm line-clamp-2">{cat.description || 'Sin descripción detallada.'}</p>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                  <span>Estado: Activo nacional</span>
                  <span className="text-emerald-600 font-semibold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> En App Móvil
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Educational Guides Section */}
      <div className="space-y-4 mt-8">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            Cápsulas y Guías Educativas para la Ciudadanía ({guides.length})
          </h3>
          <span className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-2.5 py-1 rounded-full">
            Alimentación automática en App Móvil
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {guides.map((g) => (
            <div
              key={g.id}
              className="bg-gradient-to-br from-white to-emerald-50/40 rounded-2xl p-6 border border-emerald-100 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">{g.category}</span>
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {g.read_time_mins} min lectura
                  </span>
                </div>
                <h4 className="font-bold text-gray-900 text-base mb-2">{g.title}</h4>
                <p className="text-gray-600 text-sm mb-4 leading-relaxed">{g.summary}</p>

                {g.tips && g.tips.length > 0 && (
                  <div className="space-y-2 mb-4">
                    <div className="text-xs font-bold text-gray-700">Recomendaciones clave:</div>
                    <ul className="text-xs text-gray-600 space-y-1.5 pl-3 list-disc">
                      {g.tips.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {g.schedule && (
                <div className="bg-white p-3 rounded-xl border border-emerald-200/80 text-xs text-emerald-900 mt-2">
                  <div className="font-bold flex items-center gap-1 mb-1 text-emerald-800">
                    <Calendar className="w-3.5 h-3.5" /> Frecuencia de Recojo:
                  </div>
                  <div>{g.schedule.frequency}</div>
                  {g.schedule.morning_shift && <div>Mañana: {g.schedule.morning_shift}</div>}
                  {g.schedule.evening_shift && <div>Noche: {g.schedule.evening_shift}</div>}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Modal Crear Categoría */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100">
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-gray-100">
              <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-emerald-600" />
                Nueva Categoría Ambiental
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">CÓDIGO (Identificador único)</label>
                <input
                  type="text"
                  placeholder="Ej: BOTADERO_CLANDESTINO"
                  value={newCat.code}
                  onChange={(e) => setNewCat({ ...newCat, code: e.target.value.toUpperCase() })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 font-mono text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nombre Visible (Ciudadano)</label>
                <input
                  type="text"
                  placeholder="Ej: Acumulación Masiva de Desmonte"
                  value={newCat.name}
                  onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tiempo SLA (Horas)</label>
                  <input
                    type="number"
                    min="1"
                    max="168"
                    value={newCat.sla_hours}
                    onChange={(e) => setNewCat({ ...newCat, sla_hours: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Icono sugerido</label>
                  <select
                    value={newCat.icon}
                    onChange={(e) => setNewCat({ ...newCat, icon: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="trash-2">Basura General (trash-2)</option>
                    <option value="alert-triangle">Peligroso (alert-triangle)</option>
                    <option value="truck">Desmonte (truck)</option>
                    <option value="droplet">Aguas Residuales (droplet)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Descripción del problema</label>
                <textarea
                  rows={3}
                  placeholder="Describe cómo el ciudadano identifica este problema y qué acciones requiere el SEGAT..."
                  value={newCat.description}
                  onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-gray-600 hover:bg-gray-100 font-medium text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2 rounded-xl text-sm transition-all disabled:opacity-50"
                >
                  {submitting ? 'Guardando...' : 'Crear Categoría'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
