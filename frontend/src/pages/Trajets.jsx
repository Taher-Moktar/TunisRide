import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../utils/axios';
import toast from 'react-hot-toast';
import {
  MapPin, Clock, Star, Users, X, Search, Car, ChevronRight,
  Filter, Plus, MessageSquare, Phone, AlertTriangle, Navigation
} from 'lucide-react';

// Fix leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function ConducteurModal({ conducteurId, onClose, onReserver }) {
  const [profil, setProfil] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/api/users/${conducteurId}/profil-public`),
      api.get(`/api/evaluations/conducteur/${conducteurId}`)
    ]).then(([rp, re]) => {
      setProfil(rp.data);
      setEvaluations(re.data.evaluations?.slice(0, 3) || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [conducteurId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={e => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-gray-900 dark:text-white">Profil conducteur</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        {loading ? (
          <div className="text-center py-8 text-gray-400 text-sm">Chargement...</div>
        ) : profil ? (
          <>
            <div className="flex items-center gap-4 mb-5">
              {profil.photo_profil ? (
                <img src={`${API_URL}/uploads/profiles/${profil.photo_profil}`} alt=""
                  className="w-16 h-16 rounded-full object-cover border-2 border-[#00B894]" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#1A2E4A] flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-xl">{profil.prenom?.[0]}{profil.nom?.[0]}</span>
                </div>
              )}
              <div>
                <p className="font-bold text-gray-900 dark:text-white text-lg">{profil.prenom} {profil.nom}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  {[1,2,3,4,5].map(i => (
                    <Star key={i} className={`w-4 h-4 ${i <= Math.round(profil.note_moyenne || 0) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                  ))}
                  <span className="text-sm text-gray-500 ml-1">{parseFloat(profil.note_moyenne || 0).toFixed(1)}</span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">{profil.nombre_trajets_effectues || 0} trajet{(profil.nombre_trajets_effectues || 0) > 1 ? 's' : ''} effectue{(profil.nombre_trajets_effectues || 0) > 1 ? 's' : ''}</p>
              </div>
            </div>
            {evaluations.length > 0 ? (
              <div>
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-3">Derniers avis</p>
                <div className="space-y-3">
                  {evaluations.map((ev, i) => (
                    <div key={i} className="border-b border-gray-100 dark:border-gray-700 pb-3 last:border-0 last:pb-0">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-6 h-6 rounded-full bg-[#1A2E4A] flex items-center justify-center flex-shrink-0">
                          {ev.evaluateur_photo ? (
                            <img src={`${API_URL}/uploads/profiles/${ev.evaluateur_photo}`} alt="" className="w-6 h-6 rounded-full object-cover" />
                          ) : (
                            <span className="text-white text-xs font-bold">{ev.evaluateur_prenom?.[0]}{ev.evaluateur_nom?.[0]}</span>
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-xs font-semibold text-gray-900 dark:text-white">{ev.evaluateur_prenom} {ev.evaluateur_nom}</p>
                          <div className="flex items-center gap-0.5">
                            {[1,2,3,4,5].map(j => (
                              <Star key={j} className={`w-3 h-3 ${j <= ev.note ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                            ))}
                          </div>
                        </div>
                        <span className="text-xs text-gray-400">{new Date(ev.created_at).toLocaleDateString('fr-FR')}</span>
                      </div>
                      {ev.commentaire && <p className="text-xs text-gray-600 dark:text-gray-300 ml-8">{ev.commentaire}</p>}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-2">Aucun avis pour le moment.</p>
            )}
            {onReserver && (
              <button
                onClick={onReserver}
                className="mt-5 w-full py-2.5 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-lg text-sm font-semibold transition-colors"
              >
                Réserver ce trajet
              </button>
            )}
          </>
        ) : (
          <p className="text-sm text-gray-400 text-center py-8">Profil introuvable.</p>
        )}
      </motion.div>
    </div>
  );
}

function StarRating({ note, size = 'sm' }) {
  const stars = Math.round(note || 0);
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`${size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'} ${i <= stars ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
      ))}
      {note > 0 && <span className="text-xs text-gray-500 ml-1">{parseFloat(note).toFixed(1)}</span>}
    </div>
  );
}

function TrajetCard({ trajet, onReserver, loading }) {
  const { user } = useAuth();
  const isConducteur = trajet.conducteur_id === user?.id;
  const [showForm, setShowForm] = useState(false);
  const [nbPlaces, setNbPlaces] = useState(1);
  const [showConducteurModal, setShowConducteurModal] = useState(false);

  const handleConfirm = () => {
    onReserver(trajet.id, nbPlaces);
    setShowForm(false);
    setNbPlaces(1);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md transition-shadow"
    >
      {/* Header conducteur */}
      <div className="flex items-center justify-between mb-3">
        <button className="flex items-center gap-3 hover:opacity-80 transition-opacity text-left" onClick={() => setShowConducteurModal(true)}>
          {trajet.conducteur_photo ? (
            <img src={`${API_URL}/uploads/profiles/${trajet.conducteur_photo}`} alt=""
              className="w-10 h-10 rounded-full object-cover" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#1A2E4A] flex items-center justify-center">
              <span className="text-white font-bold text-sm">{trajet.conducteur_prenom?.[0]}{trajet.conducteur_nom?.[0]}</span>
            </div>
          )}
          <div>
            <p className="font-semibold text-gray-900 dark:text-white text-sm">
              {trajet.conducteur_prenom} {trajet.conducteur_nom}
            </p>
            <StarRating note={trajet.note_moyenne} />
          </div>
        </button>
        <div className="text-right">
          <p className="text-xl font-bold text-[#00B894]">{parseFloat(trajet.prix).toFixed(3)}</p>
          <p className="text-xs text-gray-400">TND</p>
        </div>
      </div>

      {/* Trajet */}
      <div className="flex items-center gap-2 mb-3 bg-gray-50 dark:bg-gray-700 rounded-lg p-2.5">
        <div className="flex-1 text-center">
          <p className="text-xs text-gray-400">Depart</p>
          <p className="font-semibold text-gray-900 dark:text-white text-sm">{trajet.gouvernorat_depart}</p>
          {trajet.adresse_depart && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{trajet.adresse_depart}</p>}
        </div>
        <ChevronRight className="text-[#00B894] w-5 h-5 flex-shrink-0" />
        <div className="flex-1 text-center">
          <p className="text-xs text-gray-400">Arrivee</p>
          <p className="font-semibold text-gray-900 dark:text-white text-sm">{trajet.gouvernorat_arrivee}</p>
        </div>
      </div>

      {/* Arrêts */}
      {(trajet.arret_depart_nom || trajet.arret_arrivee_nom) && (
        <p className="text-xs text-gray-400 dark:text-gray-500 mb-2 flex items-center gap-1">
          <MapPin className="w-3 h-3 flex-shrink-0" />
          {trajet.arret_depart_nom || '—'} → {trajet.arret_arrivee_nom || '—'}
        </p>
      )}

      {/* Infos */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400 mb-3">
        <span className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          {new Date(trajet.date_depart).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} · {String(trajet.heure_depart).substring(0, 5)}
        </span>
        <span className="flex items-center gap-1">
          <Users className="w-3.5 h-3.5" />
          {trajet.places_disponibles} place{trajet.places_disponibles > 1 ? 's' : ''} dispo
        </span>
        {trajet.marque_voiture && (
          <span className="flex items-center gap-1">
            <Car className="w-3.5 h-3.5" />
            {trajet.marque_voiture} {trajet.couleur_voiture}
          </span>
        )}
      </div>

      {/* Actions */}
      {!isConducteur && user && trajet.places_disponibles > 0 && (
        !showForm ? (
          <button
            onClick={() => setShowForm(true)}
            disabled={loading}
            className="w-full py-2.5 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
          >
            Reserver ce trajet
          </button>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
              Places disponibles : <span className="text-[#00B894] font-bold">{trajet.places_disponibles}</span>
            </p>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-600 dark:text-gray-300 font-medium">Nombre de places :</span>
              <button
                onClick={() => setNbPlaces(p => Math.max(1, p - 1))}
                className="w-7 h-7 rounded-full border border-gray-300 dark:border-gray-500 flex items-center justify-center text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 font-bold text-sm transition-colors"
              >−</button>
              <span className="w-6 text-center font-bold text-gray-900 dark:text-white text-sm">{nbPlaces}</span>
              <button
                onClick={() => setNbPlaces(p => Math.min(trajet.places_disponibles, p + 1))}
                className="w-7 h-7 rounded-full border border-gray-300 dark:border-gray-500 flex items-center justify-center text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 font-bold text-sm transition-colors"
              >+</button>
              <span className="text-xs text-gray-400">place{nbPlaces > 1 ? 's' : ''}</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => { setShowForm(false); setNbPlaces(1); }}
                className="flex-1 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-lg text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleConfirm}
                disabled={loading}
                className="flex-1 py-2 bg-[#00B894] hover:bg-[#00a382] text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
              >
                {loading ? 'Envoi...' : `Confirmer (${nbPlaces} place${nbPlaces > 1 ? 's' : ''})`}
              </button>
            </div>
          </div>
        )
      )}
      {!user && (
        <Link to="/login" className="block w-full py-2.5 text-center bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
          Connectez-vous pour reserver
        </Link>
      )}
      {trajet.places_disponibles === 0 && (
        <div className="w-full py-2 text-center text-sm text-gray-400 bg-gray-100 dark:bg-gray-700 rounded-lg">
          Complet
        </div>
      )}
      <AnimatePresence>
        {showConducteurModal && (
          <ConducteurModal
            conducteurId={trajet.conducteur_id}
            onClose={() => setShowConducteurModal(false)}
            onReserver={(!isConducteur && user && trajet.places_disponibles > 0) ? () => { setShowConducteurModal(false); setShowForm(true); } : undefined}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function Trajets() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, canCreateTrajet } = useAuth();
  const { socket } = useSocket();

  const [trajets, setTrajets] = useState([]);
  const [gouvernorats, setGouvernorats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reservingId, setReservingId] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedVille, setSelectedVille] = useState(null);

  const [filters, setFilters] = useState({
    depart: searchParams.get('depart') || '',
    arrivee: searchParams.get('arrivee') || '',
    date: searchParams.get('date') || '',
    prix_max: '',
    note_min: ''
  });

  useEffect(() => {
    api.get('/api/trajets/gouvernorats').then(r => setGouvernorats(r.data)).catch(() => {});
    fetchTrajets();
  }, []);

  useEffect(() => {
    if (socket) {
      socket.on('trajet_annule', ({ trajet_id }) => {
        setTrajets(prev => prev.filter(t => t.id !== trajet_id));
      });
      socket.on('update_places', ({ trajet_id, places_disponibles }) => {
        setTrajets(prev => prev.map(t =>
          t.id === trajet_id ? { ...t, places_disponibles } : t
        ));
      });
      return () => {
        socket.off('trajet_annule');
        socket.off('update_places');
      };
    }
  }, [socket]);

  const fetchTrajets = async (f = filters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(f).forEach(([k, v]) => { if (v) params.set(k, v); });
      const { data } = await api.get(`/api/trajets?${params.toString()}`);
      setTrajets(data);
    } catch (e) {
      toast.error('Erreur lors du chargement des trajets.');
    } finally {
      setLoading(false);
    }
  };

  const handleFilter = (e) => {
    e.preventDefault();
    fetchTrajets(filters);
  };

  const handleReserver = async (trajet_id, nombre_places = 1) => {
    if (!user) { navigate('/login'); return; }
    setReservingId(trajet_id);
    try {
      await api.post('/api/reservations', { trajet_id, nombre_places });
      toast.success('Demande envoyée ! En attente d\'acceptation du conducteur.');
      fetchTrajets();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la reservation.');
    } finally {
      setReservingId(null);
    }
  };

  // Position carte centree sur la Tunisie
  const tunisieCenter = [34.0, 9.0];

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <div className="flex-1 flex overflow-hidden">
        {/* Carte (60%) */}
        <div className="hidden lg:block w-3/5 relative">
          <MapContainer center={tunisieCenter} zoom={7} style={{ height: '100%', width: '100%' }} zoomControl={false}>
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution="OpenStreetMap"
            />
            {trajets.filter(t => t.lat_depart && t.lng_depart).map(t => (
              <Marker
                key={t.id}
                position={[t.lat_depart, t.lng_depart]}
                eventHandlers={{ click: () => setSelectedVille({ nom: t.gouvernorat_depart }) }}
              >
                <Popup>
                  <div className="p-1 min-w-max">
                    <p className="font-bold text-sm">{t.gouvernorat_depart}{t.adresse_depart ? ` — ${t.adresse_depart}` : ''} → {t.gouvernorat_arrivee}</p>
                    <p className="text-xs text-gray-500">{t.conducteur_prenom} {t.conducteur_nom}</p>
                    <p className="text-xs font-semibold text-[#00B894] mt-1">{parseFloat(t.prix).toFixed(3)} TND</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        {/* Panneau liste (40%) */}
        <div className="flex-1 lg:w-2/5 flex flex-col bg-gray-50 dark:bg-gray-900 overflow-hidden">
          {/* Header liste */}
          <div className="p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-bold text-gray-900 dark:text-white">
                  {loading ? 'Chargement...' : selectedVille
                    ? (() => { const n = trajets.filter(t => t.gouvernorat_depart === selectedVille.nom).length; return `${n} trajet${n > 1 ? 's' : ''} depuis ${selectedVille.nom}`; })()
                    : `${trajets.length} trajet${trajets.length > 1 ? 's' : ''} disponible${trajets.length > 1 ? 's' : ''}`
                  }
                </h2>
                {selectedVille && (
                  <button
                    onClick={() => setSelectedVille(null)}
                    className="text-xs text-[#00B894] hover:underline mt-0.5"
                  >
                    Voir tous les trajets
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors"
                >
                  <Filter className="w-4 h-4" />
                  Filtres
                </button>
                {canCreateTrajet && (
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-[#00B894] hover:bg-[#00a382] text-white rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Proposer
                  </button>
                )}
              </div>
            </div>

            {/* Filtres */}
            <AnimatePresence>
              {showFilters && (
                <motion.form
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  onSubmit={handleFilter}
                  className="overflow-hidden"
                >
                  <div className="pt-3 grid grid-cols-2 gap-2">
                    <select value={filters.depart} onChange={e => setFilters(p => ({ ...p, depart: e.target.value }))}
                      className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]">
                      <option value="">Depart (tous)</option>
                      {gouvernorats.map(g => <option key={g.id} value={g.id}>{g.nom}</option>)}
                    </select>
                    <select value={filters.arrivee} onChange={e => setFilters(p => ({ ...p, arrivee: e.target.value }))}
                      className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]">
                      <option value="">Arrivee (tous)</option>
                      {gouvernorats.map(g => <option key={g.id} value={g.id}>{g.nom}</option>)}
                    </select>
                    <input type="date" value={filters.date} onChange={e => setFilters(p => ({ ...p, date: e.target.value }))}
                      className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
                    <input type="number" placeholder="Prix max (TND)" value={filters.prix_max} onChange={e => setFilters(p => ({ ...p, prix_max: e.target.value }))}
                      className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
                    <button type="submit" className="col-span-2 py-2 bg-[#1A2E4A] text-white rounded-lg text-sm font-semibold hover:bg-[#243d61] transition-colors">
                      Appliquer les filtres
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* Liste trajets */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-10 h-10 border-4 border-[#00B894] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (() => {
              const displayedTrajets = selectedVille
                ? trajets.filter(t => t.gouvernorat_depart === selectedVille.nom)
                : trajets;
              return displayedTrajets.length === 0 ? (
                <div className="text-center py-16">
                  <Car className="w-14 h-14 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-500 dark:text-gray-400 font-medium">
                    {selectedVille ? `Aucun trajet depuis ${selectedVille.nom}` : 'Aucun trajet trouve'}
                  </p>
                  <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">Essayez d'autres criteres de recherche</p>
                </div>
              ) : displayedTrajets.map(trajet => (
                <TrajetCard
                  key={trajet.id}
                  trajet={trajet}
                  onReserver={handleReserver}
                  loading={reservingId === trajet.id}
                />
              ));
            })()}
          </div>
        </div>
      </div>

      {/* Modal creation trajet */}
      <AnimatePresence>
        {showCreateModal && (
          <CreateTrajetModal
            gouvernorats={gouvernorats}
            onClose={() => setShowCreateModal(false)}
            onCreated={() => { setShowCreateModal(false); fetchTrajets(); toast.success('Trajet cree !'); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function CreateTrajetModal({ gouvernorats, onClose, onCreated }) {
  const [form, setForm] = useState({
    gouvernorat_depart_id: '', gouvernorat_arrivee_id: '',
    arret_depart_id: '', arret_arrivee_id: '',
    date_depart: '', heure_depart: '', places_total: 3, prix: '', description: '',
    adresse_depart: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [arretsByGouv, setArretsByGouv] = useState({});
  const [geoLoading, setGeoLoading] = useState(false);

  useEffect(() => {
    api.get('/api/trajets/arrets').then(r => {
      const grouped = {};
      (r.data || []).forEach(a => {
        if (!grouped[a.gouvernorat_id]) grouped[a.gouvernorat_id] = [];
        grouped[a.gouvernorat_id].push(a);
      });
      setArretsByGouv(grouped);
    }).catch(() => {});
  }, []);

  const handleGeoDepart = () => {
    if (!form.gouvernorat_depart_id) { setError('Choisissez d\'abord le gouvernorat de départ.'); return; }
    if (!navigator.geolocation) { setError('Géolocalisation non supportée.'); return; }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(pos => {
      const { latitude, longitude } = pos.coords;
      const arrets = arretsByGouv[form.gouvernorat_depart_id] || [];
      if (!arrets.length) { setGeoLoading(false); return; }
      let nearest = arrets[0];
      let minDist = haversine(latitude, longitude, arrets[0].latitude, arrets[0].longitude);
      arrets.forEach(a => {
        const d = haversine(latitude, longitude, a.latitude, a.longitude);
        if (d < minDist) { minDist = d; nearest = a; }
      });
      setForm(p => ({ ...p, arret_depart_id: String(nearest.id) }));
      setGeoLoading(false);
    }, () => { setError('Impossible d\'obtenir votre position.'); setGeoLoading(false); });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.gouvernorat_depart_id || !form.gouvernorat_arrivee_id || !form.date_depart || !form.heure_depart || !form.prix) {
      setError('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    setLoading(true);
    try {
      const payload = { ...form };
      if (!payload.arret_depart_id) delete payload.arret_depart_id;
      if (!payload.arret_arrivee_id) delete payload.arret_arrivee_id;
      await api.post('/api/trajets', payload);
      onCreated();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la creation.');
    } finally {
      setLoading(false);
    }
  };

  const arretsDepart = arretsByGouv[form.gouvernorat_depart_id] || [];
  const arretsArrivee = arretsByGouv[form.gouvernorat_arrivee_id] || [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Proposer un trajet</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Gouvernorat départ */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Gouvernorat de départ *</label>
            <select
              value={form.gouvernorat_depart_id}
              onChange={e => setForm(p => ({ ...p, gouvernorat_depart_id: e.target.value, arret_depart_id: '' }))}
              className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
            >
              <option value="">Choisir...</option>
              {gouvernorats.map(g => <option key={g.id} value={g.id}>{g.nom}</option>)}
            </select>
          </div>

          {/* Point de départ précis (texte libre) */}
          {form.gouvernorat_depart_id && (
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Point de départ précis <span className="text-gray-400 font-normal">(optionnel)</span></label>
              <input
                type="text"
                value={form.adresse_depart}
                onChange={e => setForm(p => ({ ...p, adresse_depart: e.target.value }))}
                placeholder="Ex: Gare de Sfax, Café Saf Saf, Place Bab Bhar..."
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
              />
            </div>
          )}

          {/* Arrêt départ */}
          {form.gouvernorat_depart_id && arretsDepart.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Point de départ précis</label>
                <button
                  type="button"
                  onClick={handleGeoDepart}
                  disabled={geoLoading}
                  className="flex items-center gap-1 text-xs text-[#00B894] hover:text-[#00a382] disabled:opacity-50"
                >
                  <Navigation className="w-3 h-3" />
                  {geoLoading ? 'Localisation...' : 'Ma position'}
                </button>
              </div>
              <select
                value={form.arret_depart_id}
                onChange={e => setForm(p => ({ ...p, arret_depart_id: e.target.value }))}
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
              >
                <option value="">Arrêt (optionnel)</option>
                {arretsDepart.map(a => <option key={a.id} value={a.id}>{a.nom}</option>)}
              </select>
            </div>
          )}

          {/* Gouvernorat arrivée */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Gouvernorat d'arrivée *</label>
            <select
              value={form.gouvernorat_arrivee_id}
              onChange={e => setForm(p => ({ ...p, gouvernorat_arrivee_id: e.target.value, arret_arrivee_id: '' }))}
              className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
            >
              <option value="">Choisir...</option>
              {gouvernorats.map(g => <option key={g.id} value={g.id}>{g.nom}</option>)}
            </select>
          </div>

          {/* Arrêt arrivée */}
          {form.gouvernorat_arrivee_id && arretsArrivee.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Point d'arrivée précis</label>
              <select
                value={form.arret_arrivee_id}
                onChange={e => setForm(p => ({ ...p, arret_arrivee_id: e.target.value }))}
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
              >
                <option value="">Arrêt (optionnel)</option>
                {arretsArrivee.map(a => <option key={a.id} value={a.id}>{a.nom}</option>)}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Date *</label>
              <input type="date" value={form.date_depart} onChange={e => setForm(p => ({ ...p, date_depart: e.target.value }))}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Heure *</label>
              <input type="time" value={form.heure_depart} onChange={e => setForm(p => ({ ...p, heure_depart: e.target.value }))}
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Prix (TND) *</label>
              <input type="number" step="0.001" min="0" value={form.prix} onChange={e => setForm(p => ({ ...p, prix: e.target.value }))}
                placeholder="Ex: 25.000"
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Places *</label>
              <select value={form.places_total} onChange={e => setForm(p => ({ ...p, places_total: parseInt(e.target.value) }))}
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]">
                {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} place{n > 1 ? 's' : ''}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
            <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              placeholder="Informations complementaires..."
              rows={2}
              className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894] resize-none" />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
              Annuler
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-[#00B894] hover:bg-[#00a382] text-white rounded-lg text-sm font-bold transition-colors disabled:opacity-50">
              {loading ? 'Creation...' : 'Publier le trajet'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
