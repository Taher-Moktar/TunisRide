import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MapPin,
  Calendar,
  Clock,
  Star,
  Car,
  Phone,
  MessageCircle,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronRight,
  MessageSquare,
  Flag,
  Search
} from 'lucide-react';
import { API_URL } from '../../config';
import StarRow from './StarRow';

const STATUS_CONFIG = {
  confirmé:   { label: 'Confirmée',   color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',    icon: CheckCircle },
  terminé:    { label: 'Terminée',    color: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400',            icon: CheckCircle },
  annulé:     { label: 'Annulée',     color: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400',            icon: XCircle },
  refusé:     { label: 'Refusée',     color: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',             icon: XCircle },
  en_attente: { label: 'En attente',  color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400', icon: AlertCircle }
};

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

        {/* Boutons contact - seulement si confirmé */}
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

export default ReservationCard;
