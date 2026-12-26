import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Trash2, X } from 'lucide-react';
import Avatar from './Avatar';

function formatTime(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;
  if (diff < 60000) return 'à l\'instant';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}min`;
  if (diff < 86400000) return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  if (diff < 604800000) return date.toLocaleDateString('fr-FR', { weekday: 'short' });
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

function ConversationItem({ conv, active, onClick, onDelete }) {
  const [confirm, setConfirm] = React.useState(false);

  const handleDelete = (e) => {
    e.stopPropagation();
    if (confirm) {
      onDelete(conv.id);
    } else {
      setConfirm(true);
      setTimeout(() => setConfirm(false), 3000);
    }
  };

  return (
    <motion.div
      whileHover={{ backgroundColor: 'rgba(0,184,148,0.05)' }}
      onClick={() => onClick(conv)}
      className={`relative flex items-center gap-3 px-4 py-3 cursor-pointer border-b border-gray-100 dark:border-gray-700 transition-colors group ${
        active ? 'bg-[#00B894]/10 border-l-2 border-l-[#00B894]' : ''
      }`}
    >
      <div className="relative">
        <Avatar user={{ prenom: conv.prenom, nom: conv.nom, photo_profil: conv.photo_profil }} size="md" />
        {conv.non_lus > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
            {conv.non_lus > 9 ? '9+' : conv.non_lus}
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className={`text-sm font-semibold truncate ${conv.non_lus > 0 ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-200'}`}>
            {conv.prenom} {conv.nom}
          </span>
          <span className="text-xs text-gray-400 flex-shrink-0 ml-2">{formatTime(conv.dernier_message_at)}</span>
        </div>
        {conv.ville_depart && conv.ville_arrivee && (
          <div className="flex items-center gap-1 mt-0.5">
            <MapPin className="w-3 h-3 text-[#00B894] flex-shrink-0" />
            <span className="text-xs text-[#00B894] truncate">{conv.ville_depart} → {conv.ville_arrivee}</span>
          </div>
        )}
        <p className={`text-xs truncate mt-0.5 ${conv.non_lus > 0 ? 'text-gray-700 dark:text-gray-300 font-medium' : 'text-gray-400'}`}>
          {conv.dernier_message || 'Démarrez la conversation...'}
        </p>
      </div>
      <button
        onClick={handleDelete}
        className={`flex-shrink-0 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-all ${
          confirm
            ? 'bg-red-500 text-white opacity-100'
            : 'text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20'
        }`}
        title={confirm ? 'Confirmer suppression' : 'Supprimer conversation'}
      >
        {confirm ? <X className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
      </button>
    </motion.div>
  );
}

export default ConversationItem;
