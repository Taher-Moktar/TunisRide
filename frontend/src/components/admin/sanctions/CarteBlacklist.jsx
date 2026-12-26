import { motion } from 'framer-motion';
import {
  User,
  Trash2,
  Phone,
  CreditCard,
  Calendar,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { API_URL } from '../../../config';

// Carte blacklist
function CarteBlacklist({ entry, onAction }) {
  const date = new Date(entry.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
      className="bg-white dark:bg-gray-800 rounded-xl border border-red-100 dark:border-red-900/30 shadow-sm p-4"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center flex-shrink-0">
            {entry.photo_profil
              ? <img src={`${API_URL}/uploads/${entry.photo_profil}`} alt="" className="w-11 h-11 rounded-full object-cover" />
              : <User className="w-5 h-5 text-red-500" />
            }
          </div>
          <div className="min-w-0">
            <p className="font-bold text-gray-900 dark:text-white text-sm truncate">{entry.prenom || '—'} {entry.nom || '—'}</p>
            {entry.email && <p className="text-xs text-gray-400 truncate">{entry.email}</p>}
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {entry.numero_cin && (
                <span className="inline-flex items-center gap-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-lg">
                  <CreditCard className="w-3 h-3" />{entry.numero_cin}
                </span>
              )}
              {entry.telephone && (
                <span className="inline-flex items-center gap-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-lg">
                  <Phone className="w-3 h-3" />{entry.telephone}
                </span>
              )}
            </div>
            {entry.raison && (
              <div className="mt-1.5 flex items-start gap-1">
                <AlertCircle className="w-3 h-3 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-red-600 dark:text-red-400 line-clamp-2">{entry.raison}</p>
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <span className="inline-flex items-center gap-1 text-xs text-gray-400">
            <Calendar className="w-3 h-3" />{date}
          </span>
          <button
            onClick={() => onAction(entry, 'blacklist')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500 hover:bg-green-600 text-white text-xs font-semibold transition-colors group"
          >
            <Trash2 className="w-3.5 h-3.5 group-hover:hidden" />
            <CheckCircle className="w-3.5 h-3.5 hidden group-hover:block" />
            <span className="group-hover:hidden">Blacklisté</span>
            <span className="hidden group-hover:inline">Retirer</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default CarteBlacklist;
