import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { apiFetch } from '../../api/client';
import { MapPin, Globe2, Layers, CheckCircle2, AlertTriangle, Shield, Sliders } from 'lucide-react';

export const NationalGisMapTab: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const geoJsonGroupRef = useRef<L.LayerGroup | null>(null);

  const [municipalities, setMunicipalities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [mapStyle, setMapStyle] = useState<'streets' | 'satellite'>('streets');
  const [feedback, setFeedback] = useState<string | null>(null);

  // URLs de los servidores de tiles (libres y sin requerir API Key)
  const TILE_URLS = {
    streets: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      attrib: '&copy; Esri &mdash; Esri World Street Map, DeLorme, NAVTEQ, USGS, TomTom',
    },
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attrib: '&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
    },
  };

  const fetchMunicipalities = async () => {
    setLoading(true);
    const res = await apiFetch('/municipalities');
    if (res.success && res.data) {
      setMunicipalities(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMunicipalities();
  }, []);

  // 1. Inicializar mapa Leaflet centrado en el Perú
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Centrado geográfico del Perú
    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
    }).setView([-9.1899, -75.0152], 6);

    mapInstanceRef.current = map;

    // Capa base inicial: OpenStreetMap oficial gratuito (sin API key de Carto)
    const baseTile = L.tileLayer(TILE_URLS.streets.url, {
      attribution: TILE_URLS.streets.attrib,
      maxZoom: 19,
    }).addTo(map);
    tileLayerRef.current = baseTile;

    // Grupo para polígonos GeoJSON
    const geoGroup = L.layerGroup().addTo(map);
    geoJsonGroupRef.current = geoGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // 2. Alternar estilo de capa base (Calles vs Satélite)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const currentTileConfig = TILE_URLS[mapStyle];
    const newTile = L.tileLayer(currentTileConfig.url, {
      attribution: currentTileConfig.attrib,
      maxZoom: 19,
    }).addTo(map);

    tileLayerRef.current = newTile;
  }, [mapStyle]);

  // Función para activar / suspender suscripción desde el Popup del mapa
  const handleToggleSubscription = async (muniId: string, muniName: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      const res = await apiFetch(`/municipalities/${muniId}/subscription`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.success || res.data) {
        setFeedback(`Suscripción de "${muniName}" cambiada a ${nextStatus}.`);
        setTimeout(() => setFeedback(null), 4000);
        fetchMunicipalities();
      }
    } catch (err: any) {
      console.error('Error toggling subscription from map:', err);
    }
  };

  // 3. Renderizar polígonos GeoJSON con tooltip y popup interactivo
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = geoJsonGroupRef.current;
    if (!map || !group || municipalities.length === 0) return;

    group.clearLayers();

    // Exponer la función para que el botón HTML del Popup pueda llamarla
    (window as any).toggleMuniFromMap = (id: string, name: string, status: string) => {
      handleToggleSubscription(id, name, status);
    };

    municipalities.forEach((m) => {
      const isActive = m.status === 'ACTIVE';
      const isSuspended = m.status === 'SUSPENDED';

      // Colores de la leyenda oficial
      const strokeColor = isActive ? '#059669' : isSuspended ? '#D97706' : '#64748B';
      const fillColor = isActive ? '#10B981' : isSuspended ? '#F59E0B' : '#94A3B8';
      const fillOpacity = isActive ? 0.35 : isSuspended ? 0.25 : 0.15;

      if (m.geofence && m.geofence.coordinates) {
        try {
          const geoJsonLayer = L.geoJSON(m.geofence, {
            style: {
              color: strokeColor,
              weight: isActive ? 2.5 : 1.5,
              fillColor: fillColor,
              fillOpacity: fillOpacity,
            },
          });

          // Tooltip con el nombre del distrito al pasar el cursor
          geoJsonLayer.bindTooltip(
            `<strong>${m.name}</strong><br/><span style="font-size:11px;">${m.province || m.department} • UBIGEO ${m.ubigeo || 'N/A'}</span>`,
            { sticky: true, opacity: 0.95 }
          );

          // Popup interactivo con botón directo de cambio de suscripción
          const popupContent = `
            <div style="font-family: inherit; font-size: 12px; min-width: 220px; padding: 4px;">
              <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
                <span style="font-weight: 800; font-size: 13px; color: #064E3B;">${m.name}</span>
              </div>
              <div style="color: #475569; margin-bottom: 4px;">
                <b>UBIGEO:</b> ${m.ubigeo || 'N/A'} &bull; ${m.province}, ${m.department}
              </div>
              <div style="color: #475569; margin-bottom: 6px;">
                <b>Plan:</b> <span style="font-weight: bold; color: #059669;">${m.subscription_plan || 'PILOT_FREE'}</span>
              </div>
              <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
                <span>Estado:</span>
                <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-weight: bold; font-size: 11px; background: ${
                  isActive ? '#DCFCE7; color: #166534;' : isSuspended ? '#FEF3C7; color: #92400E;' : '#F1F5F9; color: #475569;'
                }">
                  ${m.status}
                </span>
              </div>
              <div style="font-size: 11px; color: #64748B; border-top: 1px solid #E2E8F0; padding-top: 6px; margin-bottom: 8px;">
                Cuadrillas activas: <b>${m.active_squads_count || 0}</b> &bull; Tickets: <b>${m.total_tickets_count || 0}</b>
              </div>
              <button
                onclick="window.toggleMuniFromMap('${m.id}', '${m.name}', '${m.status}')"
                style="width: 100%; padding: 6px 10px; border-radius: 8px; font-size: 11px; font-weight: bold; cursor: pointer; border: none; transition: 0.2s; background: ${
                  isActive ? '#FEF2F2; color: #DC2626; border: 1px solid #FCA5A5;' : '#ECFDF5; color: #059669; border: 1px solid #A7F3D0;'
                }"
              >
                ${isActive ? '⏸️ Suspender Suscripción' : '▶️ Habilitar Suscripción'}
              </button>
            </div>
          `;

          geoJsonLayer.bindPopup(popupContent);
          group.addLayer(geoJsonLayer);
        } catch (e) {
          console.error('Error parseando GeoJSON:', e);
        }
      }
    });
  }, [municipalities]);

  const zoomToRegion = (lat: number, lon: number, zoom = 12) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([lat, lon], zoom, { duration: 1.5 });
    }
  };

  return (
    <div className="ops-tab space-y-4">
      {/* Botones de Acceso Rápido a Regiones Clave */}
      <div className="bg-white p-4 rounded-2xl border border-emerald-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-gray-700">
          <Globe2 className="w-4 h-4 text-emerald-600" />
          <span>Vistas Rápidas en el Mapa:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => zoomToRegion(-8.1118, -79.0287, 13)}
            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200 transition"
          >
            📍 La Libertad (Trujillo y Víctor Larco)
          </button>
          <button
            onClick={() => zoomToRegion(-12.0464, -77.0428, 12)}
            className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs font-bold rounded-xl border border-gray-200 transition"
          >
            📍 Lima y Callao
          </button>
          <button
            onClick={() => zoomToRegion(-16.3988, -71.5369, 12)}
            className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs font-bold rounded-xl border border-gray-200 transition"
          >
            📍 Arequipa
          </button>
          <button
            onClick={() => zoomToRegion(-13.5167, -71.9786, 12)}
            className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs font-bold rounded-xl border border-gray-200 transition"
          >
            📍 Cusco
          </button>
          <button
            onClick={() => zoomToRegion(-9.1899, -75.0152, 6)}
            className="px-3 py-1.5 bg-white hover:bg-gray-50 text-gray-600 text-xs font-bold rounded-xl border border-gray-200 transition"
          >
            🇵🇪 Ver Todo el Perú
          </button>
        </div>
      </div>

      {feedback && (
        <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Contenedor del Mapa Leaflet */}
      <div className="bg-white p-2 rounded-2xl border border-emerald-100 shadow-sm relative h-[650px] overflow-hidden">
        <div ref={mapContainerRef} className="w-full h-full rounded-xl z-0" />

        {/* 1. Selector Flotante de Estilo de Mapa (Esquina Superior Derecha) */}
        <div className="absolute top-4 right-4 z-[1000] bg-white/95 backdrop-blur-md p-1.5 rounded-xl border border-gray-200 shadow-lg flex items-center gap-1 text-xs font-bold">
          <span className="text-gray-500 px-2 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-emerald-600" /> Capa Base:
          </span>
          <button
            onClick={() => setMapStyle('streets')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              mapStyle === 'streets'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            Calles (OpenStreetMap)
          </button>
          <button
            onClick={() => setMapStyle('satellite')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              mapStyle === 'satellite'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            Satélite (Esri World Imagery)
          </button>
        </div>

        {/* 2. Leyenda Flotante Oficial (Esquina Inferior Izquierda) */}
        <div className="absolute bottom-6 left-6 z-[1000] bg-white/95 backdrop-blur-md p-3.5 rounded-xl border border-gray-200 shadow-lg text-xs space-y-2 pointer-events-auto max-w-[240px]">
          <div className="font-bold text-gray-800 mb-1 flex items-center gap-1.5 border-b border-gray-100 pb-1.5">
            <Sliders className="w-3.5 h-3.5 text-emerald-600" /> Estado de Geocercas PostGIS
          </div>
          <div className="flex items-center gap-2 text-gray-700">
            <span className="w-3.5 h-3.5 rounded-md bg-emerald-600 shrink-0"></span>
            <div>
              <span className="font-bold text-emerald-800 block">Suscripción Activa</span>
              <span className="text-[10px] text-gray-500">ST_Contains enruta denuncias</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-gray-700">
            <span className="w-3.5 h-3.5 rounded-md bg-amber-500 shrink-0"></span>
            <div>
              <span className="font-bold text-amber-800 block">Suscripción Suspendida</span>
              <span className="text-[10px] text-gray-500">Bloqueado temporalmente</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-gray-700">
            <span className="w-3.5 h-3.5 rounded-md bg-slate-400 shrink-0"></span>
            <div>
              <span className="font-bold text-slate-700 block">No Suscrita / Inactiva</span>
              <span className="text-[10px] text-gray-500">Disponible en catálogo</span>
            </div>
          </div>
        </div>

        {loading && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-sm flex items-center justify-center text-xs font-bold text-emerald-800 z-[1001]">
            Cargando polígonos PostGIS...
          </div>
        )}
      </div>
    </div>
  );
};
