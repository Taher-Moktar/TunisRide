import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin, Calendar, Clock, Star, Car, Phone, MessageCircle,
  X, CheckCircle, XCircle, AlertCircle, ChevronRight,
  MessageSquare, Flag, Search, Loader
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/axios';
import { useMessages } from '../context/MessageContext';
import { useSocket } from '../context/SocketContext';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const STATUS_CONFIG = {
  confirmé:   { label: 'Confirmée',   color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',    icon: CheckCircle },
  terminé:    { label: 'Terminée',    color: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400',            icon: CheckCircle },
  annulé:     { label: 'Annulée',     color: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400',            icon: XCircle },
  refusé:     { label: 'Refusée',     color: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',             icon: XCircle },
  en_attente: { label: 'En attente',  color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400', icon: AlertCircle }
};

function StarRow({ note }) {
  if (!note) return <span className="text-xs text-gray-400">Nouveau</span>;
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-3.5 h-3.5 ${i <= Math.round(note) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
      ))}
      <span className="text-xs text-gray-500 ml-1">{parseFloat(note).toFixed(1)}</span>
    </div>
  );
}


function EvaluationModal({ reservation, onClose, onSuccess }) {
  const [note, setNote] = useState(5);
  const [commentaire, setCommentaire] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    const trajet_id = reservation.trajet_id;
    const conducteur_id = reservation.conducteur_id || reservation.conducteur_user_id;
    console.log('Évaluation data:', {
      trajet_id, conducteur_id, note, commentaire
    });
    try {
      await api.post('/api/evaluations', {
        evalue_id: reservation.conducteur_id || reservation.conducteur_user_id,
        reservation_id: reservation.id,
        note,
        commentaire,
        type: 'conducteur'
      });
      toast.success('Évaluation envoyée !');
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de l\'évaluation.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.9 }}
        className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-sm w-full"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-900 dark:text-white">Évaluer le conducteur</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          {reservation.conducteur_prenom} {reservation.conducteur_nom}
        </p>
        <div className="flex justify-center gap-2 mb-4">
          {[1,2,3,4,5].map(i => (
            <button key={i} onClick={() => setNote(i)}>
              <Star className={`w-8 h-8 transition-colors ${i <= note ? 'text-amber-400 fill-amber-400' : 'text-gray-300 hover:text-amber-300'}`} />
            </button>
          ))}
        </div>
        <textarea
          value={commentaire}
          onChange={e => setCommentaire(e.target.value)}
          placeholder="Laissez un commentaire (optionnel)..."
          rows={3}
          className="w-full border border-gray-200 dark:border-gray-600 rounded-xl p-3 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-[#00B894] mb-4"
        />
        <button
          onClick={submit}
          disabled={loading}
          className="w-full bg-[#00B894] text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-[#00a382] transition-colors disabled:opacity-60"
        >
          {loading ? 'Envoi...' : 'Envoyer l\'évaluation'}
        </button>
      </motion.div>
    </motion.div>
  );
}

const SIGNALEMENT_RAISONS = [
  { value: 'dangereux',      label: 'Conduite dangereuse' },
  { value: 'retard',         label: 'Retard important' },
  { value: 'irresponsable',  label: 'Comportement irrespectueux' },
  { value: 'harcelement',    label: 'Harcelement' },
  { value: 'prix_different', label: 'Prix different du convenu' },
  { value: 'arnaque',        label: 'Arnaque' }
];

function SignalementModal({ reservation, onClose, onSuccess }) {
  const [raison, setRaison] = useState('dangereux');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!description.trim()) { toast.error('La description est obligatoire.'); return; }
    setLoading(true);
    try {
      await api.post('/api/signalements', {
        reported_id: reservation.conducteur_id,
        trajet_id: reservation.trajet_id,
        raison,
        description: description.trim()
      });
      toast.success('Signalement envoyé. L\'administration va examiner votre rapport.');
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors du signalement.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.9 }}
        className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-sm w-full"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-orange-100 dark:bg-orange-900/30 rounded-xl flex items-center justify-center">
              <Flag className="w-4 h-4 text-orange-600" />
            </div>
            <h3 className="font-bold text-gray-900 dark:text-white text-base">Signaler le conducteur</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          {reservation.conducteur_prenom} {reservation.conducteur_nom}
        </p>
        <div className="mb-3">
          <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Raison du signalement</label>
          <select value={raison} onChange={e => setRaison(e.target.value)}
            className="w-full border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-400">
            {SIGNALEMENT_RAISONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>
        <div className="mb-4">
          <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
            Description détaillée <span className="text-red-500">*</span>
          </label>
          <textarea value={description} onChange={e => setDescription(e.target.value)}
            placeholder="Décrivez le problème en détail..."
            rows={4}
            className="w-full border border-gray-200 dark:border-gray-600 rounded-xl p-3 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-orange-400" />
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} disabled={loading}
            className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50">
            Annuler
          </button>
          <button onClick={submit} disabled={loading}
            className="flex-1 bg-orange-500 hover:bg-orange-600 text-white py-2.5 rounded-xl text-sm font-bold transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5">
            {loading ? <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Flag className="w-3.5 h-3.5" />}
            Envoyer
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function ReservationCard({ reservation, onCancel, onEvaluate, onChat, onSignaler }) {
  const status = STATUS_CONFIG[reservation.statut] || STATUS_CONFIG.en_attente;
  const StatusIcon = status.icon;
  const isConfirme = reservation.statut === 'confirmé';
  const isTermine = reservation.statut === 'terminé';
  const isEnAttente = reservation.statut === 'en_attente';
  const isRefuse = reservation.statut === 'refusé';

  const tel = reservation.conducteur_tel?.replace(/^0/, '');
  const waLink = tel
    ? `https://wa.me/216${tel}?text=${encodeURIComponent(
        `Bonjour, je suis votre passager TunisRide pour le trajet ${reservation.gouvernorat_depart} → ${reservation.gouvernorat_arrivee} le ${new Date(reservation.date_depart).toLocaleDateString('fr-TN')} à ${reservation.heure_depart?.substring(0,5)}`
      )}`
    : null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden"
    >
      {/* Header trajet */}
      <div className="bg-[#1A2E4A] px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <MapPin className="text-[#00B894] w-4 h-4 flex-shrink-0" />
          <div className="text-white">
            <span className="font-bold text-sm">{reservation.gouvernorat_depart}</span>
            <ChevronRight className="w-4 h-4 inline mx-1 text-gray-400" />
            <span className="font-bold text-sm">{reservation.gouvernorat_arrivee}</span>
          </div>
        </div>
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${status.color}`}>
          <StatusIcon className="w-3 h-3" />
          {status.label}
        </span>
      </div>

      <div className="p-5">
        {/* Date + heure + prix */}
        <div className="flex items-center gap-4 mb-4 text-sm text-gray-500 dark:text-gray-400">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            {new Date(reservation.date_depart).toLocaleDateString('fr-TN', { weekday: 'short', day: 'numeric', month: 'short' })}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            {reservation.heure_depart?.substring(0, 5)}
          </span>
          {reservation.prix && (
            <span className="ml-auto font-bold text-[#00B894]">{reservation.prix} TND</span>
          )}
        </div>

        {/* Message contextuel selon statut */}
        {isEnAttente && (
          <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-yellow-700 dark:text-yellow-400 font-medium">
              Votre demande est en cours de traitement. Le conducteur doit accepter votre réservation.
            </p>
          </div>
        )}
        {isRefuse && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
            <p className="text-xs text-red-700 dark:text-red-400 font-medium mb-1">Votre demande a été refusée.</p>
            {reservation.raison_refus && (
              <p className="text-xs text-red-600 dark:text-red-300 italic">Raison : {reservation.raison_refus}</p>
            )}
          </div>
        )}

        {/* Conducteur */}
        <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl mb-4">
          {reservation.conducteur_photo ? (
            <img src={`${API_URL}/uploads/profiles/${reservation.conducteur_photo}`} alt=""
              className="w-10 h-10 rounded-full object-cover" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#1A2E4A] flex items-center justify-center">
              <span className="text-white text-sm font-bold">
                {reservation.conducteur_prenom?.[0]}{reservation.conducteur_nom?.[0]}
              </span>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              {reservation.conducteur_prenom} {reservation.conducteur_nom}
            </p>
            <StarRow note={reservation.note_moyenne} />
          </div>
          {reservation.marque_voiture && (
            <div className="text-right">
              <p className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1">
                <Car className="w-3 h-3" />
                {reservation.marque_voiture}
              </p>
              {reservation.couleur_voiture && (
                <p className="text-xs text-gray-400">{reservation.couleur_voiture}</p>
              )}
              {reservation.numero_plaque && (
                <p className="text-xs font-mono text-gray-500">{reservation.numero_plaque}</p>
              )}
            </div>
          )}
        </div>

        {/* Nombre de places */}
        {reservation.nombre_places > 1 && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
            Nombre de places réservées : <span className="font-bold text-gray-700 dark:text-gray-200">{reservation.nombre_places}</span>
          </p>
        )}

        {/* Boutons contact — seulement si confirmé */}
        {isConfirme && reservation.conducteur_tel && (
          <div className="flex gap-2 mb-3">
            <a href={`tel:+216${tel}`}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#00B894] text-white text-sm font-medium hover:bg-[#00a382] transition-colors">
              <Phone className="w-3.5 h-3.5" />
              Appeler
            </a>
            {waLink && (
              <a href={waLink} target="_blank" rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#25D366] text-white text-sm font-medium hover:bg-[#1cb855] transition-colors">
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
            )}
            <button onClick={() => onChat(reservation)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#1A2E4A] text-white text-sm font-medium hover:bg-[#243d5c] transition-colors">
              <MessageSquare className="w-3.5 h-3.5" />
              Chat
            </button>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 flex-wrap">
          {/* Annuler si en_attente ou confirmé */}
          {(isEnAttente || isConfirme) && (
            <button onClick={() => onCancel(reservation.id)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
              <XCircle className="w-3.5 h-3.5" />
              Annuler
            </button>
          )}

          {/* Chercher un autre trajet si refusé */}
          {isRefuse && (
            <Link to="/trajets"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1A2E4A] text-white text-sm font-medium hover:bg-[#243d5c] transition-colors">
              <Search className="w-3.5 h-3.5" />
              Chercher un autre trajet
            </Link>
          )}

          {/* Évaluer si terminé */}
          {isTermine && !reservation.deja_evalue && (
            <button onClick={() => onEvaluate(reservation)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-400 text-white text-sm font-medium hover:bg-amber-500 transition-colors">
              <Star className="w-3.5 h-3.5" />
              Évaluer le conducteur
            </button>
          )}
          {isTermine && (
            <button onClick={() => onSignaler(reservation)}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-orange-200 text-orange-500 text-sm font-medium hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors"
              title="Signaler ce conducteur">
              <Flag className="w-3.5 h-3.5" />
              Signaler
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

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

  // Socket.io — mise à jour temps réel du statut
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
