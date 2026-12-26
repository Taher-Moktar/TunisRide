import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSocket } from '../context/SocketContext';
import { useMessages } from '../context/MessageContext';
import {
  Menu,
  X,
  Sun,
  Moon,
  Car,
  User,
  LayoutDashboard,
  Bell,
  BookOpen,
  ChevronDown,
  MessageSquare,
  Users,
  Star,
  BarChart2,
  Headset
} from 'lucide-react';
import api from '../utils/axios';
import toast from 'react-hot-toast';
import { API_URL } from '../config';
import TemoignageModal from './navbar/TemoignageModal';
import NotificationsDropdown from './navbar/NotificationsDropdown';
import UserMenu from './navbar/UserMenu';
import RefusConducteurModal from './navbar/RefusConducteurModal';
import MobileMenu from './navbar/MobileMenu';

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
                    {showNotifs && <NotificationsDropdown
                        deleteAllNotifications={deleteAllNotifications}
                        deleteNotification={deleteNotification}
                        handleAccepterFromNotif={handleAccepterFromNotif}
                        markAllRead={markAllRead}
                        notifCount={notifCount}
                        notifications={notifications}
                        openChatWith={openChatWith}
                        setRefusModal={setRefusModal}
                        setShowNotifs={setShowNotifs}
                      />}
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
                    {showUserMenu && <UserMenu
                        handleLogout={handleLogout}
                        isAdmin={isAdmin}
                        isConducteur={isConducteur}
                        msgCount={msgCount}
                        openChatWith={openChatWith}
                        setShowUserMenu={setShowUserMenu}
                        user={user}
                      />}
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
        {refusModal && <RefusConducteurModal
            handleRefuserFromNotif={handleRefuserFromNotif}
            refusRaison={refusRaison}
            setRefusModal={setRefusModal}
            setRefusRaison={setRefusRaison}
          />}
      </AnimatePresence>

      {/* Modal témoignage */}
      <AnimatePresence>
        {showTemoignage && (
          <TemoignageModal onClose={() => setShowTemoignage(false)} />
        )}
      </AnimatePresence>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && <MobileMenu
            handleLogout={handleLogout}
            isActive={isActive}
            isAdmin={isAdmin}
            isConducteur={isConducteur}
            msgCount={msgCount}
            setMobileOpen={setMobileOpen}
            setShowTemoignage={setShowTemoignage}
            user={user}
          />}
      </AnimatePresence>
    </nav>
  );
}
