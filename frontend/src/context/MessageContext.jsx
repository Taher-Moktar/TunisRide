import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';
import api from '../utils/axios';
import toast from 'react-hot-toast';

const MessageContext = createContext(null);

export const MessageProvider = ({ children }) => {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [unreadCount, setUnreadCount] = useState(0);
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupMinimized, setPopupMinimized] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [activeInterlocuteur, setActiveInterlocuteur] = useState(null);

  // Charger le compteur non lus au login
  const fetchUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/api/messages/non-lus/count');
      setUnreadCount(parseInt(data.count) || 0);
    } catch (e) {
      // Silencieux — peut échouer si pas encore migré
    }
  }, [user]);

  useEffect(() => {
    if (user) fetchUnreadCount();
    else setUnreadCount(0);
  }, [user, fetchUnreadCount]);

  // Socket — incrémenter badge en temps réel
  useEffect(() => {
    if (!socket) return;
    const handler = (data) => {
      console.log('[MessageContext] nouveau_message socket reçu:', data?.conversation_id);
      // N'incrémenter que si ce n'est pas notre propre conversation ouverte
      if (!popupOpen || parseInt(data?.conversation_id) !== activeConversationId) {
        setUnreadCount(c => c + 1);
      }
    };
    socket.on('nouveau_message', handler);
    return () => socket.off('nouveau_message', handler);
  }, [socket, popupOpen, activeConversationId]);

  // Ouvrir popup avec conversation existante
  const openChat = useCallback((conversationId, interlocuteur = null) => {
    console.log('[MessageContext] openChat convId=', conversationId);
    setActiveConversationId(conversationId);
    if (interlocuteur) setActiveInterlocuteur(interlocuteur);
    setPopupOpen(true);
    setPopupMinimized(false);
  }, []);

  // Ouvrir popup en créant/trouvant la conversation
  const openChatWith = useCallback(async (interlocuteurId, interlocuteurInfo, trajetId = null) => {
    if (!interlocuteurId) {
      console.warn('[MessageContext] openChatWith: interlocuteurId manquant');
      toast.error('Impossible d\'ouvrir le chat : utilisateur introuvable');
      return;
    }
    console.log('[MessageContext] openChatWith:', { interlocuteurId, trajetId, interlocuteurInfo });

    try {
      const { data } = await api.post('/api/messages/conversation', {
        interlocuteur_id: interlocuteurId,
        trajet_id: trajetId || undefined
      });
      console.log('[MessageContext] Conversation trouvée/créée:', data.conversation_id);
      setActiveConversationId(data.conversation_id);
      setActiveInterlocuteur(interlocuteurInfo || null);
      setPopupOpen(true);
      setPopupMinimized(false);
    } catch (e) {
      const msg = e.response?.data?.message || e.message;
      console.error('[MessageContext] openChatWith erreur:', msg);
      toast.error('Impossible d\'ouvrir le chat');
    }
  }, []);

  const closeChat = useCallback(() => {
    setPopupOpen(false);
    setActiveConversationId(null);
    setActiveInterlocuteur(null);
    setPopupMinimized(false);
  }, []);

  const decrementUnread = useCallback((count = 1) => {
    setUnreadCount(c => Math.max(0, c - count));
  }, []);

  return (
    <MessageContext.Provider value={{
      unreadCount,
      fetchUnreadCount,
      decrementUnread,
      popupOpen,
      popupMinimized,
      setPopupMinimized,
      activeConversationId,
      activeInterlocuteur,
      openChat,
      openChatWith,
      closeChat
    }}>
      {children}
    </MessageContext.Provider>
  );
};

export const useMessages = () => {
  const ctx = useContext(MessageContext);
  if (!ctx) throw new Error('useMessages doit être utilisé dans MessageProvider');
  return ctx;
};

export default MessageContext;
