import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Car, Users, Clock, RefreshCw, Radio, Phone, User } from 'lucide-react';
import { AdminSidebar } from './Dashboard';
import { useSocket } from '../../context/SocketContext';
import api from '../../utils/axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Icône voiture custom
function makeCarIcon(color = '#00B894') {
  return L.divIcon({
    className: '',
    html: `<div style="
      background:${color};border-radius:50%;width:36px;height:36px;
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 2px 8px rgba(0,0,0,0.35);
      border:2px solid white;font-size:18px;line-height:1;">🚗</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -20],
  });
}

const carIcon   = makeCarIcon('#00B894');
const sosIcon   = makeCarIcon('#EF4444');

export default function AdminTracking() {
  const { socket } = useSocket();
  const [trajets, setTrajets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  // ref pour accès dans les listeners socket sans re-render
  const trajetsRef = useRef([]);

  const fetchTrajets = useCallback(async () => {
    try {
      const { data } = await api.get('/api/admin/tracking');
      setTrajets(data);
      trajetsRef.current = data;
      setLastUpdate(new Date());
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrajets();
  }, [fetchTrajets]);

  useEffect(() => {
    if (!socket) return;

    socket.emit('join_admin');

    const handlePosition = ({ trajet_id, latitude, longitude }) => {
      setTrajets(prev => {
        const next = prev.map(t =>
          t.id === trajet_id
            ? { ...t, latitude_actuelle: latitude, longitude_actuelle: longitude }
            : t
        );
        trajetsRef.current = next;
        return next;
      });
      setLastUpdate(new Date());
    };

    const handleDemarre = () => fetchTrajets();
    const handleTermine = ({ trajet_id }) => {
      setTrajets(prev => {
        const next = prev.filter(t => t.id !== trajet_id);
        trajetsRef.current = next;
        return next;
      });
      setLastUpdate(new Date());
    };

    socket.on('conducteur_position', handlePosition);
    socket.on('trajet_demarre', handleDemarre);
    socket.on('trajet_termine', handleTermine);

    return () => {
      socket.off('conducteur_position', handlePosition);
      socket.off('trajet_demarre', handleDemarre);
      socket.off('trajet_termine', handleTermine);
    };
  }, [socket, fetchTrajets]);

  const tunisieCenter = [34.0, 9.0];

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-gray-100 dark:bg-gray-900 overflow-hidden">
      <AdminSidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#00B894] rounded-xl flex items-center justify-center">
              <Radio className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-black text-[#1A2E4A] dark:text-white">Tracking temps réel</h1>
              <p className="text-xs text-gray-400">
                {trajets.length} trajet{trajets.length !== 1 ? 's' : ''} en cours
                {lastUpdate && ` · mis à jour ${lastUpdate.toLocaleTimeString('fr-FR')}`}
              </p>
            </div>
          </div>
          <button
            onClick={fetchTrajets}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Actualiser
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* Carte (70%) */}
          <div className="flex-1 relative">
            {loading ? (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-900">
                <div className="w-10 h-10 border-4 border-[#00B894] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <MapContainer
                center={tunisieCenter}
                zoom={7}
                style={{ height: '100%', width: '100%' }}
                zoomControl={true}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution="OpenStreetMap"
                />
                {trajets.map(t => {
                  const lat = t.latitude_actuelle || t.lat_depart;
                  const lng = t.longitude_actuelle || t.lng_depart;
                  if (!lat || !lng) return null;

                  const hasGPS = !!(t.latitude_actuelle && t.longitude_actuelle);
                  const icon = t.sos_actif ? sosIcon : carIcon;

                  return (
                    <React.Fragment key={t.id}>
                      {/* Ligne trajet départ → arrivée */}
                      {t.lat_depart && t.lng_depart && t.lat_arrivee && t.lng_arrivee && (
                        <Polyline
                          positions={[
                            [t.lat_depart, t.lng_depart],
                            [t.lat_arrivee, t.lng_arrivee],
                          ]}
                          color="#1A2E4A"
                          weight={2}
                          dashArray="6 4"
                          opacity={0.5}
                        />
                      )}
                      {/* Marqueur conducteur */}
                      <Marker position={[lat, lng]} icon={icon}>
                        <Popup>
                          <div className="min-w-[200px] p-1">
                            <p className="font-bold text-[#1A2E4A] text-sm mb-1">
                              {t.conducteur_prenom} {t.conducteur_nom}
                            </p>
                            <p className="text-xs text-gray-600 mb-1">
                              {t.gouvernorat_depart} → {t.gouvernorat_arrivee}
                            </p>
                            <div className="flex items-center gap-3 text-xs text-gray-500 mb-2">
                              <span className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {t.nb_passagers} passager{t.nb_passagers !== 1 ? 's' : ''}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {t.heure_depart?.slice(0, 5)}
                              </span>
                            </div>
                            {t.passagers?.length > 0 && (
                              <div className="border-t border-gray-200 pt-1.5">
                                <p className="text-xs font-semibold text-gray-500 mb-1">Passagers à bord :</p>
                                {t.passagers.map((p, i) => (
                                  <div key={i} className="flex items-center gap-1.5 mb-0.5">
                                    <div className="w-4 h-4 rounded-full bg-[#1A2E4A] flex items-center justify-center flex-shrink-0">
                                      <span className="text-white text-[8px] font-bold">{p.prenom?.[0]}</span>
                                    </div>
                                    <span className="text-xs text-gray-700">{p.prenom} {p.nom}</span>
                                    {p.telephone && (
                                      <a href={`tel:+216${p.telephone}`} className="text-[10px] text-[#00B894] hover:underline ml-auto">
                                        {p.telephone}
                                      </a>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                            {!hasGPS && (
                              <p className="text-xs text-amber-500 mt-1">
                                Position GPS non disponible — point de départ affiché
                              </p>
                            )}
                          </div>
                        </Popup>
                      </Marker>
                    </React.Fragment>
                  );
                })}
              </MapContainer>
            )}
          </div>

          {/* Panel liste (30%) */}
          <div className="w-72 flex-shrink-0 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 overflow-y-auto">
            <div className="p-3 border-b border-gray-100 dark:border-gray-700">
              <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Trajets en cours
              </p>
            </div>

            {loading ? (
              <div className="p-6 text-center text-gray-400 text-sm">Chargement...</div>
            ) : trajets.length === 0 ? (
              <div className="p-8 text-center">
                <Car className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-400 font-medium">Aucun trajet en cours</p>
                <p className="text-xs text-gray-300 mt-1">Les trajets démarrés apparaîtront ici.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-700">
                {trajets.map(t => (
                  <div key={t.id} className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <div className="flex items-center gap-2 mb-1.5">
                      {t.conducteur_photo ? (
                        <img
                          src={`${API_URL}/uploads/profiles/${t.conducteur_photo}`}
                          alt=""
                          className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-[#1A2E4A] flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-xs font-bold">
                            {t.conducteur_prenom?.[0]}{t.conducteur_nom?.[0]}
                          </span>
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                          {t.conducteur_prenom} {t.conducteur_nom}
                        </p>
                        <p className="text-xs text-gray-400 truncate">
                          {t.gouvernorat_depart} → {t.gouvernorat_arrivee}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {t.nb_passagers} passager{t.nb_passagers !== 1 ? 's' : ''}
                      </span>
                      <span className="flex items-center gap-1">
                        {t.latitude_actuelle ? (
                          <span className="text-[#00B894] font-semibold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-[#00B894] rounded-full animate-pulse" />
                            GPS actif
                          </span>
                        ) : (
                          <span className="text-amber-500">En attente GPS</span>
                        )}
                      </span>
                    </div>
                    {t.passagers?.length > 0 && (
                      <div className="space-y-1">
                        {t.passagers.map((p, i) => (
                          <div key={i} className="flex items-center gap-2">
                            {p.photo_profil ? (
                              <img src={`${API_URL}/uploads/profiles/${p.photo_profil}`} alt=""
                                className="w-5 h-5 rounded-full object-cover flex-shrink-0" />
                            ) : (
                              <div className="w-5 h-5 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center flex-shrink-0">
                                <User className="w-3 h-3 text-gray-500" />
                              </div>
                            )}
                            <span className="text-xs text-gray-600 dark:text-gray-300 truncate flex-1">
                              {p.prenom} {p.nom}
                            </span>
                            {p.telephone && (
                              <a href={`tel:+216${p.telephone}`}
                                className="flex items-center gap-0.5 text-[10px] text-[#00B894] hover:underline flex-shrink-0">
                                <Phone className="w-2.5 h-2.5" />{p.telephone}
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
