import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Send, ArrowLeft, MessageSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../utils/axios';
import toast from 'react-hot-toast';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function Chat() {
  const { trajet_id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();

  const [messages, setMessages] = useState([]);
  const [trajet, setTrajet] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [receiverId, setReceiverId] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    fetchData();
  }, [trajet_id]);

  useEffect(() => {
    if (socket && trajet_id) {
      socket.emit('join_trajet', trajet_id);
      socket.on('new_message', (msg) => {
        setMessages(prev => {
          if (prev.find(m => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      });
      return () => {
        socket.emit('leave_trajet', trajet_id);
        socket.off('new_message');
      };
    }
  }, [socket, trajet_id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [msgsRes, trajetRes] = await Promise.all([
        api.get(`/api/chat/${trajet_id}`),
        api.get(`/api/trajets/${trajet_id}`)
      ]);
      setMessages(msgsRes.data);
      setTrajet(trajetRes.data);

      // Determiner le receiver (l'autre personne)
      const t = trajetRes.data;
      if (t.conducteur_id === user?.id) {
        // On est le conducteur, chercher un passager
        const firstMsg = msgsRes.data.find(m => m.sender_id !== user.id);
        if (firstMsg) setReceiverId(firstMsg.sender_id);
      } else {
        setReceiverId(t.conducteur_id);
      }
    } catch (err) {
      toast.error('Erreur de chargement du chat.');
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !receiverId) return;
    const msgText = newMessage.trim();
    setNewMessage('');
    try {
      await api.post(`/api/chat/${trajet_id}`, { receiver_id: receiverId, contenu: msgText });
    } catch (err) {
      toast.error('Erreur d\'envoi.');
      setNewMessage(msgText);
    }
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('fr-TN', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            {trajet ? (
              <>
                <p className="font-bold text-gray-900 dark:text-white text-sm">
                  {trajet.gouvernorat_depart} → {trajet.gouvernorat_arrivee}
                </p>
                <p className="text-xs text-gray-400">
                  {trajet.conducteur_prenom} {trajet.conducteur_nom} · {String(trajet.heure_depart).substring(0,5)}
                </p>
              </>
            ) : (
              <p className="text-sm text-gray-500">Chargement...</p>
            )}
          </div>
          <MessageSquare className="text-[#00B894] w-5 h-5" />
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-4 px-4">
        <div className="max-w-2xl mx-auto space-y-3">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-[#00B894] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400 text-sm">Aucun message. Commencez la conversation.</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isOwn = msg.sender_id === user?.id;
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${isOwn ? 'justify-end' : 'justify-start'} gap-2`}
                >
                  {!isOwn && (
                    <div className="w-8 h-8 rounded-full bg-[#1A2E4A] flex items-center justify-center flex-shrink-0 mt-auto">
                      {msg.sender_photo ? (
                        <img src={`${API_URL}/uploads/profiles/${msg.sender_photo}`} alt="" className="w-8 h-8 rounded-full object-cover" />
                      ) : (
                        <span className="text-white text-xs font-bold">{msg.sender_prenom?.[0]}</span>
                      )}
                    </div>
                  )}
                  <div className={`max-w-xs lg:max-w-md ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
                    {!isOwn && (
                      <span className="text-xs text-gray-400 mb-0.5 ml-1">{msg.sender_prenom}</span>
                    )}
                    <div className={`px-4 py-2.5 rounded-2xl text-sm ${
                      isOwn
                        ? 'bg-[#1A2E4A] text-white rounded-br-sm'
                        : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 rounded-bl-sm'
                    }`}>
                      {msg.contenu}
                    </div>
                    <span className={`text-xs text-gray-400 mt-0.5 ${isOwn ? 'mr-1' : 'ml-1'}`}>
                      {formatTime(msg.created_at)}
                      {isOwn && msg.lu && <span className="ml-1 text-[#00B894]">Lu</span>}
                    </span>
                  </div>
                </motion.div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <form onSubmit={handleSend} className="flex items-center gap-3">
            <input
              type="text"
              value={newMessage}
              onChange={e => setNewMessage(e.target.value)}
              placeholder="Votre message..."
              className="flex-1 px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894] placeholder-gray-400"
            />
            <button
              type="submit"
              disabled={!newMessage.trim()}
              className="p-2.5 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-xl transition-colors disabled:opacity-50"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
