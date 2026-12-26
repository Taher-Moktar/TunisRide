import { motion } from 'framer-motion';
import {
  Clock,
  Star,
  Phone,
  CheckCircle,
  XCircle,
  MessageSquare
} from 'lucide-react';
import Avatar from './Avatar';

function PassagerCard({ passager, trajet, onAccepter, onRefuser, onChat, loading }) {
  const statutConfig = {
    'en_attente': { label: 'En attente', icon: Clock, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20', dot: 'bg-amber-400' },
    'confirmé':   { label: 'Confirmé',  icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20', dot: 'bg-green-400' },
  };
  const sc = statutConfig[passager.statut] || statutConfig['confirmé'];
  const StatusIcon = sc.icon;

  const whatsappLink = passager.telephone
    ? `https://wa.me/${passager.telephone.replace(/\D/g, '')}?text=Bonjour%20${encodeURIComponent(passager.prenom)}%20!`
    : null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden"
    >
      <div className={`px-4 py-3 ${sc.bg} border-b border-gray-100 dark:border-gray-700`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${sc.dot} animate-pulse`} />
            <StatusIcon className={`w-3.5 h-3.5 ${sc.color}`} />
            <span className={`text-xs font-bold ${sc.color}`}>{sc.label}</span>
          </div>
          {passager.note_moyenne && (
            <div className="flex items-center gap-1">
              <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
              <span className="text-xs font-bold text-gray-700 dark:text-gray-300">{parseFloat(passager.note_moyenne).toFixed(1)}</span>
            </div>
          )}
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <Avatar user={passager} />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-gray-900 dark:text-white">{passager.prenom} {passager.nom}</p>
            {passager.telephone && (
              <a href={`tel:${passager.telephone}`} className="text-sm text-[#00B894] hover:underline flex items-center gap-1 mt-0.5">
                <Phone className="w-3 h-3" /> {passager.telephone}
              </a>
            )}
          </div>
        </div>

        {/* Actions */}
        {passager.statut === 'en_attente' ? (
          <div className="flex gap-2 mt-3">
            <button
              onClick={() => onRefuser(passager.reservation_id)}
              disabled={loading}
              className="flex-1 py-2 border border-red-200 dark:border-red-700 text-red-600 dark:text-red-400 rounded-xl text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" /> Refuser
            </button>
            <button
              onClick={() => onAccepter(passager.reservation_id)}
              disabled={loading}
              className="flex-1 py-2 bg-[#00B894] hover:bg-[#00a382] text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <CheckCircle className="w-4 h-4" /> Accepter
            </button>
          </div>
        ) : (
          <div className="flex gap-2 mt-3">
            {passager.telephone && (
              <a
                href={`tel:${passager.telephone}`}
                className="flex-1 py-2 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center justify-center gap-1"
              >
                <Phone className="w-3.5 h-3.5" /> Appeler
              </a>
            )}
            {whatsappLink && (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2 bg-[#25D366] text-white rounded-xl text-xs font-semibold hover:bg-[#1ebe5a] transition-colors flex items-center justify-center gap-1"
              >
                WhatsApp
              </a>
            )}
            <button
              onClick={() => onChat(passager)}
              className="flex-1 py-2 border border-[#00B894]/30 text-[#00B894] rounded-xl text-xs font-semibold hover:bg-[#00B894]/10 transition-colors flex items-center justify-center gap-1"
            >
              <MessageSquare className="w-3.5 h-3.5" /> Chat
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default PassagerCard;
