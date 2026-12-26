import { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/axios';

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

export default EvaluationModal;
