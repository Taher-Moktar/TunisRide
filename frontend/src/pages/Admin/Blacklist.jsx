import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldOff, Trash2, User, Phone, CreditCard, Calendar, AlertCircle, CheckCircle, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/axios';
import { AdminSidebar } from './Dashboard';

// ─── Modal de confirmation ────────────────────────────────────────────────────
function ConfirmModal({ entry, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0">
            <CheckCircle className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white">Retirer de la blacklist ?</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Cette action réactivera le compte.</p>
          </div>
        </div>

        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 mb-5 space-y-1 text-sm">
          <p className="font-semibold text-gray-800 dark:text-gray-200">
            {entry.prenom} {entry.nom}
          </p>
          {entry.numero_cin  && <p className="text-gray-500 dark:text-gray-400">CIN : {entry.numero_cin}</p>}
          {entry.telephone   && <p className="text-gray-500 dark:text-gray-400">Tél : {entry.telephone}</p>}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-sm font-medium"
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white transition-colors text-sm font-medium"
          >
            Confirmer le retrait
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Carte blacklist ──────────────────────────────────────────────────────────
function BlacklistCard({ entry, onRetirer }) {
  const date = new Date(entry.created_at).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric'
  });

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="bg-white dark:bg-gray-800 rounded-2xl border border-red-100 dark:border-red-900/30 shadow-sm hover:shadow-md transition-shadow p-5"
    >
      <div className="flex items-start justify-between gap-4">
        {/* Avatar + infos */}
        <div className="flex items-start gap-4 min-w-0">
          <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center flex-shrink-0">
            {entry.photo_profil ? (
              <img
                src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/uploads/${entry.photo_profil}`}
                alt=""
                className="w-12 h-12 rounded-full object-cover"
              />
            ) : (
              <User className="w-6 h-6 text-red-500" />
            )}
          </div>

          <div className="min-w-0">
            <p className="font-bold text-gray-900 dark:text-white text-base truncate">
              {entry.prenom || '—'} {entry.nom || '—'}
            </p>
            {entry.email && (
              <p className="text-xs text-gray-400 dark:text-gray-500 truncate">{entry.email}</p>
            )}

            <div className="mt-2 flex flex-wrap gap-2">
              {entry.numero_cin && (
                <span className="inline-flex items-center gap-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-lg">
                  <CreditCard className="w-3 h-3" />
                  {entry.numero_cin}
                </span>
              )}
              {entry.numero_permis && (
                <span className="inline-flex items-center gap-1 text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 px-2 py-1 rounded-lg">
                  <ShieldOff className="w-3 h-3" />
                  {entry.numero_permis}
                </span>
              )}
              {entry.telephone && (
                <span className="inline-flex items-center gap-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-lg">
                  <Phone className="w-3 h-3" />
                  {entry.telephone}
                </span>
              )}
            </div>

            {entry.raison && (
              <div className="mt-2 flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed line-clamp-2">{entry.raison}</p>
              </div>
            )}
          </div>
        </div>

        {/* Date + bouton */}
        <div className="flex flex-col items-end gap-3 flex-shrink-0">
          <span className="inline-flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
            <Calendar className="w-3 h-3" />
            {date}
          </span>
          <button
            onClick={() => onRetirer(entry)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500 hover:bg-green-600 text-white text-xs font-semibold transition-colors group"
            title="Retirer de la blacklist"
          >
            <Trash2 className="w-3.5 h-3.5 group-hover:hidden" />
            <CheckCircle className="w-3.5 h-3.5 hidden group-hover:block" />
            <span className="group-hover:hidden">Blacklisté</span>
            <span className="hidden group-hover:inline">Retirer</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Page principale ──────────────────────────────────────────────────────────
export default function AdminBlacklist() {
  const [list, setList]           = useState([]);
  const [loading, setLoading]     = useState(true);
  const [toRetirer, setToRetirer] = useState(null);
  const [search, setSearch]       = useState('');

  const fetchBlacklist = async () => {
    try {
      const { data } = await api.get('/api/admin/blacklist');
      setList(data);
    } catch {
      toast.error('Impossible de charger la blacklist.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBlacklist(); }, []);

  const handleRetirer = async () => {
    try {
      await api.delete(`/api/admin/blacklist/${toRetirer.id}`);
      setList(prev => prev.filter(e => e.id !== toRetirer.id));
      toast.success('Retiré de la blacklist. Compte réactivé.');
    } catch {
      toast.error('Erreur lors du retrait.');
    } finally {
      setToRetirer(null);
    }
  };

  const filtered = list.filter(e => {
    const q = search.toLowerCase();
    return (
      (e.nom        || '').toLowerCase().includes(q) ||
      (e.prenom     || '').toLowerCase().includes(q) ||
      (e.numero_cin || '').toLowerCase().includes(q) ||
      (e.telephone  || '').toLowerCase().includes(q) ||
      (e.email      || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
      <AdminSidebar />

      <div className="flex-1 overflow-auto">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-8 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
                <ShieldOff className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">Blacklist</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {list.length} personne{list.length !== 1 ? 's' : ''} blacklistée{list.length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>

            {/* Recherche */}
            <input
              type="text"
              placeholder="Rechercher par nom, CIN, téléphone…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-72 px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-400"
            />
          </div>
        </div>

        {/* Contenu */}
        <div className="p-8">
          {loading ? (
            <div className="flex items-center justify-center py-24">
              <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-gray-400 dark:text-gray-600">
              <ShieldOff className="w-16 h-16 mb-4 opacity-30" />
              <p className="text-lg font-medium">
                {search ? 'Aucun résultat pour cette recherche.' : 'Aucune personne blacklistée.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 max-w-4xl">
              <AnimatePresence>
                {filtered.map(entry => (
                  <BlacklistCard
                    key={entry.id}
                    entry={entry}
                    onRetirer={setToRetirer}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* Modal confirmation */}
      <AnimatePresence>
        {toRetirer && (
          <ConfirmModal
            entry={toRetirer}
            onConfirm={handleRetirer}
            onCancel={() => setToRetirer(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
