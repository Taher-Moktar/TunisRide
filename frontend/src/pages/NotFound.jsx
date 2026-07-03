import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, Car } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-md"
      >
        <div className="text-8xl font-bold text-[#1A2E4A] dark:text-white mb-4">404</div>
        <div className="flex justify-center mb-6">
          <Car className="text-[#00B894] w-16 h-16" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">Page introuvable</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-8 text-sm">
          Cette page n'existe pas ou a ete deplacee.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#1A2E4A] text-white rounded-xl font-semibold text-sm hover:bg-[#243d61] transition-colors"
        >
          <Home className="w-4 h-4" />
          Retour a l'accueil
        </Link>
      </motion.div>
    </div>
  );
}
