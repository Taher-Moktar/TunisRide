import { useState, useEffect, useCallback, useRef } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  Users,
  MapPin,
  Clock,
  Loader,
  User,
  Play,
  Square,
  Navigation
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useSocket } from '../context/SocketContext';
import { useMessages } from '../context/MessageContext';
import api from '../utils/axios';
import PassagerCard from '../components/clients/PassagerCard';
import RefusModal from '../components/clients/RefusModal';

export default function MesClients() {
  const { socket } = useSocket();
  const { openChatWith } = useMessages();
  const [trajets, setTrajets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showRefusModal, setShowRefusModal] = useState(null); // reservationId
  const [gpsTrajetId, setGpsTrajetId] = useState(null); // trajetId avec GPS actif
  const watchIdRef = useRef(null);
  const lastSentRef = useRef(0);

  useEffect(() => {
    fetchTrajets();

    if (socket) {
      socket.on('nouvelle_reservation', handleNouvelleReservation);
      socket.on('reservation_annulee', handleReservationAnnulee);
    }
    return () => {
      if (socket) {
        socket.off('nouvelle_reservation', handleNouvelleReservation);
        socket.off('reservation_annulee', handleReservationAnnulee);
      }
    };
  }, [socket]);

  const fetchTrajets = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/reservations/mes-trajets-passagers');
      setTrajets(data);
    } catch (e) {
      toast.error('Erreur chargement.');
    } finally {
      setLoading(false);
    }
  };

  const handleNouvelleReservation = useCallback((data) => {
    toast.success(`Nouvelle demande de ${data.passager?.prenom || 'un passager'} !`);
    fetchTrajets(); // Rafraîchir la liste
  }, []);

  const handleReservationAnnulee = useCallback(() => {
    fetchTrajets();
  }, []);

  const handleAccepter = async (reservationId) => {
    if (actionLoading) return; // Empêcher double-clic
    setActionLoading(true);
    try {
      const { data } = await api.put(`/api/reservations/${reservationId}/accepter`);
      if (data.already_done) {
        toast.success('Réservation déjà acceptée.');
      } else {
        toast.success('Réservation acceptée !');
      }
      fetchTrajets();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Erreur.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRefuser = (reservationId) => {
    setShowRefusModal(reservationId);
  };

  const confirmRefus = async (reservationId, raison) => {
    setActionLoading(true);
    try {
      await api.put(`/api/reservations/${reservationId}/refuser`, { raison });
      toast.success('Réservation refusée.');
      setShowRefusModal(null);
      fetchTrajets();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Erreur.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleChat = (passager) => {
    openChatWith(passager.id, { prenom: passager.prenom, nom: passager.nom, photo_profil: passager.photo_profil });
  };

  const stopGPS = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsTrajetId(null);
  };

  // Nettoyage GPS au démontage
  useEffect(() => () => stopGPS(), []);

  const handleDemarrer = async (trajetId) => {
    if (actionLoading) return;
    setActionLoading(true);
    try {
      await api.post(`/api/trajets/${trajetId}/demarrer`);
      toast.success('Trajet démarré !');
      fetchTrajets();

      if (!navigator.geolocation) {
        toast.error('GPS non disponible sur cet appareil.');
        return;
      }
      stopGPS(); // stopper un éventuel watch précédent
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          const now = Date.now();
          if (now - lastSentRef.current < 5000) return; // throttle 5s
          lastSentRef.current = now;
          api.put(`/api/trajets/${trajetId}/position`, {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          }).catch(() => {});
        },
        (error) => console.log('GPS refusé:', error),
        { enableHighAccuracy: true, maximumAge: 5000 }
      );
      setGpsTrajetId(trajetId);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Erreur lors du démarrage.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTerminer = async (trajetId) => {
    if (actionLoading) return;
    stopGPS();
    setActionLoading(true);
    try {
      await api.post(`/api/trajets/${trajetId}/terminer`);
      toast.success('Trajet terminé !');
      fetchTrajets();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Erreur lors de la clôture.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-10 h-10 text-[#00B894] animate-spin mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Chargement de vos trajets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-black text-[#1A2E4A] dark:text-white">Mes passagers</h1>
          <p className="text-gray-400 text-sm mt-1">
            Gérez vos réservations en temps réel
            <span className="inline-flex items-center gap-1 ml-2 px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400 rounded-full text-xs font-semibold">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
              Temps réel
            </span>
          </p>
        </div>

        {trajets.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-12 text-center">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">Aucun trajet actif</p>
            <p className="text-sm text-gray-400 mt-1">Créez un trajet depuis votre profil pour voir vos passagers ici.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {trajets.map(trajet => {
              const nbConfirmes = trajet.passagers.filter(p => p.statut === 'confirmé').length;
              const nbEnAttente = trajet.passagers.filter(p => p.statut === 'en_attente').length;

              return (
                <div key={trajet.id} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
                  {/* Header trajet */}
                  <div className="p-4 bg-[#1A2E4A] text-white">
                    <div className="flex flex-wrap items-start justify-between gap-y-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-base sm:text-lg font-bold">
                          <MapPin className="w-4 h-4 text-[#00B894] flex-shrink-0" />
                          <span className="truncate">{trajet.gouvernorat_depart} → {trajet.gouvernorat_arrivee}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-sm text-gray-300">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {new Date(trajet.date_depart).toLocaleDateString('fr-TN')} à {trajet.heure_depart?.slice(0,5)}
                          </span>
                          <span className="text-[#00B894] font-semibold">{trajet.prix} TND</span>
                        </div>
                      </div>
                      <div className="flex-shrink-0 text-right flex flex-col items-end gap-2">
                        <div>
                          <div className="text-2xl font-black text-[#00B894]">{nbConfirmes}/{trajet.places_total}</div>
                          <div className="text-xs text-gray-300">places confirmées</div>
                          {nbEnAttente > 0 && (
                            <div className="mt-1 px-2 py-0.5 bg-amber-500 text-white text-xs font-bold rounded-full">
                              {nbEnAttente} en attente
                            </div>
                          )}
                        </div>
                        {trajet.statut === 'planifié' && (() => {
                          const [h, m] = (trajet.heure_depart || '00:00').split(':');
                          const dateDepart = new Date(trajet.date_depart);
                          dateDepart.setHours(parseInt(h), parseInt(m), 0, 0);
                          const disponibleA = new Date(dateDepart.getTime() - 30 * 60 * 1000);
                          const peutDemarrer = new Date() >= disponibleA;

                          if (peutDemarrer) {
                            return (
                              <button
                                onClick={() => handleDemarrer(trajet.id)}
                                disabled={actionLoading}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#00B894] hover:bg-[#00a382] text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
                              >
                                <Play className="w-3.5 h-3.5 fill-white" />
                                Démarrer le trajet
                              </button>
                            );
                          }
                          return (
                            <div className="px-3 py-1.5 bg-gray-200 dark:bg-gray-600 text-gray-500 dark:text-gray-400 text-xs font-medium rounded-lg text-right leading-tight">
                              <div>Démarrage disponible le</div>
                              <div className="font-bold">
                                {disponibleA.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} à {disponibleA.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                              </div>
                            </div>
                          );
                        })()}
                        {trajet.statut === 'en_cours' && (
                          <div className="flex flex-col items-end gap-1">
                            {gpsTrajetId === trajet.id && (
                              <span className="flex items-center gap-1 text-[#00B894] text-xs font-semibold">
                                <Navigation className="w-3 h-3 animate-pulse" />
                                GPS actif
                              </span>
                            )}
                            <button
                              onClick={() => handleTerminer(trajet.id)}
                              disabled={actionLoading}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
                            >
                              <Square className="w-3.5 h-3.5 fill-white" />
                              Terminer le trajet
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Liste passagers */}
                  <div className="p-4">
                    {trajet.passagers.length === 0 ? (
                      <div className="text-center py-8 text-gray-400">
                        <User className="w-8 h-8 mx-auto mb-2 opacity-30" />
                        <p className="text-sm">Aucun passager pour ce trajet</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <AnimatePresence>
                          {trajet.passagers.map(passager => (
                            <PassagerCard
                              key={passager.reservation_id}
                              passager={passager}
                              trajet={trajet}
                              onAccepter={handleAccepter}
                              onRefuser={handleRefuser}
                              onChat={handleChat}
                              loading={actionLoading}
                            />
                          ))}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {showRefusModal && (
          <RefusModal
            reservationId={showRefusModal}
            onClose={() => setShowRefusModal(null)}
            onConfirm={confirmRefus}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
