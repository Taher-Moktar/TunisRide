import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send, Bot } from 'lucide-react';
import api from '../utils/axios';

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content: 'Bonjour ! Je suis l\'assistant TunisRide. Comment puis-je vous aider ?',
  time: new Date()
};

const SUGGESTIONS = [
  'Comment réserver ?',
  'Créer un trajet',
  'J\'ai un problème',
  'Contacter le support',
];

function formatTime(date) {
  return new Date(date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function TypingIndicator() {
  return (
    <div className="flex justify-start mb-3">
      <div className="flex items-end gap-2">
        <div className="w-6 h-6 rounded-full bg-[#00B894] flex items-center justify-center flex-shrink-0">
          <Bot className="w-3 h-3 text-white" />
        </div>
        <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-sm px-3.5 py-2.5 shadow-sm">
          <div className="flex gap-1 items-center h-4">
            {[0, 150, 300].map(d => (
              <span
                key={d}
                className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                style={{ animationDelay: `${d}ms` }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Scroll to bottom on new message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Focus input when opening
  useEffect(() => {
    if (open) {
      setHasUnread(false);
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [open]);

  const buildHistory = () =>
    messages
      .filter(m => m.id !== 'welcome')
      .map(m => ({ role: m.role, content: m.content }));

  const sendMsg = async (text) => {
    const content = (text || input).trim();
    if (!content || loading) return;

    setInput('');
    setShowSuggestions(false);

    const userMsg = { id: Date.now(), role: 'user', content, time: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const { data } = await api.post('/api/chatbot/message', {
        message: content,
        conversation_history: buildHistory()
      });

      const botMsg = {
        id: Date.now() + 1,
        role: 'assistant',
        content: data.reply,
        time: new Date()
      };
      setMessages(prev => [...prev, botMsg]);

      if (!open) setHasUnread(true);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        role: 'assistant',
        content: 'Je rencontre un problème technique. Veuillez contacter support@tunisride.tn',
        time: new Date()
      }]);
    }
    setLoading(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMsg();
    }
  };

  return (
    <>
      {/* Fenêtre chat */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="chatbot-window"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="fixed bottom-24 right-6 z-[99] shadow-2xl"
            style={{ width: '350px' }}
          >
            <div className="bg-white rounded-2xl overflow-hidden flex flex-col border border-gray-200"
              style={{ height: '500px' }}>

              {/* Header */}
              <div className="flex items-center gap-2.5 px-4 py-3 bg-[#1A2E4A] flex-shrink-0">
                <div className="w-8 h-8 bg-[#00B894] rounded-full flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-bold truncate">Assistant TunisRide</p>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-[#00B894] rounded-full" />
                    <p className="text-[#00B894] text-xs font-medium">En ligne</p>
                  </div>
                </div>
                <button
                  onClick={() => setOpen(false)}
                  className="p-1 text-gray-400 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-3 py-3 bg-gray-50 space-y-1">

                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-2`}>
                      <div className={`flex items-end gap-2 max-w-[82%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                        {!isUser && (
                          <div className="w-6 h-6 rounded-full bg-[#00B894] flex items-center justify-center flex-shrink-0 mb-0.5">
                            <Bot className="w-3 h-3 text-white" />
                          </div>
                        )}
                        <div>
                          <div className={`px-3.5 py-2 rounded-2xl text-sm leading-relaxed ${
                            isUser
                              ? 'bg-[#1A2E4A] text-white rounded-br-sm'
                              : 'bg-white text-gray-800 rounded-bl-sm shadow-sm border border-gray-100'
                          }`}>
                            {msg.content}
                          </div>
                          <p className={`text-xs text-gray-400 mt-0.5 ${isUser ? 'text-right' : 'text-left'} px-1`}>
                            {formatTime(msg.time)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {loading && <TypingIndicator />}

                {/* Suggestions rapides */}
                {showSuggestions && messages.length <= 1 && !loading && (
                  <div className="pt-2">
                    <p className="text-xs text-gray-400 text-center mb-2">Questions fréquentes</p>
                    <div className="flex flex-wrap gap-1.5 justify-center">
                      {SUGGESTIONS.map(s => (
                        <button
                          key={s}
                          onClick={() => sendMsg(s)}
                          className="text-xs px-2.5 py-1 bg-white border border-[#00B894] text-[#00B894] rounded-full hover:bg-[#00B894] hover:text-white transition-colors font-medium"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>

              {/* Saisie */}
              <div className="flex items-center gap-2 px-3 py-2.5 border-t border-gray-200 bg-white flex-shrink-0">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={loading}
                  placeholder="Posez votre question..."
                  autoComplete="off"
                  className="flex-1 bg-gray-100 text-gray-900 rounded-full px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-[#00B894] disabled:opacity-50"
                />
                <button
                  onClick={() => sendMsg()}
                  disabled={!input.trim() || loading}
                  className="w-8 h-8 bg-[#00B894] text-white rounded-full flex items-center justify-center disabled:opacity-40 hover:bg-[#00a382] transition-colors flex-shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bouton flottant */}
      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(o => !o)}
        className="fixed bottom-6 right-6 z-[100] w-14 h-14 bg-[#00B894] text-white rounded-full shadow-lg hover:bg-[#00a382] transition-colors flex items-center justify-center"
        style={{ boxShadow: '0 4px 24px rgba(0,184,148,0.4)' }}
        aria-label="Assistant TunisRide"
      >
        <AnimatePresence mode="wait">
          {open ? (
            <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <X className="w-6 h-6" />
            </motion.div>
          ) : (
            <motion.div key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <MessageCircle className="w-6 h-6" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Badge non-lu */}
        {hasUnread && !open && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-white"
          />
        )}

        {/* Pulse ring */}
        {!open && (
          <span className="absolute inset-0 rounded-full bg-[#00B894] animate-ping opacity-20" />
        )}
      </motion.button>
    </>
  );
}
