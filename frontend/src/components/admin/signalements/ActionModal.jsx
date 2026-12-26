import { useState } from 'react';
import { motion } from 'framer-motion';
import { Flag, X, Loader, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import { ACTIONS, RAISON_LABELS } from './utils';

function ActionModal({ signalement, action, onConfirm, onClose }) {
  const [note, setNote] = useState('');
  const [dureeSelect, setDureeSelect] = useState('7');
  const [customDays, setCustomDays] = useState('');
  const [loading, setLoading] = useState(false);
  const actionCfg = ACTIONS.find(a => a.key === action);
  const ActionIcon = actionCfg?.icon || Flag;

  const getDureeJours = () => {
    if (dureeSelect === 'custom') {
      const val = parseInt(customDays, 10);
      return isNaN(val) || val < 1 ? null : val;
    }
    return parseInt(dureeSelect, 10);
  };

  const submit = async () => {
    if (!note.trim()) {
      toast.error('La note admin est obligatoire.');
      return;
    }
    if (action === 'suspendre') {
      const duree = getDureeJours();
      if (!duree) {
        toast.error('Durée invalide (minimum 1 jour).');
        return;
      }
    }
    setLoading(true);
    try {
      await onConfirm(action, note.trim(), action === 'suspendre' ? getDureeJours() : undefined);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${actionCfg?.color?.split(' ')[0]} bg-opacity-20`}>
              <ActionIcon className="w-4 h-4 text-gray-700 dark:text-gray-300" />
            </div>
            <h3 className="font-bold text-gray-900 dark:text-white text-sm">{actionCfg?.label}</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Infos signalement */}
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 mb-3 text-xs text-gray-600 dark:text-gray-400">
          <p>Conducteur : <span className="font-semibold text-gray-900 dark:text-white">{signalement.reported_prenom} {signalement.reported_nom}</span></p>
          <p className="mt-0.5">Motif : <span className="font-medium">{RAISON_LABELS[signalement.raison] || signalement.raison}</span></p>
        </div>

        {/* Description action */}
        <div className="flex items-start gap-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-3 mb-4">
          <Info className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-blue-700 dark:text-blue-300">{actionCfg?.description}</p>
        </div>

        {/* Durée suspension - visible uniquement pour l'action 'suspendre' */}
        {action === 'suspendre' && (
          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
              Durée de suspension
            </label>
            <select
              value={dureeSelect}
              onChange={e => setDureeSelect(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1A2E4A]"
            >
              <option value="3">3 jours</option>
              <option value="7">7 jours</option>
              <option value="15">15 jours</option>
              <option value="30">30 jours</option>
              <option value="custom">Durée personnalisée</option>
            </select>
            {dureeSelect === 'custom' && (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  value={customDays}
                  onChange={e => setCustomDays(e.target.value)}
                  placeholder="Nombre de jours"
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1A2E4A]"
                />
                <span className="text-sm text-gray-500 dark:text-gray-400">jours</span>
              </div>
            )}
          </div>
        )}

        <textarea
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="Note admin obligatoire (visible en interne uniquement)..."
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#1A2E4A] mb-4"
        />

        <div className="flex gap-2">
          <button onClick={onClose} disabled={loading}
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50">
            Annuler
          </button>
          <button onClick={submit} disabled={loading}
            className={`flex-1 px-3 py-2 ${actionCfg?.color} text-white rounded-xl text-sm font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5`}>
            {loading && <Loader className="w-3.5 h-3.5 animate-spin" />}
            Confirmer
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default ActionModal;
