import { Link } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import {
  Car,
  Star,
  Plus,
  CheckCircle,
  Clock,
  XCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { API_URL } from '../../config';
import DevenirConducteurModal from './DevenirConducteurModal';

export default function ProfilConducteurTab({ conducteur, evaluations, fetchProfile, setShowDevenirConducteur, showDevenirConducteur }) {
  return (
    <div>
      {conducteur ? (
        conducteur.statut_verification === 'refusé' ? (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-8 text-center">
            <XCircle className="w-14 h-14 text-red-400 mx-auto mb-4" />
            <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-2">Votre demande a été refusée</h3>
            {conducteur.refus_raison && (
              <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-3 mb-6">
                {conducteur.refus_raison}
              </p>
            )}
            <button onClick={() => setShowDevenirConducteur(true)}
              className="px-6 py-3 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-xl font-semibold text-sm transition-colors">
              Soumettre une nouvelle demande
            </button>
          </div>
        ) : (
        <><div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
          <h2 className="font-bold text-gray-900 dark:text-white mb-5">Informations conducteur</h2>
          <div className="flex items-center gap-3 mb-5 p-3 rounded-xl"
            style={{ background: conducteur.statut_verification === 'vérifié' ? '#00B89415' : '#f39c1215' }}>
            {conducteur.statut_verification === 'vérifié' ? <CheckCircle className="text-[#00B894] w-5 h-5" /> :
             conducteur.statut_verification === 'en_attente' ? <Clock className="text-amber-500 w-5 h-5" /> :
             <XCircle className="text-red-500 w-5 h-5" />}
            <p className="font-semibold text-gray-900 dark:text-white text-sm">
              {conducteur.statut_verification === 'vérifié' ? 'Conducteur verifie' :
               conducteur.statut_verification === 'en_attente' ? 'Verification en cours (24-48h)' : 'Demande refusee'}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-[#00B894]">{parseFloat(conducteur.note_moyenne || 0).toFixed(1)}</p>
              <p className="text-xs text-gray-400">Note</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-[#1A2E4A] dark:text-white">{conducteur.nombre_trajets_effectues}</p>
              <p className="text-xs text-gray-400">Trajets</p>
            </div>
          </div>
          {conducteur.statut_verification === 'vérifié' && (
            <Link to="/trajets" className="flex items-center justify-center gap-2 w-full py-3 bg-[#00B894] hover:bg-[#00a382] text-white rounded-xl font-semibold text-sm transition-colors">
              <Plus className="w-4 h-4" /> Proposer un trajet
            </Link>
          )}
        </div>
        {evaluations && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 mt-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-900 dark:text-white">Mes evaluations</h2>
              <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">
                {evaluations.stats?.total || 0} avis
              </span>
            </div>
            <div className="flex items-center gap-3 mb-5 p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
              <div className="text-center">
                <p className="text-3xl font-bold text-[#00B894]">
                  {parseFloat(evaluations.stats?.note_moyenne || 0).toFixed(1)}
                </p>
                <div className="flex items-center gap-0.5 mt-1">
                  {[1,2,3,4,5].map(i => (
                    <Star key={i} className={`w-4 h-4 ${i <= Math.round(evaluations.stats?.note_moyenne || 0) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                  ))}
                </div>
              </div>
              <div className="flex-1 ml-4 space-y-1">
                {[5,4,3,2,1].map(n => {
                  const count = evaluations.stats?.[['','une_etoile','deux_etoiles','trois_etoiles','quatre_etoiles','cinq_etoiles'][n]] || 0;
                  const total = evaluations.stats?.total || 1;
                  return (
                    <div key={n} className="flex items-center gap-2">
                      <span className="text-xs text-gray-400 w-3">{n}</span>
                      <div className="flex-1 bg-gray-200 dark:bg-gray-600 rounded-full h-1.5">
                        <div className="bg-amber-400 h-1.5 rounded-full" style={{ width: `${(count / total) * 100}%` }} />
                      </div>
                      <span className="text-xs text-gray-400 w-3">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            {evaluations.evaluations?.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">Aucune evaluation pour le moment.</p>
            ) : (
              <div className="space-y-3">
                {evaluations.evaluations.map((ev, i) => (
                  <div key={i} className="border-b border-gray-100 dark:border-gray-700 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-7 h-7 rounded-full bg-[#1A2E4A] flex items-center justify-center flex-shrink-0">
                        {ev.evaluateur_photo ? (
                          <img src={`${API_URL}/uploads/profiles/${ev.evaluateur_photo}`} alt="" className="w-7 h-7 rounded-full object-cover" />
                        ) : (
                          <span className="text-white text-xs font-bold">{ev.evaluateur_prenom?.[0]}{ev.evaluateur_nom?.[0]}</span>
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-gray-900 dark:text-white">{ev.evaluateur_prenom} {ev.evaluateur_nom}</p>
                        <div className="flex items-center gap-1">
                          {[1,2,3,4,5].map(i => (
                            <Star key={i} className={`w-3 h-3 ${i <= ev.note ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                          ))}
                        </div>
                      </div>
                      <span className="text-xs text-gray-400">{new Date(ev.created_at).toLocaleDateString('fr-FR')}</span>
                    </div>
                    {ev.commentaire && <p className="text-xs text-gray-600 dark:text-gray-300 ml-9">{ev.commentaire}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        </>
        ))
       : (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-8 text-center">
          <Car className="w-14 h-14 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-2">Devenir conducteur</h3>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">Proposez vos trajets et gagnez de l'argent en rendant service.</p>
          <button onClick={() => setShowDevenirConducteur(true)}
            className="px-6 py-3 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-xl font-semibold text-sm transition-colors">
            Soumettre ma demande
          </button>
        </div>
      )}
      <AnimatePresence>
        {showDevenirConducteur && (
          <DevenirConducteurModal
            onClose={() => setShowDevenirConducteur(false)}
            onSuccess={() => { setShowDevenirConducteur(false); fetchProfile(); toast.success('Demande soumise !'); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
