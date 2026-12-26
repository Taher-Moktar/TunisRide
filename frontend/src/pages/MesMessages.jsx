import { useState, useEffect } from 'react';
import { MessageSquare, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMessages } from '../context/MessageContext';
import api from '../utils/axios';
import toast from 'react-hot-toast';
import ConversationItem from '../components/messages/ConversationItem';
import ChatView from '../components/messages/ChatView';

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
