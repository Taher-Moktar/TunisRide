import { motion } from 'framer-motion';
import { X, XCircle } from 'lucide-react';

export default function RefusConducteurModal({ handleRefuserFromNotif, refusRaison, setRefusModal, setRefusRaison }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4"
      onClick={() => { setRefusModal(null); setRefusRaison(''); }}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.9 }}
        className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-sm w-full"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-900 dark:text-white">Refuser la réservation</h3>
          <button onClick={() => { setRefusModal(null); setRefusRaison(''); }}
            className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        <textarea
          value={refusRaison}
          onChange={e => setRefusRaison(e.target.value)}
          placeholder="Raison du refus (optionnel)..."
          rows={3}
          className="w-full border border-gray-200 dark:border-gray-600 rounded-xl p-3 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-red-400 mb-4"
        />
        <div className="flex gap-2">
          <button onClick={() => { setRefusModal(null); setRefusRaison(''); }}
            className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
            Annuler
          </button>
          <button onClick={handleRefuserFromNotif}
            className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-1.5">
            <XCircle className="w-4 h-4" /> Confirmer le refus
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
