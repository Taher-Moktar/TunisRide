import { useState, useEffect, useRef, useCallback } from 'react';
import { MessageSquare, ArrowLeft, Send, MapPin } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import { useMessages } from '../../context/MessageContext';
import api from '../../utils/axios';
import Avatar from './Avatar';
import MessageBubble from './MessageBubble';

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

export default ChatView;
