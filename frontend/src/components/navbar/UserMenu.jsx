import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Car,
  User,
  LogOut,
  BookOpen,
  MessageSquare,
  BarChart2,
  Headset
} from 'lucide-react';

export default function UserMenu({ handleLogout, isAdmin, isConducteur, msgCount, openChatWith, setShowUserMenu, user }) {
  return (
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
  );
}
