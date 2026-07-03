import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSocket } from '../context/SocketContext';
import { useMessages } from '../context/MessageContext';
import {
  Menu, X, Sun, Moon, Car, User, LogOut,
  LayoutDashboard, Bell, MapPin, BookOpen, ChevronDown,
  MessageSquare, Trash2, Users, CheckCircle, XCircle, Star, BarChart2, Headset
} from 'lucide-react';
import api from '../utils/axios';
import toast from 'react-hot-toast';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function Navbar() {
  const { user, logout, isAdmin, conducteur } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { socket } = useSocket();
  const { unreadCount: msgCount, openChatWith } = useMessages();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    if (user) fetchNotifications();
  }, [user]);

  useEffect(() => {
    if (socket) {
      socket.on('nouvelle_reservation', () => { setNotifCount(c => c + 1); fetchNotifications(); });
      socket.on('nouvelle_evaluation', () => { setNotifCount(c => c + 1); fetchNotifications(); });
      socket.on('message_notification', () => { setNotifCount(c => c + 1); fetchNotifications(); });
      return () => {
        socket.off('nouvelle_reservation');
        socket.off('nouvelle_evaluation');
        socket.off('message_notification');
      };
    }
  }, [socket]);

  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifs(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setShowUserMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/api/notifications');
      setNotifications(data.notifications || []);
      setNotifCount(data.unread_count || 0);
    } catch (e) {}
  };

  const markAllRead = async () => {
    try {
      await api.put('/api/notifications/lu-tout');
      setNotifCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, lu: true })));
    } catch (e) {}
  };

  const deleteNotification = async (id, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/api/notifications/${id}`);
      setNotifications(prev => {
        const updated = prev.filter(n => n.id !== id);
        const unread = updated.filter(n => !n.lu).length;
        setNotifCount(unread);
        return updated;
      });
    } catch (e) {}
  };

  const deleteAllNotifications = async () => {
    try {
      await api.delete('/api/notifications/tout');
      setNotifications([]);
      setNotifCount(0);
    } catch (e) {}
  };

  const handleAccepterFromNotif = async (reservationId, notifId) => {
    try {
      const { data } = await api.put(`/api/reservations/${reservationId}/accepter`);
      toast.success(data.already_done ? 'Réservation déjà acceptée.' : 'Réservation acceptée !');
      setNotifications(prev => prev.filter(n => n.id !== notifId));
      setNotifCount(c => Math.max(0, c - 1));
    } catch (e) {
      toast.error(e.response?.data?.message || 'Erreur.');
    }
  };

  const [showTemoignage, setShowTemoignage] = useState(false);
  const [refusModal, setRefusModal] = useState(null); // { reservationId, notifId }
  const [refusRaison, setRefusRaison] = useState('');

  const handleRefuserFromNotif = async () => {
    if (!refusModal) return;
    try {
      await api.put(`/api/reservations/${refusModal.reservationId}/refuser`, { raison: refusRaison || null });
      toast.success('Réservation refusée.');
      setNotifications(prev => prev.filter(n => n.id !== refusModal.notifId));
      setNotifCount(c => Math.max(0, c - 1));
      setRefusModal(null);
      setRefusRaison('');
    } catch (e) {
      toast.error(e.response?.data?.message || 'Erreur.');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileOpen(false);
    setShowUserMenu(false);
  };

  const isActive = (path) => location.pathname === path;

  const navLinks = [
    { to: '/', label: 'Accueil' },
    { to: '/trajets', label: 'Trajets' },
    { to: '/faq', label: 'FAQ' }
  ];

  const isConducteur = user && (user.role === 'conducteur' || user.role === 'les_deux') && conducteur?.statut_verification === 'vérifié';

  return (
    <nav className="sticky top-0 z-50 bg-[#1A2E4A] shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <Car className="text-[#00B894] w-7 h-7" />
            <span className="text-white font-bold text-xl tracking-wide">TunisRide</span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-6">
            <Link
              to="/"
              className={`text-sm font-medium transition-colors ${isActive('/') ? 'text-[#00B894] border-b-2 border-[#00B894] pb-0.5' : 'text-gray-300 hover:text-white'}`}
            >
              Accueil
            </Link>
            {isConducteur && (
              <Link
                to="/mon-dashboard"
                className={`text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  isActive('/mon-dashboard')
                    ? 'text-[#00B894] border-b-2 border-[#00B894] pb-0.5'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                <BarChart2 className="w-4 h-4" />
                Mon Dashboard
              </Link>
            )}
            <Link
              to="/trajets"
              className={`text-sm font-medium transition-colors ${isActive('/trajets') ? 'text-[#00B894] border-b-2 border-[#00B894] pb-0.5' : 'text-gray-300 hover:text-white'}`}
            >
              Trajets
            </Link>
            <Link
              to="/faq"
              className={`text-sm font-medium transition-colors ${isActive('/faq') ? 'text-[#00B894] border-b-2 border-[#00B894] pb-0.5' : 'text-gray-300 hover:text-white'}`}
            >
              FAQ
            </Link>
            {user && (
              <Link
                to="/mes-reservations"
                className={`text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  isActive('/mes-reservations')
                    ? 'text-[#00B894] border-b-2 border-[#00B894] pb-0.5'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                Mes Réservations
              </Link>
            )}
            {isConducteur && (
              <Link
                to="/mes-clients"
                className={`text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  isActive('/mes-clients')
                    ? 'text-[#00B894] border-b-2 border-[#00B894] pb-0.5'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                <Users className="w-4 h-4" />
                Mes passagers
              </Link>
            )}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
              title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {user ? (
              <>
                {/* Messages */}
                <Link
                  to="/mes-messages"
                  className="relative p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
                  title="Messages"
                >
                  <MessageSquare className="w-5 h-5" />
                  {msgCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                      {msgCount > 9 ? '9+' : msgCount}
                    </span>
                  )}
                </Link>

                {/* Support */}
                {!isAdmin && (
                  <button
                    onClick={() => openChatWith('00000000-0000-0000-0000-000000000001', { prenom: 'Support', nom: 'TunisRide' })}
                    className="p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
                    title="Contacter le support"
                  >
                    <Headset className="w-5 h-5" />
                  </button>
                )}

                {/* Notifications */}
                <div className="relative" ref={notifRef}>
                  <button
                    onClick={() => { setShowNotifs(!showNotifs); setShowUserMenu(false); }}
                    className="relative p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <Bell className="w-5 h-5" />
                    {notifCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                        {notifCount > 9 ? '9+' : notifCount}
                      </span>
                    )}
                  </button>

                  <AnimatePresence>
                    {showNotifs && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute right-0 mt-2 w-72 sm:w-80 max-w-[calc(100vw-1rem)] bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50"
                      >
                        <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
                          <span className="font-semibold text-sm text-gray-900 dark:text-white">Notifications</span>
                          <div className="flex items-center gap-2">
                            {notifCount > 0 && (
                              <button onClick={markAllRead} className="text-xs text-[#00B894] hover:underline">
                                Tout lu
                              </button>
                            )}
                            {notifications.length > 0 && (
                              <button onClick={deleteAllNotifications} className="text-xs text-red-500 hover:underline flex items-center gap-0.5">
                                <Trash2 className="w-3 h-3" /> Tout supprimer
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="max-h-64 overflow-y-auto">
                          {notifications.length === 0 ? (
                            <p className="text-center text-sm text-gray-400 py-6">Aucune notification</p>
                          ) : notifications.slice(0, 10).map(n => (
                            <div
                              key={n.id}
                              className={`group relative p-3 border-b border-gray-100 dark:border-gray-700 last:border-0 ${
                                !n.lu ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-gray-900 dark:text-white">{n.titre}</p>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{n.message}</p>
                                </div>
                                <button
                                  onClick={(e) => deleteNotification(n.id, e)}
                                  className="flex-shrink-0 p-1 rounded text-gray-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors opacity-0 group-hover:opacity-100"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>

                              {/* Boutons Accepter/Refuser pour demandes de réservation */}
                              {n.type === 'reservation' && n.reservation_id && (
                                <div className="flex gap-1.5 mt-2">
                                  <button
                                    onClick={() => handleAccepterFromNotif(n.reservation_id, n.id)}
                                    className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-[#00B894] hover:bg-[#00a382] text-white rounded-lg text-xs font-semibold transition-colors"
                                  >
                                    <CheckCircle className="w-3 h-3" /> Accepter
                                  </button>
                                  <button
                                    onClick={() => { setRefusModal({ reservationId: n.reservation_id, notifId: n.id }); setShowNotifs(false); }}
                                    className="flex-1 flex items-center justify-center gap-1 py-1.5 border border-red-300 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-xs font-semibold transition-colors"
                                  >
                                    <XCircle className="w-3 h-3" /> Refuser
                                  </button>
                                </div>
                              )}

                              {(n.type === 'message') && n.sender_id && (
                                <button
                                  onClick={() => {
                                    setShowNotifs(false);
                                    openChatWith(
                                      n.sender_id,
                                      { prenom: n.sender_prenom, nom: n.sender_nom, photo_profil: n.sender_photo },
                                      n.trajet_id || null
                                    );
                                  }}
                                  className="mt-1.5 flex items-center gap-1 text-xs text-[#00B894] hover:underline font-medium"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  Répondre
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Témoignage */}
                {!isAdmin && (
                  <button
                    onClick={() => setShowTemoignage(true)}
                    className="p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
                    title="Laisser un témoignage"
                  >
                    <Star className="w-5 h-5" />
                  </button>
                )}

                {/* Admin */}
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
                    title="Administration"
                  >
                    <LayoutDashboard className="w-5 h-5" />
                  </Link>
                )}

                {/* Avatar + dropdown */}
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => { setShowUserMenu(!showUserMenu); setShowNotifs(false); }}
                    className="flex items-center gap-2 px-3 py-1.5 bg-[#00B894] text-white rounded-lg hover:bg-[#00a382] transition-colors text-sm font-medium"
                  >
                    {user.photo_profil ? (
                      <img
                        src={`${API_URL}/uploads/profiles/${user.photo_profil}`}
                        alt="profil"
                        className="w-6 h-6 rounded-full object-cover"
                      />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                    <span className="hidden sm:inline">{user.prenom}</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {showUserMenu && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="absolute right-0 mt-2 w-52 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50"
                      >
                        <div className="p-3 border-b border-gray-100 dark:border-gray-700">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">{user.prenom} {user.nom}</p>
                          <p className="text-xs text-gray-400 truncate">{user.email}</p>
                        </div>

                        <div className="py-1">
                          <Link
                            to="/profil"
                            onClick={() => setShowUserMenu(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                          >
                            <User className="w-4 h-4 text-gray-400" />
                            Mon Profil
                          </Link>

                          <Link
                            to="/mes-reservations"
                            onClick={() => setShowUserMenu(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                          >
                            <BookOpen className="w-4 h-4 text-gray-400" />
                            Mes Réservations
                          </Link>

                          <Link
                            to="/mes-messages"
                            onClick={() => setShowUserMenu(false)}
                            className="flex items-center justify-between gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                          >
                            <div className="flex items-center gap-2.5">
                              <MessageSquare className="w-4 h-4 text-gray-400" />
                              Messages
                            </div>
                            {msgCount > 0 && (
                              <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                                {msgCount > 9 ? '9+' : msgCount}
                              </span>
                            )}
                          </Link>

                          {!isAdmin && (
                            <button
                              onClick={() => {
                                setShowUserMenu(false);
                                openChatWith('00000000-0000-0000-0000-000000000001', { prenom: 'Support', nom: 'TunisRide' });
                              }}
                              className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors w-full"
                            >
                              <Headset className="w-4 h-4 text-gray-400" />
                              Contacter le support
                            </button>
                          )}

                          {isConducteur && (
                            <Link
                              to="/profil"
                              onClick={() => setShowUserMenu(false)}
                              className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            >
                              <Car className="w-4 h-4 text-gray-400" />
                              Mes Trajets
                            </Link>
                          )}
                          {isConducteur && (
                            <Link
                              to="/mon-dashboard"
                              onClick={() => setShowUserMenu(false)}
                              className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            >
                              <BarChart2 className="w-4 h-4 text-gray-400" />
                              Mon Dashboard
                            </Link>
                          )}
                        </div>

                        <div className="border-t border-gray-100 dark:border-gray-700 py-1">
                          <button
                            onClick={handleLogout}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 w-full transition-colors"
                          >
                            <LogOut className="w-4 h-4" />
                            Déconnexion
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white transition-colors"
                >
                  Connexion
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 bg-[#00B894] text-white rounded-lg text-sm font-medium hover:bg-[#00a382] transition-colors"
                >
                  Inscription
                </Link>
              </div>
            )}

            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Modal refus depuis notification */}
      <AnimatePresence>
        {refusModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4"
            onClick={() => { setRefusModal(null); setRefusRaison(''); }}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-sm w-full"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-gray-900 dark:text-white">Refuser la réservation</h3>
                <button onClick={() => { setRefusModal(null); setRefusRaison(''); }}
                  className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <textarea
                value={refusRaison}
                onChange={e => setRefusRaison(e.target.value)}
                placeholder="Raison du refus (optionnel)..."
                rows={3}
                className="w-full border border-gray-200 dark:border-gray-600 rounded-xl p-3 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-red-400 mb-4"
              />
              <div className="flex gap-2">
                <button onClick={() => { setRefusModal(null); setRefusRaison(''); }}
                  className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Annuler
                </button>
                <button onClick={handleRefuserFromNotif}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-xl text-sm font-bold transition-colors flex items-center justify-center gap-1.5">
                  <XCircle className="w-4 h-4" /> Confirmer le refus
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal témoignage */}
      <AnimatePresence>
        {showTemoignage && (
          <TemoignageModal onClose={() => setShowTemoignage(false)} />
        )}
      </AnimatePresence>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-[#1A2E4A] border-t border-white/10"
          >
            <div className="px-4 py-3 space-y-1">
              <Link to="/" onClick={() => setMobileOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-medium ${isActive('/') ? 'bg-[#00B894] text-white' : 'text-gray-300 hover:text-white hover:bg-white/10'}`}>
                Accueil
              </Link>
              {isConducteur && (
                <Link to="/mon-dashboard" onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium ${isActive('/mon-dashboard') ? 'bg-[#00B894] text-white' : 'text-gray-300 hover:text-white hover:bg-white/10'}`}>
                  <BarChart2 className="w-4 h-4" />
                  Mon Dashboard
                </Link>
              )}
              <Link to="/trajets" onClick={() => setMobileOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-medium ${isActive('/trajets') ? 'bg-[#00B894] text-white' : 'text-gray-300 hover:text-white hover:bg-white/10'}`}>
                Trajets
              </Link>
              <Link to="/faq" onClick={() => setMobileOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-medium ${isActive('/faq') ? 'bg-[#00B894] text-white' : 'text-gray-300 hover:text-white hover:bg-white/10'}`}>
                FAQ
              </Link>
              {user && (
                <>
                  <Link
                    to="/mes-reservations"
                    onClick={() => setMobileOpen(false)}
                    className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                      isActive('/mes-reservations')
                        ? 'bg-[#00B894] text-white'
                        : 'text-gray-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    Mes Réservations
                  </Link>
                  <Link
                    to="/mes-messages"
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium ${
                      isActive('/mes-messages')
                        ? 'bg-[#00B894] text-white'
                        : 'text-gray-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span>Messages</span>
                    {msgCount > 0 && (
                      <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                        {msgCount > 9 ? '9+' : msgCount}
                      </span>
                    )}
                  </Link>
                </>
              )}
              {!user ? (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/10">
                    Connexion
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-medium bg-[#00B894] text-white">
                    Inscription
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/profil" onClick={() => setMobileOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/10">
                    Mon Profil
                  </Link>
                  {isConducteur && (
                    <Link to="/profil" onClick={() => setMobileOpen(false)}
                      className="block px-3 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/10">
                      Mes Trajets
                    </Link>
                  )}
                  {isConducteur && (
                    <Link to="/mon-dashboard" onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium ${
                        isActive('/mon-dashboard') ? 'bg-[#00B894] text-white' : 'text-gray-300 hover:text-white hover:bg-white/10'
                      }`}>
                      <BarChart2 className="w-4 h-4" />
                      Mon Dashboard
                    </Link>
                  )}
                  {isAdmin && (
                    <Link to="/admin" onClick={() => setMobileOpen(false)}
                      className="block px-3 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/10">
                      Administration
                    </Link>
                  )}
                  {!isAdmin && (
                    <button onClick={() => { setMobileOpen(false); setShowTemoignage(true); }}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/10 flex items-center gap-2">
                      <Star className="w-4 h-4" /> Laisser un temoignage
                    </button>
                  )}
                  <button onClick={handleLogout}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-red-400 hover:bg-white/10">
                    Déconnexion
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

function TemoignageModal({ onClose }) {
  const [commentaire, setCommentaire] = useState('');
  const [note, setNote] = useState(5);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (commentaire.trim().length < 10) {
      toast.error('Le commentaire doit faire au moins 10 caractères.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/api/temoignages', { commentaire, note });
      toast.success('Temoignage soumis ! En attente de validation.');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la soumission.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
        className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Laisser un temoignage</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Votre note</label>
            <div className="flex items-center gap-1">
              {[1,2,3,4,5].map(i => (
                <button key={i} type="button" onClick={() => setNote(i)}>
                  <Star className={`w-7 h-7 transition-colors ${i <= note ? 'text-amber-400 fill-amber-400' : 'text-gray-300 hover:text-amber-300'}`} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Votre commentaire</label>
            <textarea
              value={commentaire}
              onChange={e => setCommentaire(e.target.value)}
              rows={4}
              placeholder="Partagez votre experience avec TunisRide..."
              className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894] resize-none"
            />
            <p className="text-xs text-gray-400 mt-1">{commentaire.length} / min. 10 caractères</p>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
              Annuler
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-lg text-sm font-bold transition-colors disabled:opacity-50">
              {loading ? 'Envoi...' : 'Soumettre'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
