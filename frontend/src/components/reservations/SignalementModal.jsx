import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Flag } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/axios';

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

export default SignalementModal;
