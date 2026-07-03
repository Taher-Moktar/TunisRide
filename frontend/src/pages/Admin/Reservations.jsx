import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar, ChevronLeft, ChevronRight, Filter, CheckCircle,
  XCircle, Clock, X, QrCode, TrendingUp
} from 'lucide-react';
import toast from 'react-hot-toast';
import { AdminSidebar } from './Dashboard';
import api from '../../utils/axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const STATUT_CONFIG = {
  'en_attente': { label: 'En attente', bg: 'bg-amber-100 text-amber-700', dot: 'bg-amber-400' },
  'confirmé':   { label: 'Confirmé',  bg: 'bg-green-100 text-green-700',  dot: 'bg-green-400' },
  'refusé':     { label: 'Refusé',    bg: 'bg-red-100 text-red-700',      dot: 'bg-red-400' },
  'annulé':     { label: 'Annulé',    bg: 'bg-gray-100 text-gray-600',    dot: 'bg-gray-400' },
  'terminé':    { label: 'Terminé',   bg: 'bg-blue-100 text-blue-700',    dot: 'bg-blue-400' },
};

function Avatar({ nom, prenom, photo, size = 'sm' }) {
  const cls = size === 'sm' ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm';
  if (photo) return <img src={`${API_URL}/uploads/profiles/${photo}`} alt="" className={`${cls} rounded-full object-cover flex-shrink-0`} />;
  return (
    <div className={`${cls} rounded-full bg-[#1A2E4A] flex items-center justify-center text-white font-bold flex-shrink-0`}>
      {prenom?.[0]}{nom?.[0]}
    </div>
  );
}

export default function AdminReservations() {
  const [reservations, setReservations] = useState([]);
  const [stats, setStats] = useState({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ statut: 'tous', date: '' });
  const limit = 20;

  useEffect(() => {
    fetchReservations();
  }, [page, filters]);

  const fetchReservations = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (filters.statut !== 'tous') params.set('statut', filters.statut);
      if (filters.date) params.set('date', filters.date);
      const { data } = await api.get(`/api/admin/reservations?${params}`);
      setReservations(data.reservations);
      setTotal(data.total);
      setStats(data.stats || {});
    } catch (e) {
      toast.error('Erreur chargement.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnnuler = async (id) => {
    if (!window.confirm('Annuler cette réservation ?')) return;
    try {
      await api.put(`/api/admin/reservations/${id}/annuler`);
      toast.success('Réservation annulée.');
      fetchReservations();
    } catch (e) {
      toast.error('Erreur.');
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 lg:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Réservations</h1>
            <p className="text-gray-400 text-sm mt-1">{total} réservations au total</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Total', value: stats.total || 0, icon: TrendingUp, color: '#6366f1' },
              { label: 'Confirmées aujourd\'hui', value: stats.confirmees_aujourd_hui || 0, icon: CheckCircle, color: '#00B894' },
              { label: 'Annulées ce mois', value: stats.annulees_ce_mois || 0, icon: XCircle, color: '#e17055' },
              { label: 'Taux confirmation', value: `${stats.taux_confirmation || 0}%`, icon: TrendingUp, color: '#00B894' },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-white dark:bg-gray-800 rounded-2xl p-4 border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: color + '20' }}>
                    <Icon className="w-4 h-4" style={{ color }} />
                  </div>
                </div>
                <div className="text-2xl font-black text-gray-900 dark:text-white">{value}</div>
                <div className="text-xs text-gray-400 mt-0.5">{label}</div>
              </div>
            ))}
          </div>

          {/* Filtres */}
          <div className="flex flex-wrap gap-3 mb-5">
            <select
              value={filters.statut}
              onChange={e => { setFilters(p => ({ ...p, statut: e.target.value })); setPage(1); }}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
            >
              <option value="tous">Tous les statuts</option>
              <option value="en_attente">En attente</option>
              <option value="confirmé">Confirmées</option>
              <option value="refusé">Refusées</option>
              <option value="annulé">Annulées</option>
              <option value="terminé">Terminées</option>
            </select>
            <input
              type="date"
              value={filters.date}
              onChange={e => { setFilters(p => ({ ...p, date: e.target.value })); setPage(1); }}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
            />
            {(filters.statut !== 'tous' || filters.date) && (
              <button
                onClick={() => { setFilters({ statut: 'tous', date: '' }); setPage(1); }}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-1.5 transition-colors"
              >
                <X className="w-4 h-4" /> Réinitialiser
              </button>
            )}
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden border border-gray-200 dark:border-gray-700">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-750">
                    {['ID', 'Passager', 'Conducteur', 'Trajet', 'Date', 'Prix', 'Statut', 'QR', 'Réservé le', 'Actions'].map(h => (
                      <th key={h} className="text-left px-3 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={10} className="text-center py-12">
                      <div className="w-8 h-8 border-4 border-[#00B894] border-t-transparent rounded-full animate-spin mx-auto" />
                    </td></tr>
                  ) : reservations.length === 0 ? (
                    <tr><td colSpan={10} className="text-center py-12 text-gray-400">Aucune réservation trouvée</td></tr>
                  ) : reservations.map((r, i) => {
                    const sc = STATUT_CONFIG[r.statut] || STATUT_CONFIG['annulé'];
                    return (
                      <motion.tr key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.015 }}
                        className="border-b border-gray-50 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                        <td className="px-3 py-3 text-xs text-gray-400 font-mono">{r.id.slice(0, 8)}</td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <Avatar nom={r.passager_nom} prenom={r.passager_prenom} photo={r.passager_photo} />
                            <span className="text-sm font-medium text-gray-900 dark:text-white whitespace-nowrap">
                              {r.passager_prenom} {r.passager_nom}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <Avatar nom={r.conducteur_nom} prenom={r.conducteur_prenom} photo={r.conducteur_photo} />
                            <span className="text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                              {r.conducteur_prenom} {r.conducteur_nom}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                          {r.depart} → {r.arrivee}
                        </td>
                        <td className="px-3 py-3 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                          {new Date(r.date_depart).toLocaleDateString('fr-TN')} {r.heure_depart?.slice(0,5)}
                        </td>
                        <td className="px-3 py-3 text-sm font-semibold text-gray-900 dark:text-white">
                          {r.prix} TND
                        </td>
                        <td className="px-3 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${sc.bg}`}>
                            {sc.label}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <span className={`text-xs font-semibold ${r.qr_valide ? 'text-green-600' : 'text-gray-400'}`}>
                            {r.qr_valide ? '✓ Validé' : '—'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-xs text-gray-400 whitespace-nowrap">
                          {new Date(r.date_reservation).toLocaleDateString('fr-TN')}
                        </td>
                        <td className="px-3 py-3">
                          {['en_attente', 'confirmé'].includes(r.statut) && (
                            <button
                              onClick={() => handleAnnuler(r.id)}
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                              title="Annuler"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-gray-700">
              <p className="text-sm text-gray-400">Page {page} · {total} total</p>
              <div className="flex items-center gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 transition-colors">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button onClick={() => setPage(p => p + 1)} disabled={page * limit >= total}
                  className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 transition-colors">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
