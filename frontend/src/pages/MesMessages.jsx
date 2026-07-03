import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Search, ArrowLeft, Send, Check, CheckCheck, MapPin, Clock, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useMessages } from '../context/MessageContext';
import api from '../utils/axios';
import toast from 'react-hot-toast';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function Avatar({ user, size = 'md' }) {
  const sizes = { sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-12 h-12 text-base' };
  if (user?.photo_profil) {
    return (
      <img
        src={`${API_URL}/uploads/profiles/${user.photo_profil}`}
        alt={user.prenom}
        className={`${sizes[size]} rounded-full object-cover flex-shrink-0`}
      />
    );
  }
  return (
    <div className={`${sizes[size]} rounded-full bg-[#00B894] flex items-center justify-center text-white font-bold flex-shrink-0`}>
      {user?.prenom?.[0]?.toUpperCase() || '?'}
    </div>
  );
}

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

function ChatView({ conv, onBack, currentUser }) {
  const { socket } = useSocket();
  const { fetchUnreadCount } = useMessages();
  const [messages, setMessages] = useState([]);
  const [interlocuteur, setInterlocuteur] = useState(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalMessages, setTotalMessages] = useState(0);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef(null);
  const typingTimer = useRef(null);
  const LIMIT = 50;

  useEffect(() => {
    if (!conv) return;
    loadMessages();
    if (socket) {
      socket.emit('join_conversation', conv.id);
      socket.on('nouveau_message', handleNewMessage);
      socket.on('user_typing', handleTyping);
      socket.on('user_stop_typing', handleStopTyping);
    }
    return () => {
      if (socket) {
        socket.emit('leave_conversation', conv.id);
        socket.off('nouveau_message', handleNewMessage);
        socket.off('user_typing', handleTyping);
        socket.off('user_stop_typing', handleStopTyping);
      }
    };
  }, [conv?.id, socket]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const handleNewMessage = useCallback((data) => {
    if (data.conversation_id === conv.id) {
      setMessages(prev => {
        if (prev.find(m => m.id === data.message.id)) return prev;
        return [...prev, data.message];
      });
      markRead();
    }
  }, [conv?.id]);

  const handleTyping = useCallback((data) => {
    if (data.conversation_id === conv.id) setTyping(true);
  }, [conv?.id]);

  const handleStopTyping = useCallback((data) => {
    if (data.conversation_id === conv.id) setTyping(false);
  }, [conv?.id]);

  const loadMessages = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/api/messages/${conv.id}?limit=${LIMIT}&offset=0`);
      setMessages(data.messages || []);
      setTotalMessages(data.total || 0);
      setInterlocuteur(data.interlocuteur);
      markRead();
    } catch (e) {}
    setLoading(false);
  };

  const loadMore = async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const { data } = await api.get(`/api/messages/${conv.id}?limit=${LIMIT}&offset=${messages.length}`);
      setMessages(prev => [...(data.messages || []), ...prev]);
      setTotalMessages(data.total || 0);
    } catch (e) {}
    setLoadingMore(false);
  };

  const markRead = async () => {
    try {
      await api.put(`/api/messages/${conv.id}/lu`);
      fetchUnreadCount();
    } catch (e) {}
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (socket) {
      socket.emit('typing', { conversation_id: conv.id, user_id: currentUser.id });
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => {
        socket.emit('stop_typing', { conversation_id: conv.id });
      }, 1500);
    }
  };

  const sendMsg = async (e) => {
    e?.preventDefault();
    if (!input.trim() || sending) return;
    setSending(true);
    if (socket) socket.emit('stop_typing', { conversation_id: conv.id });
    try {
      await api.post(`/api/messages/${conv.id}`, { contenu: input.trim() });
      setInput('');
    } catch (e) {}
    setSending(false);
  };

  const interlocuteurInfo = interlocuteur || {
    prenom: conv.prenom,
    nom: conv.nom,
    photo_profil: conv.photo_profil
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
        <button onClick={onBack} className="md:hidden p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </button>
        <Avatar user={interlocuteurInfo} size="md" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 dark:text-white text-sm">
            {interlocuteurInfo.prenom} {interlocuteurInfo.nom}
          </p>
          {conv.ville_depart && (
            <p className="text-xs text-[#00B894] flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {conv.ville_depart} → {conv.ville_arrivee}
            </p>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 bg-gray-50 dark:bg-gray-900">
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-2 border-[#00B894] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <MessageSquare className="w-12 h-12 text-gray-300 mb-3" />
            <p className="text-sm text-gray-400">Aucun message. Dites bonjour !</p>
          </div>
        ) : (
          <>
            {messages.length < totalMessages && (
              <div className="flex justify-center mb-4">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="text-xs text-[#00B894] hover:underline disabled:opacity-50 flex items-center gap-1.5 py-1.5 px-3 bg-white dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700 shadow-sm"
                >
                  {loadingMore && <span className="w-3 h-3 border border-[#00B894] border-t-transparent rounded-full animate-spin" />}
                  {loadingMore ? 'Chargement...' : `Charger les messages précédents (${totalMessages - messages.length})`}
                </button>
              </div>
            )}
            {messages.map(msg => (
              <MessageBubble key={msg.id} msg={msg} isMe={msg.sender_id === currentUser.id} />
            ))}
          </>
        )}
        {typing && (
          <div className="flex items-center gap-2 mb-2">
            <Avatar user={interlocuteurInfo} size="sm" />
            <div className="bg-white dark:bg-gray-700 border border-gray-100 dark:border-gray-600 rounded-2xl rounded-bl-sm px-4 py-2.5 shadow-sm">
              <div className="flex gap-1 items-center h-4">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMsg} className="flex items-center gap-2 px-4 py-3 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 flex-shrink-0">
        <input
          type="text"
          value={input}
          onChange={handleInputChange}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMsg(e)}
          placeholder="Écrire un message..."
          className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-full px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#00B894] transition-all"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="w-9 h-9 bg-[#00B894] text-white rounded-full flex items-center justify-center disabled:opacity-40 hover:bg-[#00a382] transition-colors flex-shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

export default function MesMessages() {
  const { user } = useAuth();
  const { fetchUnreadCount } = useMessages();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeConv, setActiveConv] = useState(null);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/messages/conversations');
      setConversations(data.conversations || []);
    } catch (e) {}
    setLoading(false);
  };

  const handleSelectConv = (conv) => {
    setActiveConv(conv);
    // Mettre à jour les non-lus localement
    setConversations(prev =>
      prev.map(c => c.id === conv.id ? { ...c, non_lus: 0 } : c)
    );
    fetchUnreadCount();
  };

  const handleBack = () => setActiveConv(null);

  const handleDeleteConv = async (convId) => {
    try {
      await api.delete(`/api/messages/${convId}`);
      setConversations(prev => prev.filter(c => c.id !== convId));
      if (activeConv?.id === convId) setActiveConv(null);
      fetchUnreadCount();
    } catch (e) {
      toast.error('Erreur suppression.');
    }
  };

  const filtered = conversations.filter(c =>
    `${c.prenom} ${c.nom}`.toLowerCase().includes(search.toLowerCase()) ||
    c.ville_depart?.toLowerCase().includes(search.toLowerCase()) ||
    c.ville_arrivee?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 h-[calc(100vh-4rem)]">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden h-full flex border border-gray-200 dark:border-gray-700">

        {/* Liste conversations */}
        <div className={`w-full md:w-80 flex-shrink-0 flex flex-col border-r border-gray-200 dark:border-gray-700 ${activeConv ? 'hidden md:flex' : 'flex'}`}>
          {/* Header */}
          <div className="px-4 py-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
            <h1 className="font-bold text-lg text-gray-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#00B894]" />
              Messages
            </h1>
            <div className="mt-3 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="w-full pl-9 pr-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-sm text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-[#00B894]"
              />
            </div>
          </div>

          {/* Liste */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-12">
                <div className="w-6 h-6 border-2 border-[#00B894] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-center px-4">
                <MessageSquare className="w-10 h-10 text-gray-300 mb-2" />
                <p className="text-sm text-gray-400">
                  {search ? 'Aucun résultat' : 'Aucune conversation'}
                </p>
                <p className="text-xs text-gray-300 mt-1">
                  Commencez depuis une réservation ou un profil conducteur
                </p>
              </div>
            ) : (
              filtered.map(conv => (
                <ConversationItem
                  key={conv.id}
                  conv={conv}
                  active={activeConv?.id === conv.id}
                  onClick={handleSelectConv}
                  onDelete={handleDeleteConv}
                />
              ))
            )}
          </div>
        </div>

        {/* Zone de chat */}
        <div className={`flex-1 flex flex-col ${!activeConv ? 'hidden md:flex' : 'flex'}`}>
          {activeConv ? (
            <ChatView conv={activeConv} onBack={handleBack} currentUser={user} />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center px-8">
              <div className="w-16 h-16 bg-[#00B894]/10 rounded-full flex items-center justify-center mb-4">
                <MessageSquare className="w-8 h-8 text-[#00B894]" />
              </div>
              <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-200 mb-2">
                Sélectionnez une conversation
              </h2>
              <p className="text-sm text-gray-400">
                Choisissez une conversation dans la liste pour commencer à chatter
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
