import { motion } from 'framer-motion';
import {
  X,
  MessageSquare,
  Trash2,
  CheckCircle,
  XCircle
} from 'lucide-react';

export default function NotificationsDropdown({ deleteAllNotifications, deleteNotification, handleAccepterFromNotif, markAllRead, notifCount, notifications, openChatWith, setRefusModal, setShowNotifs }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="absolute right-0 mt-2 w-72 sm:w-80 max-w-[calc(100vw-1rem)] bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50"
    >
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
        <span className="font-semibold text-sm text-gray-900 dark:text-white">Notifications</span>
        <div className="flex items-center gap-2">
          {notifCount > 0 && (
            <button onClick={markAllRead} className="text-xs text-[#00B894] hover:underline">
              Tout lu
            </button>
          )}
          {notifications.length > 0 && (
            <button onClick={deleteAllNotifications} className="text-xs text-red-500 hover:underline flex items-center gap-0.5">
              <Trash2 className="w-3 h-3" /> Tout supprimer
            </button>
          )}
        </div>
      </div>
      <div className="max-h-64 overflow-y-auto">
        {notifications.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-6">Aucune notification</p>
        ) : notifications.slice(0, 10).map(n => (
          <div
            key={n.id}
            className={`group relative p-3 border-b border-gray-100 dark:border-gray-700 last:border-0 ${
              !n.lu ? 'bg-blue-50 dark:bg-blue-900/20' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white">{n.titre}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{n.message}</p>
              </div>
              <button
                onClick={(e) => deleteNotification(n.id, e)}
                className="flex-shrink-0 p-1 rounded text-gray-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors opacity-0 group-hover:opacity-100"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            {/* Boutons Accepter/Refuser pour demandes de réservation */}
            {n.type === 'reservation' && n.reservation_id && (
              <div className="flex gap-1.5 mt-2">
                <button
                  onClick={() => handleAccepterFromNotif(n.reservation_id, n.id)}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-[#00B894] hover:bg-[#00a382] text-white rounded-lg text-xs font-semibold transition-colors"
                >
                  <CheckCircle className="w-3 h-3" /> Accepter
                </button>
                <button
                  onClick={() => { setRefusModal({ reservationId: n.reservation_id, notifId: n.id }); setShowNotifs(false); }}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 border border-red-300 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-xs font-semibold transition-colors"
                >
                  <XCircle className="w-3 h-3" /> Refuser
                </button>
              </div>
            )}

            {(n.type === 'message') && n.sender_id && (
              <button
                onClick={() => {
                  setShowNotifs(false);
                  openChatWith(
                    n.sender_id,
                    { prenom: n.sender_prenom, nom: n.sender_nom, photo_profil: n.sender_photo },
                    n.trajet_id || null
                  );
                }}
                className="mt-1.5 flex items-center gap-1 text-xs text-[#00B894] hover:underline font-medium"
              >
                <MessageSquare className="w-3 h-3" />
                Répondre
              </button>
            )}
          </div>
        ))}
      </div>
    </motion.div>
  );
}
