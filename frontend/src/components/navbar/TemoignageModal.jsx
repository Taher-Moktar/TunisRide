import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Star } from 'lucide-react';
import api from '../../utils/axios';
import toast from 'react-hot-toast';

function TemoignageModal({ onClose }) {
  const [commentaire, setCommentaire] = useState('');
  const [note, setNote] = useState(5);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (commentaire.trim().length < 10) {
      toast.error('Le commentaire doit faire au moins 10 caractères.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/api/temoignages', { commentaire, note });
      toast.success('Temoignage soumis ! En attente de validation.');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la soumission.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
        className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Laisser un temoignage</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Votre note</label>
            <div className="flex items-center gap-1">
              {[1,2,3,4,5].map(i => (
                <button key={i} type="button" onClick={() => setNote(i)}>
                  <Star className={`w-7 h-7 transition-colors ${i <= note ? 'text-amber-400 fill-amber-400' : 'text-gray-300 hover:text-amber-300'}`} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Votre commentaire</label>
            <textarea
              value={commentaire}
              onChange={e => setCommentaire(e.target.value)}
              rows={4}
              placeholder="Partagez votre experience avec TunisRide..."
              className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894] resize-none"
            />
            <p className="text-xs text-gray-400 mt-1">{commentaire.length} / min. 10 caractères</p>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
              Annuler
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-lg text-sm font-bold transition-colors disabled:opacity-50">
              {loading ? 'Envoi...' : 'Soumettre'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

export default TemoignageModal;
