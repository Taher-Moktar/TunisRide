import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Minus, Send, MessageSquare, Check, CheckCheck } from 'lucide-react';
import { useMessages } from '../context/MessageContext';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import api from '../utils/axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function Avatar({ user, size = 'sm' }) {
  const sz = size === 'sm' ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm';
  if (user?.photo_profil) {
    return (
      <img
        src={`${API_URL}/uploads/profiles/${user.photo_profil}`}
        alt={user.prenom || '?'}
        className={`${sz} rounded-full object-cover flex-shrink-0`}
      />
    );
  }
  return (
    <div className={`${sz} rounded-full bg-[#00B894] flex items-center justify-center text-white font-bold flex-shrink-0`}>
      {user?.prenom?.[0]?.toUpperCase() || '?'}
    </div>
  );
}

export default function ChatPopup() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const {
    popupOpen,
    popupMinimized,
    setPopupMinimized,
    activeConversationId,
    activeInterlocuteur,
    closeChat,
    fetchUnreadCount
  } = useMessages();

  const [messages, setMessages] = useState([]);
  const [interlocuteur, setInterlocuteur] = useState(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalMessages, setTotalMessages] = useState(0);
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);
  const topRef = useRef(null);
  const typingTimer = useRef(null);
  const convIdRef = useRef(null); // tracker ID courant pour les closures
  const LIMIT = 50;

  // Charger messages quand conversation change
  useEffect(() => {
    if (!popupOpen || !activeConversationId) {
      setMessages([]);
      setInterlocuteur(null);
      return;
    }
    convIdRef.current = activeConversationId;
    loadMessages(activeConversationId);
  }, [popupOpen, activeConversationId]); // eslint-disable-line

  // Socket.io — s'abonner à la conversation
  useEffect(() => {
    if (!socket || !activeConversationId) return;

    const convId = activeConversationId;
    socket.emit('join_conversation', convId);
    console.log('[ChatPopup] join_conversation', convId, '| socket connecté:', socket.connected);

    const onNewMsg = (data) => {
      console.log('[ChatPopup] nouveau_message reçu:', data);
      // Comparer en tant que nombre
      if (parseInt(data.conversation_id) === parseInt(convId)) {
        setMessages(prev => {
          // Éviter doublons
          if (prev.find(m => m.id === data.message.id)) return prev;
          // Si c'est notre propre message, remplacer le message optimiste
          const optimisticIdx = prev.findIndex(m => m._optimistic && m.sender_id === data.message.sender_id);
          if (optimisticIdx !== -1) {
            const next = [...prev];
            next[optimisticIdx] = data.message;
            return next;
          }
          return [...prev, data.message];
        });
        markRead(convId);
      }
    };

    const onMsgLus = (data) => {
      if (parseInt(data.conversation_id) === parseInt(convId)) {
        setMessages(prev => prev.map(m =>
          m.sender_id === user?.id ? { ...m, lu: true } : m
        ));
      }
    };

    const onTyping = (data) => {
      if (parseInt(data.conversation_id) === parseInt(convId)) setTyping(true);
    };
    const onStopTyping = (data) => {
      if (parseInt(data.conversation_id) === parseInt(convId)) setTyping(false);
    };

    socket.on('nouveau_message', onNewMsg);
    socket.on('messages_lus', onMsgLus);
    socket.on('user_typing', onTyping);
    socket.on('user_stop_typing', onStopTyping);

    return () => {
      socket.emit('leave_conversation', convId);
      socket.off('nouveau_message', onNewMsg);
      socket.off('messages_lus', onMsgLus);
      socket.off('user_typing', onTyping);
      socket.off('user_stop_typing', onStopTyping);
    };
  }, [socket, activeConversationId]); // eslint-disable-line

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const loadMessages = async (convId) => {
    setLoading(true);
    setError(null);
    setMessages([]);
    setTotalMessages(0);
    try {
      console.log('[ChatPopup] Chargement messages conversation:', convId);
      const { data } = await api.get(`/api/messages/${convId}?limit=${LIMIT}&offset=0`);
      console.log('[ChatPopup] Messages reçus:', data.messages?.length, '/ total:', data.total);
      setMessages(data.messages || []);
      setTotalMessages(data.total || 0);
      setInterlocuteur(data.interlocuteur || null);
      markRead(convId);
    } catch (e) {
      console.error('[ChatPopup] Erreur chargement messages:', e.response?.data || e.message);
      setError('Impossible de charger les messages');
    }
    setLoading(false);
  };

  const loadMore = async () => {
    if (loadingMore || !activeConversationId) return;
    setLoadingMore(true);
    try {
      const { data } = await api.get(`/api/messages/${activeConversationId}?limit=${LIMIT}&offset=${messages.length}`);
      setMessages(prev => [...(data.messages || []), ...prev]);
      setTotalMessages(data.total || 0);
    } catch (e) {
      console.error('[ChatPopup] Erreur loadMore:', e.message);
    }
    setLoadingMore(false);
  };

  const markRead = async (convId) => {
    try {
      await api.put(`/api/messages/${convId}/lu`);
      fetchUnreadCount();
    } catch (e) { /* silencieux */ }
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (socket && activeConversationId) {
      socket.emit('typing', { conversation_id: activeConversationId, user_id: user?.id });
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => {
        socket.emit('stop_typing', { conversation_id: activeConversationId });
      }, 1500);
    }
  };

  const sendMsg = async (e) => {
    e?.preventDefault();
    if (!input.trim() || sending || !activeConversationId) return;

    const contenu = input.trim();
    setInput('');
    setSending(true);

    if (socket) socket.emit('stop_typing', { conversation_id: activeConversationId });

    // Optimistic update
    const tempMsg = {
      id: `temp_${Date.now()}`,
      conversation_id: activeConversationId,
      sender_id: user?.id,
      contenu,
      lu: false,
      created_at: new Date().toISOString(),
      prenom: user?.prenom,
      nom: user?.nom,
      photo_profil: user?.photo_profil,
      _optimistic: true
    };
    setMessages(prev => [...prev, tempMsg]);

    try {
      const { data } = await api.post(`/api/messages/${activeConversationId}`, { contenu });
      console.log('[ChatPopup] Message envoyé:', data.message?.id);
      // Remplacer le message optimiste par le vrai
      setMessages(prev => prev.map(m => m._optimistic ? data.message : m));
    } catch (e) {
      console.error('[ChatPopup] Erreur envoi:', e.response?.data || e.message);
      // Supprimer le message optimiste en cas d'erreur
      setMessages(prev => prev.filter(m => !m._optimistic));
      setInput(contenu); // Remettre le texte
    }
    setSending(false);
  };

  const interlocuteurInfo = interlocuteur || activeInterlocuteur;

  if (!popupOpen || !user) return null;

  return (
    <AnimatePresence>
      <motion.div
        key="chat-popup"
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="fixed bottom-6 right-6 z-[100] shadow-2xl"
        style={{ width: popupMinimized ? 'auto' : '340px' }}
      >
        {popupMinimized ? (
          /* Mode réduit */
          <button
            onClick={() => setPopupMinimized(false)}
            className="flex items-center gap-2 bg-[#1A2E4A] text-white px-4 py-2.5 rounded-full shadow-lg hover:bg-[#243d5e] transition-colors"
          >
            <MessageSquare className="w-4 h-4 text-[#00B894]" />
            <span className="text-sm font-medium">
              {interlocuteurInfo?.prenom || 'Chat'}
            </span>
            <div className="w-2 h-2 bg-[#00B894] rounded-full animate-pulse" />
          </button>
        ) : (
          /* Mode plein */
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden flex flex-col border border-gray-200 dark:border-gray-700"
            style={{ height: '460px' }}
          >
            {/* Header */}
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-[#1A2E4A] flex-shrink-0">
              <Avatar user={interlocuteurInfo} size="sm" />
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-semibold truncate">
                  {interlocuteurInfo
                    ? `${interlocuteurInfo.prenom || ''} ${interlocuteurInfo.nom || ''}`
                    : 'Conversation'}
                </p>
                {socket?.connected
                  ? <p className="text-[#00B894] text-xs">● En ligne</p>
                  : <p className="text-gray-400 text-xs">Connexion...</p>
                }
              </div>
              <button
                onClick={() => setPopupMinimized(true)}
                className="p-1 text-gray-300 hover:text-white transition-colors"
                title="Réduire"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                onClick={closeChat}
                className="p-1 text-gray-300 hover:text-white transition-colors"
                title="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-3 py-3 bg-gray-50 dark:bg-gray-900">
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="w-5 h-5 border-2 border-[#00B894] border-t-transparent rounded-full animate-spin" />
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <p className="text-xs text-red-400">{error}</p>
                  <button
                    onClick={() => loadMessages(activeConversationId)}
                    className="mt-2 text-xs text-[#00B894] hover:underline"
                  >
                    Réessayer
                  </button>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <MessageSquare className="w-8 h-8 text-gray-300 mb-2" />
                  <p className="text-xs text-gray-400">Dites bonjour !</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {/* Bouton charger plus */}
                  {messages.length < totalMessages && (
                    <div className="flex justify-center mb-2">
                      <button
                        onClick={loadMore}
                        disabled={loadingMore}
                        className="text-xs text-[#00B894] hover:underline disabled:opacity-50 flex items-center gap-1"
                      >
                        {loadingMore
                          ? <span className="w-3 h-3 border border-[#00B894] border-t-transparent rounded-full animate-spin inline-block" />
                          : null}
                        {loadingMore ? 'Chargement...' : `Charger les messages précédents (${totalMessages - messages.length})`}
                      </button>
                    </div>
                  )}
                  <div ref={topRef} />
                  {messages.map((msg) => {
                    const isMe = msg.sender_id === user.id;
                    return (
                      <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] px-3 py-1.5 rounded-2xl text-sm ${
                          isMe
                            ? 'bg-[#00B894] text-white rounded-br-sm'
                            : 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-sm shadow-sm border border-gray-100 dark:border-gray-600'
                        } ${msg._optimistic ? 'opacity-70' : ''}`}>
                          <p style={{ wordBreak: 'break-word' }}>{msg.contenu}</p>
                          <div className={`flex items-center gap-1 mt-0.5 ${isMe ? 'justify-end' : ''}`}>
                            <span className={`text-xs ${isMe ? 'text-white/70' : 'text-gray-400'}`}>
                              {new Date(msg.created_at).toLocaleTimeString('fr-FR', {
                                hour: '2-digit', minute: '2-digit'
                              })}
                            </span>
                            {isMe && (
                              msg.lu
                                ? <CheckCheck className="w-3 h-3 text-white/80" />
                                : <Check className="w-3 h-3 text-white/60" />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Typing indicator */}
              {typing && (
                <div className="flex justify-start mt-1">
                  <div className="bg-white dark:bg-gray-700 border border-gray-100 dark:border-gray-600 rounded-2xl rounded-bl-sm px-3 py-2 shadow-sm">
                    <div className="flex gap-1 items-center h-3">
                      {[0, 150, 300].map(delay => (
                        <span
                          key={delay}
                          className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                          style={{ animationDelay: `${delay}ms` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <form
              onSubmit={sendMsg}
              className="flex items-center gap-2 px-3 py-2.5 border-t border-gray-200 dark:border-gray-700 flex-shrink-0 bg-white dark:bg-gray-800"
            >
              <input
                type="text"
                value={input}
                onChange={handleInputChange}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); }
                }}
                placeholder="Message..."
                autoComplete="off"
                className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-full px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-[#00B894]"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                className="w-8 h-8 bg-[#00B894] text-white rounded-full flex items-center justify-center disabled:opacity-40 hover:bg-[#00a382] transition-colors flex-shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
