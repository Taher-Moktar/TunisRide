import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Star, TrendingUp, Users, AlertTriangle,
  CheckCircle, Clock, BarChart2, User, RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const RAISON_LABELS = {
  dangereux:      'Conduite dangereuse',
  retard:         'Retard important',
  irresponsable:  'Comportement irrespectueux',
  harcelement:    'Harcelement',
  prix_different: 'Prix different du convenu',
  arnaque:        'Arnaque',
};

function StarRow({ note, size = 'sm' }) {
  const sz = size === 'lg' ? 'w-6 h-6' : 'w-4 h-4';
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          className={`${sz} ${i <= Math.round(note) ? 'text-amber-400 fill-amber-400' : 'text-gray-300 dark:text-gray-600'}`}
        />
      ))}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, color }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 flex items-center gap-4"
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{label}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-white leading-tight">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </motion.div>
  );
}

export default function MonDashboard() {
  const [stats, setStats] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [signalements, setSignalements] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [evalRes, sigRes] = await Promise.all([
        api.get('/api/evaluations/mes-evaluations'),
        api.get('/api/signalements/mes-signalements'),
      ]);
      console.log('Évaluations reçues:', evalRes.data);
      setStats(evalRes.data.stats);
      setEvaluations(evalRes.data.evaluations);
      setSignalements(sigRes.data);
    } catch {
      toast.error('Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const noteMoy = stats?.note_moyenne ? parseFloat(stats.note_moyenne).toFixed(1) : '—';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">

      {/* En-tête */}
      <div className="flex items-center justify-between mb-7">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <BarChart2 className="w-6 h-6 text-[#00B894]" />
            Mon Dashboard
          </h1>
          <p className="text-sm text-gray-400 mt-0.5">Vue d'ensemble de votre activite conducteur</p>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Actualiser
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <RefreshCw className="w-8 h-8 text-[#00B894] animate-spin" />
        </div>
      ) : (
        <>
          {/* ── Section 1 : Statistiques ── */}
          <section className="mb-8">
            <h2 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
              Statistiques
            </h2>

            {/* Note moyenne */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-r from-[#1A2E4A] to-[#243d61] rounded-2xl p-5 mb-3 flex items-center gap-5"
            >
              <div className="text-center flex-shrink-0">
                <p className="text-5xl font-extrabold text-white leading-none">{noteMoy}</p>
                <p className="text-xs text-gray-300 mt-1">/ 5</p>
              </div>
              <div>
                <p className="text-white font-semibold mb-1">Note moyenne</p>
                {stats?.note_moyenne
                  ? <StarRow note={parseFloat(stats.note_moyenne)} size="lg" />
                  : <p className="text-gray-400 text-sm">Aucune evaluation encore</p>
                }
                <p className="text-xs text-gray-300 mt-1">{evaluations.length} evaluation{evaluations.length !== 1 ? 's' : ''} recue{evaluations.length !== 1 ? 's' : ''}</p>
              </div>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <StatCard
                icon={TrendingUp}
                label="Trajets effectues"
                value={stats?.total_trajets ?? 0}
                color="bg-[#00B894]"
              />
              <StatCard
                icon={Users}
                label="Passagers transportes"
                value={stats?.total_passagers ?? 0}
                color="bg-blue-500"
              />
              <StatCard
                icon={AlertTriangle}
                label="Avertissements recus"
                value={stats?.total_avertissements ?? 0}
                color="bg-orange-500"
              />
            </div>
          </section>

          {/* ── Section 2 : Evaluations reçues ── */}
          <section className="mb-8">
            <h2 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
              Evaluations recues ({evaluations.length})
            </h2>

            {evaluations.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 p-10 text-center">
                <Star className="w-8 h-8 text-amber-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500 dark:text-gray-400">Aucune evaluation recue pour l'instant.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {evaluations.map((ev, i) => (
                  <motion.div
                    key={ev.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 flex items-start gap-3"
                  >
                    {/* Avatar passager */}
                    {ev.evaluateur_photo
                      ? <img
                          src={`${API_URL}/uploads/profiles/${ev.evaluateur_photo}`}
                          alt=""
                          className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                        />
                      : <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                          <User className="w-5 h-5 text-blue-500" />
                        </div>
                    }
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">
                          {ev.evaluateur_prenom} {ev.evaluateur_nom}
                        </p>
                        <span className="text-xs text-gray-400 flex-shrink-0">
                          {new Date(ev.created_at).toLocaleDateString('fr-TN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                      <StarRow note={ev.note} />
                      {ev.commentaire && (
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1.5 italic">
                          "{ev.commentaire}"
                        </p>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </section>

          {/* ── Section 3 : Signalements reçus ── */}
          <section>
            <h2 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
              Signalements recus ({signalements.length})
            </h2>

            {signalements.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 p-10 text-center">
                <CheckCircle className="w-8 h-8 text-[#00B894] mx-auto mb-2" />
                <p className="text-sm text-gray-500 dark:text-gray-400">Aucun signalement. Continuez comme ca !</p>
              </div>
            ) : (
              <div className="space-y-3">
                {signalements.map((sig, i) => {
                  const isTraite = sig.statut !== 'en_attente';
                  return (
                    <motion.div
                      key={sig.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4"
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 text-xs font-semibold rounded-full">
                            <AlertTriangle className="w-3 h-3" />
                            {RAISON_LABELS[sig.raison] || sig.raison}
                          </span>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full ${
                            isTraite
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                              : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                          }`}>
                            {isTraite
                              ? <><CheckCircle className="w-3 h-3" /> Traite</>
                              : <><Clock className="w-3 h-3" /> En attente</>
                            }
                          </span>
                        </div>
                        <span className="text-xs text-gray-400 flex-shrink-0">
                          {new Date(sig.created_at).toLocaleDateString('fr-TN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                      {sig.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-300">{sig.description}</p>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
