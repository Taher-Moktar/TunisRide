import { Check, CheckCheck } from 'lucide-react';
import Avatar from './Avatar';

function MessageBubble({ msg, isMe }) {
  return (
    <div className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'} mb-2`}>
      {!isMe && (
        <Avatar user={{ prenom: msg.prenom, photo_profil: msg.photo_profil }} size="sm" />
      )}
      <div className={`max-w-[70%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
        <div className={`px-3.5 py-2 rounded-2xl text-sm ${
          isMe
            ? 'bg-[#00B894] text-white rounded-br-sm'
            : 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-sm shadow-sm border border-gray-100 dark:border-gray-600'
        }`}>
          {msg.contenu}
        </div>
        <div className={`flex items-center gap-1 mt-0.5 px-1 ${isMe ? 'flex-row-reverse' : ''}`}>
          <span className="text-xs text-gray-400">
            {new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          </span>
          {isMe && (
            msg.lu
              ? <CheckCheck className="w-3 h-3 text-[#00B894]" />
              : <Check className="w-3 h-3 text-gray-400" />
          )}
        </div>
      </div>
    </div>
  );
}

export default MessageBubble;
