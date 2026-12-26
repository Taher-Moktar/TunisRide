import { motion } from 'framer-motion';
import { Ban, Clock, ShieldCheck } from 'lucide-react';
import { API_URL } from '../../../config';
import Countdown from './Countdown';

// Carte utilisateur suspendu/bloqué
function CarteUser({ user, onAction }) {
  const isSuspendu = user.statut === 'suspendu';
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -16 }}
      className={`bg-white dark:bg-gray-800 rounded-xl border p-4 flex items-center gap-4 ${
        isSuspendu ? 'border-amber-200 dark:border-amber-800/50' : 'border-red-200 dark:border-red-800/50'
      }`}
    >
      <div className="relative flex-shrink-0">
        {user.photo_profil
          ? <img src={`${API_URL}/uploads/profiles/${user.photo_profil}`} alt="" className={`w-11 h-11 rounded-full object-cover ${!isSuspendu ? 'grayscale' : ''}`} />
          : <div className={`w-11 h-11 rounded-full flex items-center justify-center ${isSuspendu ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
              {isSuspendu ? <Clock className="w-5 h-5 text-amber-600" /> : <Ban className="w-5 h-5 text-red-600" />}
            </div>
        }
        <span className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-gray-800 ${isSuspendu ? 'bg-amber-500' : 'bg-red-600'}`} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 dark:text-white truncate text-sm">{user.prenom} {user.nom}</p>
        <p className="text-xs text-gray-400 truncate">{user.email}</p>
        {user.suspension_raison && <p className="text-xs text-amber-600 dark:text-amber-400 truncate mt-0.5">{user.suspension_raison}</p>}
      </div>

      {isSuspendu && user.suspension_fin && (
        <div className="text-right flex-shrink-0 hidden sm:block">
          <p className="text-xs text-gray-400 mb-0.5">Reste</p>
          <Countdown fin={user.suspension_fin} />
          <p className="text-xs text-gray-400 mt-0.5">
            {new Date(user.suspension_fin).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
          </p>
        </div>
      )}

      <button
        onClick={() => onAction(user, isSuspendu ? 'lever' : 'debloquer')}
        className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
          isSuspendu
            ? 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/20 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-700'
            : 'bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40 text-green-700 dark:text-green-400 border-green-200 dark:border-green-700'
        }`}
      >
        {isSuspendu ? <><Clock className="w-3.5 h-3.5" /> Lever</> : <><ShieldCheck className="w-3.5 h-3.5" /> Débloquer</>}
      </button>
    </motion.div>
  );
}

export default CarteUser;
