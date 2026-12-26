import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Star, BarChart2 } from 'lucide-react';

export default function MobileMenu({ handleLogout, isActive, isAdmin, isConducteur, msgCount, setMobileOpen, setShowTemoignage, user }) {
  return (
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
  );
}
