import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid
} from 'recharts';
import {
  Users, Car, Calendar, Shield, AlertTriangle, CheckCircle,
  TrendingUp, LayoutDashboard, Star, Clock, ArrowRight,
  Activity, ChevronUp, ChevronDown, RefreshCw, MessageSquare, Flag, Ban
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/axios';

// ═══════════════════════════════════════════════════════════════
//  SIDEBAR
// ═══════════════════════════════════════════════════════════════

const NAV_ITEMS = [
  { to: '/admin',                label: 'Tableau de bord',    icon: LayoutDashboard, badgeKey: null },
  { to: '/admin/users',          label: 'Utilisateurs',        icon: Users,           badgeKey: null },
  { to: '/admin/conducteurs',    label: 'Conducteurs',         icon: Car,             badgeKey: 'conducteurs_pending' },
  { to: '/admin/reservations',   label: 'Réservations',        icon: Calendar,        badgeKey: null },
  { to: '/admin/tracking',       label: 'Tracking',            icon: Activity,        badgeKey: null },
  { to: '/admin/signalements',   label: 'Signalements',        icon: AlertTriangle,   badgeKey: 'signalements_pending' },
  { to: '/admin/sos',            label: 'Alertes SOS',         icon: Shield,          badgeKey: 'sos_actifs' },
  { to: '/admin/sanctions',    label: 'Sanctions',    icon: Ban,         badgeKey: 'sanctions_total' },
  { to: '/admin/temoignages',  label: 'Témoignages',  icon: MessageSquare, badgeKey: null },
  { to: '/mes-messages',       label: 'Messages Support', icon: MessageSquare, badgeKey: 'messages_non_lus' },
];

function AdminSidebar() {
  const location = useLocation();
  const [badges, setBadges] = useState({});
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    api.get('/api/admin/dashboard')
      .then(r => setBadges(r.data))
      .catch(() => {});
  }, []);

  const isActive = (to) =>
    to === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(to);

  const currentPage = NAV_ITEMS.find(n => isActive(n.to));

  return (
    <>
      {/* ── Barre mobile (< lg) ── */}
      <div className="lg:hidden bg-[#1A2E4A] px-4 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-[#00B894] rounded-lg flex items-center justify-center flex-shrink-0">
            <Car className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-white font-bold text-sm">Admin</span>
          {currentPage && (
            <span className="text-[#00B894] text-sm font-medium">/ {currentPage.label}</span>
          )}
        </div>
        <button
          onClick={() => setMobileOpen(v => !v)}
          className="text-gray-300 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
        >
          {mobileOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </button>
      </div>

      {/* ── Menu mobile déroulant ── */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#1A2E4A] border-t border-white/10 px-3 pb-3 flex flex-col gap-0.5 shadow-lg z-40">
          {NAV_ITEMS.map(({ to, label, icon: Icon, badgeKey }) => {
            const active = isActive(to);
            const count = badgeKey ? (badges[badgeKey] || 0) : 0;
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active ? 'bg-[#00B894] text-white' : 'text-gray-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="flex-1">{label}</span>
                {count > 0 && (
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-red-500 text-white'}`}>
                    {count}
                  </span>
                )}
              </Link>
            );
          })}
          <Link to="/" onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-xs text-gray-500 hover:text-gray-300 transition-colors mt-1">
            <ArrowRight className="w-3 h-3" /> Retour au site
          </Link>
        </div>
      )}

    <aside className="w-60 bg-[#1A2E4A] flex-shrink-0 hidden lg:flex flex-col shadow-xl">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#00B894] rounded-lg flex items-center justify-center flex-shrink-0">
            <Car className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-white font-black text-base tracking-wide">TunisRide</p>
            <p className="text-[#00B894] text-xs font-semibold">Administration</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon, badgeKey }) => {
          const active  = isActive(to);
          const count   = badgeKey ? (badges[badgeKey] || 0) : 0;
          const hasBadge = count > 0;

          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group ${
                active
                  ? 'bg-[#00B894] text-white shadow-md shadow-[#00B894]/30'
                  : 'text-gray-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className={`w-4 h-4 flex-shrink-0 ${active ? 'text-white' : 'text-gray-400 group-hover:text-white'}`} />
              <span className="flex-1">{label}</span>
              {hasBadge && (
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center ${
                  active ? 'bg-white/20 text-white' : 'bg-red-500 text-white'
                }`}>
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer sidebar */}
      <div className="px-4 py-4 border-t border-white/10">
        <Link
          to="/"
          className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-300 transition-colors"
        >
          <ArrowRight className="w-3 h-3" />
          Retour au site
        </Link>
      </div>
    </aside>
    </>
  );
}

export { AdminSidebar };

// ═══════════════════════════════════════════════════════════════
//  STAT CARD
// ═══════════════════════════════════════════════════════════════

function StatCard({ icon: Icon, value, label, color, bg, link, trend }) {
  const card = (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: bg }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-0.5 text-xs font-semibold ${trend >= 0 ? 'text-emerald-500' : 'text-red-400'}`}>
            {trend >= 0 ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div className="text-2xl font-black text-gray-900 dark:text-white mb-1">{value}</div>
      <div className="text-sm text-gray-500 dark:text-gray-400 font-medium">{label}</div>
      {link && (
        <div className="flex items-center gap-1 text-xs mt-3" style={{ color }}>
          Voir détails <ArrowRight className="w-3 h-3" />
        </div>
      )}
    </motion.div>
  );
  return link ? <Link to={link} className="block">{card}</Link> : card;
}

// ═══════════════════════════════════════════════════════════════
//  TOOLTIP RECHARTS PERSONNALISÉ
// ═══════════════════════════════════════════════════════════════

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#1A2E4A] text-white text-xs px-3 py-2 rounded-lg shadow-xl border border-white/10">
      <p className="font-bold mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.value}</p>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  DASHBOARD PRINCIPAL
// ═══════════════════════════════════════════════════════════════

export default function AdminDashboard() {
  const [stats, setStats]         = useState(null);
  const [statData, setStatData]   = useState(null);
  const [chatStats, setChatStats] = useState(null);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const joursLabels = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const [s, st, ch] = await Promise.all([
        api.get('/api/admin/dashboard'),
        api.get('/api/admin/statistiques'),
        api.get('/api/admin/chat/stats')
      ]);
      setStats(s.data);
      setStatData(st.data);
      setChatStats(ch.data);
    } catch {
      toast.error('Erreur chargement des données.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const statCards = stats ? [
    { icon: Users,         value: stats.users || 0,                label: 'Utilisateurs inscrits',    color: '#3b82f6', bg: '#eff6ff',  link: '/admin/users',         trend: 12 },
    { icon: Car,           value: stats.conducteurs || 0,          label: 'Conducteurs actifs',        color: '#00B894', bg: '#f0fdf9',  link: '/admin/conducteurs',   trend: 5  },
    { icon: Calendar,      value: stats.trajets || 0,              label: 'Trajets planifiés',          color: '#8b5cf6', bg: '#f5f3ff',  link: null,                   trend: 8  },
    { icon: CheckCircle,   value: stats.reservations || 0,         label: 'Réservations actives',      color: '#06b6d4', bg: '#ecfeff',  link: null,                   trend: 15 },
    { icon: AlertTriangle, value: stats.signalements_pending || 0, label: 'Signalements en attente',   color: '#f59e0b', bg: '#fffbeb',  link: '/admin/signalements',  trend: undefined },
    { icon: Shield,        value: stats.sos_actifs || 0,           label: 'Alertes SOS actives',       color: '#ef4444', bg: '#fef2f2',  link: '/admin/sos',           trend: undefined },
    { icon: Car,           value: stats.conducteurs_pending || 0,  label: 'Conducteurs en attente',    color: '#f97316', bg: '#fff7ed',  link: '/admin/conducteurs',   trend: undefined },
    { icon: TrendingUp,      value: `${statData?.taux_remplissage || 0}%`,    label: 'Taux de remplissage',          color: '#00B894', bg: '#f0fdf9',  link: null,                   trend: 3  },
    { icon: MessageSquare,   value: stats.conversations_actives || 0,          label: 'Conversations actives (24h)',   color: '#6366f1', bg: '#eef2ff',  link: null,                   trend: undefined },
    { icon: Flag,            value: stats.conversations_signalees || 0,        label: 'Conversations signalées',       color: '#dc2626', bg: '#fef2f2',  link: null,                   trend: undefined },
    { icon: Activity,        value: stats.trajets_aujourd_hui || 0,            label: 'Trajets créés aujourd\'hui',    color: '#0ea5e9', bg: '#f0f9ff',  link: null,                   trend: undefined },
  ] : [];

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <AdminSidebar />

      <main className="flex-1 overflow-y-auto">
        <div className="p-6 lg:p-8">

          {/* En-tête */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-black text-gray-900 dark:text-white">
                Tableau de bord
              </h1>
              <p className="text-gray-400 mt-1 text-sm flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#00B894]" />
                Vue en temps réel — {new Date().toLocaleDateString('fr-TN', { weekday:'long', day:'numeric', month:'long' })}
              </p>
            </div>
            <button
              onClick={() => load(true)}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors shadow-sm"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-[#00B894]' : ''}`} />
              Actualiser
            </button>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <div className="w-10 h-10 border-4 border-[#00B894] border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-gray-400">Chargement des données...</p>
            </div>
          ) : (
            <>
              {/* ── Cartes stats (8) ─────────────────────────── */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
                {statCards.map((card, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 }}
                  >
                    <StatCard {...card} />
                  </motion.div>
                ))}
              </div>

              {/* ── Graphiques ───────────────────────────────── */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">

                {/* Inscriptions par mois */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white text-sm">Inscriptions par mois</h3>
                      <p className="text-xs text-gray-400 mt-0.5">Nouveaux utilisateurs</p>
                    </div>
                    <div className="w-8 h-8 bg-[#00B894]/10 rounded-lg flex items-center justify-center">
                      <Users className="w-4 h-4 text-[#00B894]" />
                    </div>
                  </div>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={statData?.inscriptions || []} barSize={28}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8" vertical={false} />
                      <XAxis dataKey="mois" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="total" fill="#00B894" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Trajets par jour */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white text-sm">Trajets par jour de la semaine</h3>
                      <p className="text-xs text-gray-400 mt-0.5">Distribution hebdomadaire</p>
                    </div>
                    <div className="w-8 h-8 bg-[#1A2E4A]/10 rounded-lg flex items-center justify-center">
                      <Calendar className="w-4 h-4 text-[#1A2E4A] dark:text-gray-300" />
                    </div>
                  </div>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart
                      data={(statData?.trajetsSemaine || []).map(t => ({ ...t, jour: joursLabels[(t.jour - 1) % 7] }))}
                      barSize={28}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8" vertical={false} />
                      <XAxis dataKey="jour" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="total" fill="#1A2E4A" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Annulations (courbe) */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white text-sm">Annulations par mois</h3>
                      <p className="text-xs text-gray-400 mt-0.5">Réservations annulées</p>
                    </div>
                    <div className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 text-red-400" />
                    </div>
                  </div>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={statData?.annulations || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f4f8" vertical={false} />
                      <XAxis dataKey="mois" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Line type="monotone" dataKey="total" stroke="#ef4444" strokeWidth={2.5}
                        dot={{ r: 4, fill: '#ef4444', strokeWidth: 0 }}
                        activeDot={{ r: 6, fill: '#ef4444' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Top conducteurs */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white text-sm">Top 5 conducteurs</h3>
                      <p className="text-xs text-gray-400 mt-0.5">Par nombre de trajets</p>
                    </div>
                    <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center">
                      <Star className="w-4 h-4 text-amber-400" />
                    </div>
                  </div>
                  <div className="space-y-3">
                    {(statData?.topConducteurs || []).map((c, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-white text-xs font-black ${
                          i === 0 ? 'bg-amber-400' : i === 1 ? 'bg-gray-400' : i === 2 ? 'bg-orange-500' : 'bg-[#1A2E4A]'
                        }`}>
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                              {c.prenom} {c.nom}
                            </p>
                            <p className="text-xs font-bold text-[#00B894] flex-shrink-0 ml-2">
                              {parseFloat(c.note_moyenne).toFixed(1)} / 5
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#00B894] rounded-full"
                                style={{ width: `${Math.min((c.nombre_trajets_effectues / 50) * 100, 100)}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-400 flex-shrink-0">{c.nombre_trajets_effectues} trajets</span>
                          </div>
                        </div>
                      </div>
                    ))}
                    {(!statData?.topConducteurs || statData.topConducteurs.length === 0) && (
                      <div className="text-center py-8">
                        <Car className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                        <p className="text-gray-400 text-sm">Aucune donnée</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ── Conversations signalées ─────────────────── */}
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-200 dark:border-gray-700 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center">
                      <Flag className="w-4 h-4 text-red-500" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-white text-sm">Conversations signalées</h3>
                      <p className="text-xs text-gray-400">Contenu non visible — vie privée protégée</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                    <span><span className="font-bold text-[#6366f1]">{chatStats?.conversations_actives ?? '—'}</span> actives (24h)</span>
                    <span>•</span>
                    <span><span className="font-bold text-gray-700 dark:text-gray-200">{chatStats?.messages_aujourd_hui ?? '—'}</span> messages aujourd'hui</span>
                  </div>
                </div>

                {(!chatStats?.signalements || chatStats.signalements.length === 0) ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <MessageSquare className="w-8 h-8 text-gray-200 dark:text-gray-600 mb-2" />
                    <p className="text-sm text-gray-400">Aucune conversation signalée</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {chatStats.signalements.map((s) => (
                      <div key={s.id} className="flex items-center gap-4 p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-700">
                        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${s.statut === 'en_attente' ? 'bg-red-500' : 'bg-gray-300'}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            <span className="text-gray-500 dark:text-gray-400 font-normal">Signalé par </span>
                            {s.reporter_prenom} {s.reporter_nom}
                            <span className="text-gray-500 dark:text-gray-400 font-normal"> contre </span>
                            {s.reported_prenom} {s.reported_nom}
                          </p>
                          <p className="text-xs text-gray-400 truncate">
                            Trajet : {s.ville_depart || '?'} → {s.ville_arrivee || '?'}
                            {s.description && <span className="ml-2">· {s.description}</span>}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            s.statut === 'en_attente'
                              ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                              : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                          }`}>
                            {s.statut === 'en_attente' ? 'En attente' : 'Traité'}
                          </span>
                          <span className="text-xs text-gray-400">
                            {new Date(s.created_at).toLocaleDateString('fr-TN')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ── Actions rapides ───────────────────────────── */}
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-200 dark:border-gray-700">
                <h3 className="font-bold text-gray-900 dark:text-white text-sm mb-4">Actions rapides</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Link to="/admin/conducteurs"
                    className="flex items-center gap-3 p-4 bg-orange-50 dark:bg-orange-900/20 rounded-xl hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors group">
                    <div className="w-9 h-9 bg-orange-100 dark:bg-orange-900/40 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Car className="w-4 h-4 text-orange-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-orange-700 dark:text-orange-400">Valider conducteurs</p>
                      <p className="text-xs text-orange-400">{stats?.conducteurs_pending || 0} en attente</p>
                    </div>
                    <ChevronUp className="w-4 h-4 text-orange-400 rotate-90 group-hover:translate-x-1 transition-transform" />
                  </Link>

                  <Link to="/admin/signalements"
                    className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors group">
                    <div className="w-9 h-9 bg-amber-100 dark:bg-amber-900/40 rounded-lg flex items-center justify-center flex-shrink-0">
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">Traiter signalements</p>
                      <p className="text-xs text-amber-400">{stats?.signalements_pending || 0} en attente</p>
                    </div>
                    <ChevronUp className="w-4 h-4 text-amber-400 rotate-90 group-hover:translate-x-1 transition-transform" />
                  </Link>

                  <Link to="/admin/sos"
                    className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors group">
                    <div className={`w-9 h-9 bg-red-100 dark:bg-red-900/40 rounded-lg flex items-center justify-center flex-shrink-0 ${stats?.sos_actifs > 0 ? 'animate-pulse' : ''}`}>
                      <Shield className="w-4 h-4 text-red-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-red-700 dark:text-red-400">Résoudre SOS</p>
                      <p className="text-xs text-red-400">{stats?.sos_actifs || 0} alerte(s) active(s)</p>
                    </div>
                    <ChevronUp className="w-4 h-4 text-red-400 rotate-90 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>

            </>
          )}
        </div>
      </main>
    </div>
  );
}
