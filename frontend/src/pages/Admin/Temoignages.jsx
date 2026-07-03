import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Star, CheckCircle, XCircle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/axios';
import AdminLayout from './Dashboard';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function StarDisplay({ note }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-3.5 h-3.5 ${i <= note ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
      ))}
    </div>
  );
}

export default function AdminTemoignages() {
  const [temoignages, setTemoignages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('en_attente');

  const fetch = async () => {
    try {
      const { data } = await api.get('/api/temoignages/admin');
      setTemoignages(data);
    } catch (e) {
      toast.error('Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  const handlePublier = async (id) => {
    try {
      await api.put(`/api/temoignages/admin/${id}/publier`);
      toast.success('Témoignage publié.');
      fetch();
    } catch (e) {
      toast.error('Erreur.');
    }
  };

  const handleRefuser = async (id) => {
    try {
      await api.put(`/api/temoignages/admin/${id}/refuser`);
      toast.success('Témoignage refusé.');
      fetch();
    } catch (e) {
      toast.error('Erreur.');
    }
  };

  const handleDepublier = async (id) => {
    try {
      await api.put(`/api/temoignages/admin/${id}/depublier`);
      toast.success('Témoignage dépublié.');
      fetch();
    } catch (e) {
      toast.error('Erreur.');
    }
  };

  const handleReconsiderer = async (id) => {
    try {
      await api.put(`/api/temoignages/admin/${id}/reconsiderer`);
      toast.success('Témoignage remis en attente.');
      fetch();
    } catch (e) {
      toast.error('Erreur.');
    }
  };

  const filtered = temoignages.filter(t => t.statut === filter);

  const statutBadge = (s) => {
    if (s === 'publié')     return <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 dark:bg-green-900/20 px-2 py-0.5 rounded-full"><CheckCircle className="w-3 h-3" />Publié</span>;
    if (s === 'refusé')     return <span className="flex items-center gap-1 text-xs text-red-600 bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded-full"><XCircle className="w-3 h-3" />Refusé</span>;
    return <span className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-2 py-0.5 rounded-full"><Clock className="w-3 h-3" />En attente</span>;
  };

  const counts = {
    en_attente: temoignages.filter(t => t.statut === 'en_attente').length,
    publié:     temoignages.filter(t => t.statut === 'publié').length,
    refusé:     temoignages.filter(t => t.statut === 'refusé').length,
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-gray-900 dark:text-white">Témoignages</h1>
        <p className="text-sm text-gray-400 mt-1">Modérer les témoignages soumis par les utilisateurs.</p>
      </div>

      {/* Filtres */}
      <div className="flex gap-2 mb-6">
        {[
          { key: 'en_attente', label: 'En attente' },
          { key: 'publié',     label: 'Publiés' },
          { key: 'refusé',     label: 'Refusés' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === key
                ? 'bg-[#1A2E4A] text-white'
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            {label} {counts[key] > 0 && <span className="ml-1 bg-white/20 px-1.5 rounded-full text-xs">{counts[key]}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Chargement...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400 bg-white dark:bg-gray-800 rounded-2xl">
          Aucun témoignage dans cette catégorie.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((t, i) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-100 dark:border-gray-700 shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#1A2E4A] flex items-center justify-center flex-shrink-0">
                    {t.photo_profil ? (
                      <img src={`${API_URL}/uploads/profiles/${t.photo_profil}`} alt="" className="w-10 h-10 rounded-full object-cover" />
                    ) : (
                      <span className="text-white text-sm font-bold">{t.prenom?.[0]}{t.nom?.[0]}</span>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white text-sm">{t.prenom} {t.nom}</p>
                    <p className="text-xs text-gray-400">{t.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {statutBadge(t.statut)}
                  <span className="text-xs text-gray-400">{new Date(t.created_at).toLocaleDateString('fr-FR')}</span>
                </div>
              </div>

              <div className="mt-3">
                <StarDisplay note={t.note} />
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-2 leading-relaxed italic">"{t.commentaire}"</p>
              </div>

              {t.statut === 'en_attente' && (
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => handlePublier(t.id)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-[#00B894] hover:bg-[#00a382] text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    <CheckCircle className="w-4 h-4" /> Publier
                  </button>
                  <button
                    onClick={() => handleRefuser(t.id)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    <XCircle className="w-4 h-4" /> Refuser
                  </button>
                </div>
              )}
              {t.statut === 'publié' && (
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => handleDepublier(t.id)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    <Clock className="w-4 h-4" /> Dépublier
                  </button>
                </div>
              )}
              {t.statut === 'refusé' && (
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => handleReconsiderer(t.id)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-[#1A2E4A] hover:bg-[#243d5c] text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    <Clock className="w-4 h-4" /> Reconsidérer
                  </button>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
