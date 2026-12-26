import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import {
  MapPin,
  Clock,
  Users,
  Car,
  ChevronRight
} from 'lucide-react';
import { API_URL } from '../../config';
import StarRating from './StarRating';
import ConducteurModal from './ConducteurModal';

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

export default TrajetCard;
