import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/axios';
import { useMessages } from '../context/MessageContext';
import { useSocket } from '../context/SocketContext';
import ReservationCard from '../components/reservations/ReservationCard';
import SignalementModal from '../components/reservations/SignalementModal';
import EvaluationModal from '../components/reservations/EvaluationModal';

export default function MesReservations() {
  const { openChatWith } = useMessages();
  const { socket } = useSocket();
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('en_attente');
  const [showEval, setShowEval] = useState(null);
  const [showSignalement, setShowSignalement] = useState(null);
  const [evaluated, setEvaluated] = useState(new Set());

  useEffect(() => {
    fetchReservations();
  }, []);

  // Socket.io - mise à jour temps réel du statut
  useEffect(() => {
    if (!socket) return;

    const onAcceptee = ({ reservation_id }) => {
      setReservations(prev =>
        prev.map(r => r.id === reservation_id ? { ...r, statut: 'confirmé' } : r)
      );
      toast.success('Votre réservation a été acceptée !');
      setActiveTab('confirmees');
    };

    const onRefusee = ({ reservation_id, raison }) => {
      setReservations(prev =>
        prev.map(r => r.id === reservation_id ? { ...r, statut: 'refusé', raison_refus: raison || null } : r)
      );
      toast.error('Votre demande de réservation a été refusée.');
      setActiveTab('refusees');
    };

    socket.on('reservation_acceptee', onAcceptee);
    socket.on('reservation_refusee', onRefusee);

    return () => {
      socket.off('reservation_acceptee', onAcceptee);
      socket.off('reservation_refusee', onRefusee);
    };
  }, [socket]);

  const fetchReservations = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/reservations');
      console.log('[MesReservations] API /api/reservations →', Array.isArray(data) ? `${data.length} réservation(s)` : data);
      setReservations(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('[MesReservations] Erreur API:', e.response?.status, e.response?.data);
      toast.error(e.response?.data?.message || 'Impossible de charger vos réservations.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Confirmer l\'annulation de cette réservation ?')) return;
    try {
      await api.delete(`/api/reservations/${id}`);
      toast.success('Réservation annulée.');
      fetchReservations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de l\'annulation.');
    }
  };

  const tabs = [
    { key: 'en_attente', label: 'En attente',  filter: r => r.statut === 'en_attente' },
    { key: 'confirmees', label: 'Confirmées',  filter: r => r.statut === 'confirmé' },
    { key: 'terminees',  label: 'Terminées',   filter: r => r.statut === 'terminé' },
    { key: 'refusees',   label: 'Refusées',    filter: r => r.statut === 'refusé' },
    { key: 'annulees',   label: 'Annulées',    filter: r => r.statut === 'annulé' }
  ];

  const currentTab = tabs.find(t => t.key === activeTab) || tabs[0];
  const filtered = reservations
    .filter(currentTab.filter)
    .map(r => ({ ...r, deja_evalue: evaluated.has(r.id) }));

  const getTabCount = (filter) => reservations.filter(filter).length;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Mes Réservations</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {reservations.length} réservation{reservations.length > 1 ? 's' : ''} au total
          </p>
        </div>

        {/* Tabs */}
        <div className="flex bg-white dark:bg-gray-800 rounded-xl p-1 shadow-sm border border-gray-100 dark:border-gray-700 mb-6 gap-1 overflow-x-auto">
          {tabs.map(tab => {
            const count = getTabCount(tab.filter);
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex-shrink-0 flex items-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.key
                    ? 'bg-[#1A2E4A] text-white shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                {tab.label}
                {count > 0 && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                    activeTab === tab.key
                      ? 'bg-white/20'
                      : tab.key === 'en_attente'
                        ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                        : tab.key === 'refusees'
                          ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                  }`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-[#00B894] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400 font-medium">
              Aucune réservation {currentTab.label.toLowerCase()}
            </p>
            <Link to="/trajets" className="mt-3 inline-block text-sm text-[#00B894] hover:underline">
              Trouver un trajet
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {filtered.map(r => (
                <ReservationCard
                  key={r.id}
                  reservation={r}
                  onCancel={handleCancel}
                  onEvaluate={setShowEval}
                  onSignaler={setShowSignalement}
                  onChat={(res) => openChatWith(
                    res.conducteur_id || res.conducteur_user_id,
                    { prenom: res.conducteur_prenom, nom: res.conducteur_nom, photo_profil: res.conducteur_photo },
                    res.trajet_id
                  )}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showSignalement && (
          <SignalementModal
            reservation={showSignalement}
            onClose={() => setShowSignalement(null)}
            onSuccess={() => setShowSignalement(null)}
          />
        )}
        {showEval && (
          <EvaluationModal
            reservation={showEval}
            onClose={() => setShowEval(null)}
            onSuccess={() => {
              setEvaluated(prev => new Set([...prev, showEval.id]));
              setShowEval(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
