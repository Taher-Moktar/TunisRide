import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Car, QrCode, XCircle, MessageSquare } from 'lucide-react';
import QRCode from 'react-qr-code';

export default function ProfilReservationsTab({ handleAnnulerReservation, openChatWith, reservations, setShowQR, showQR }) {
  return (
    <div className="space-y-3">
      {reservations.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-12 text-center">
          <Car className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">Aucune reservation</p>
          <Link to="/trajets" className="inline-block mt-3 px-4 py-2 bg-[#00B894] text-white rounded-lg text-sm font-semibold hover:bg-[#00a382] transition-colors">
            Trouver un trajet
          </Link>
        </div>
      ) : reservations.map(r => (
        <motion.div key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-5">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="font-bold text-gray-900 dark:text-white">{r.gouvernorat_depart} → {r.gouvernorat_arrivee}</p>
              <p className="text-sm text-gray-400">{r.conducteur_prenom} {r.conducteur_nom} · {new Date(r.date_depart).toLocaleDateString('fr-TN')} a {String(r.heure_depart).substring(0,5)}</p>
            </div>
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
              r.statut === 'confirmé' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
              r.statut === 'annulé' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
              'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
            }`}>{r.statut}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold text-[#00B894]">{parseFloat(r.prix).toFixed(3)} TND</span>
            <div className="flex items-center gap-2">
              {r.statut === 'confirmé' && (
                <>
                  <button onClick={() => setShowQR(showQR === r.id ? null : r.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <QrCode className="w-3.5 h-3.5" /> QR
                  </button>
                  <button
                    onClick={() => openChatWith(
                      r.conducteur_id || r.conducteur_user_id,
                      { prenom: r.conducteur_prenom, nom: r.conducteur_nom, photo_profil: r.conducteur_photo },
                      r.trajet_id
                    )}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <MessageSquare className="w-3.5 h-3.5" /> Chat
                  </button>
                  <button onClick={() => handleAnnulerReservation(r.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 rounded-lg text-xs hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                    <XCircle className="w-3.5 h-3.5" /> Annuler
                  </button>
                </>
              )}
            </div>
          </div>
          <AnimatePresence>
            {showQR === r.id && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
                className="overflow-hidden mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-center">
                <div className="p-4 bg-white rounded-xl shadow-sm">
                  <QRCode value={JSON.stringify({ reservation_id: r.id, trajet_id: r.trajet_id })} size={150} fgColor="#1A2E4A" />
                  <p className="text-xs text-gray-400 text-center mt-2">Presentez au conducteur</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      ))}
    </div>
  );
}
