import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../utils/axios';
import toast from 'react-hot-toast';
import { Car, Filter, Plus } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import TrajetCard from '../components/trajets/TrajetCard';
import CreateTrajetModal from '../components/trajets/CreateTrajetModal';

// Fix leaflet icons
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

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
