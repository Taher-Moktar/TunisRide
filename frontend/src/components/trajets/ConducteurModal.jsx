import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../utils/axios';
import { Star, X } from 'lucide-react';
import { API_URL } from '../../config';

function ConducteurModal({ conducteurId, onClose, onReserver }) {
  const [profil, setProfil] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/api/users/${conducteurId}/profil-public`),
      api.get(`/api/evaluations/conducteur/${conducteurId}`)
    ]).then(([rp, re]) => {
      setProfil(rp.data);
      setEvaluations(re.data.evaluations?.slice(0, 3) || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [conducteurId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={e => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-gray-900 dark:text-white">Profil conducteur</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        {loading ? (
          <div className="text-center py-8 text-gray-400 text-sm">Chargement...</div>
        ) : profil ? (
          <>
            <div className="flex items-center gap-4 mb-5">
              {profil.photo_profil ? (
                <img src={`${API_URL}/uploads/profiles/${profil.photo_profil}`} alt=""
                  className="w-16 h-16 rounded-full object-cover border-2 border-[#00B894]" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#1A2E4A] flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-xl">{profil.prenom?.[0]}{profil.nom?.[0]}</span>
                </div>
              )}
              <div>
                <p className="font-bold text-gray-900 dark:text-white text-lg">{profil.prenom} {profil.nom}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  {[1,2,3,4,5].map(i => (
                    <Star key={i} className={`w-4 h-4 ${i <= Math.round(profil.note_moyenne || 0) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                  ))}
                  <span className="text-sm text-gray-500 ml-1">{parseFloat(profil.note_moyenne || 0).toFixed(1)}</span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">{profil.nombre_trajets_effectues || 0} trajet{(profil.nombre_trajets_effectues || 0) > 1 ? 's' : ''} effectue{(profil.nombre_trajets_effectues || 0) > 1 ? 's' : ''}</p>
              </div>
            </div>
            {evaluations.length > 0 ? (
              <div>
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-3">Derniers avis</p>
                <div className="space-y-3">
                  {evaluations.map((ev, i) => (
                    <div key={i} className="border-b border-gray-100 dark:border-gray-700 pb-3 last:border-0 last:pb-0">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-6 h-6 rounded-full bg-[#1A2E4A] flex items-center justify-center flex-shrink-0">
                          {ev.evaluateur_photo ? (
                            <img src={`${API_URL}/uploads/profiles/${ev.evaluateur_photo}`} alt="" className="w-6 h-6 rounded-full object-cover" />
                          ) : (
                            <span className="text-white text-xs font-bold">{ev.evaluateur_prenom?.[0]}{ev.evaluateur_nom?.[0]}</span>
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-xs font-semibold text-gray-900 dark:text-white">{ev.evaluateur_prenom} {ev.evaluateur_nom}</p>
                          <div className="flex items-center gap-0.5">
                            {[1,2,3,4,5].map(j => (
                              <Star key={j} className={`w-3 h-3 ${j <= ev.note ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                            ))}
                          </div>
                        </div>
                        <span className="text-xs text-gray-400">{new Date(ev.created_at).toLocaleDateString('fr-FR')}</span>
                      </div>
                      {ev.commentaire && <p className="text-xs text-gray-600 dark:text-gray-300 ml-8">{ev.commentaire}</p>}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-2">Aucun avis pour le moment.</p>
            )}
            {onReserver && (
              <button
                onClick={onReserver}
                className="mt-5 w-full py-2.5 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-lg text-sm font-semibold transition-colors"
              >
                Réserver ce trajet
              </button>
            )}
          </>
        ) : (
          <p className="text-sm text-gray-400 text-center py-8">Profil introuvable.</p>
        )}
      </motion.div>
    </div>
  );
}

export default ConducteurModal;
