import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Ban, Clock, ShieldOff, ShieldCheck, User, Trash2,
  Phone, CreditCard, Calendar, AlertCircle, CheckCircle, RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/axios';
import { AdminSidebar } from './Dashboard';

const TABS = [
  { key: 'tous',      label: 'Tous' },
  { key: 'suspendus', label: 'Suspendus' },
  { key: 'bloques',   label: 'Bloqués' },
];

// ─── Compte à rebours ──────────────────────────────────────────────────────────
function Countdown({ fin }) {
  const [reste, setReste] = useState('');
  useEffect(() => {
    const calc = () => {
      const diff = new Date(fin) - new Date();
      if (diff <= 0) { setReste('Expirée'); return; }
      const j = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      if (j > 0) setReste(`${j}j ${h}h ${m}m`);
      else if (h > 0) setReste(`${h}h ${m}m ${s}s`);
      else setReste(`${m}m ${s}s`);
    };
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [fin]);
  const urgent = new Date(fin) - new Date() < 3600000;
  return (
    <span className={`font-mono text-xs font-bold ${urgent ? 'text-red-500' : 'text-amber-600 dark:text-amber-400'}`}>
      {reste}
    </span>
  );
}

// ─── Modal confirmation ────────────────────────────────────────────────────────
function ConfirmModal({ item, type, onConfirm, onClose }) {
  const [loading, setLoading] = useState(false);

  const configs = {
    lever:     { title: 'Lever la suspension ?',   desc: 'Le compte redeviendra actif immédiatement.', btnLabel: 'Lever',    btnColor: 'bg-amber-500 hover:bg-amber-600',   icon: <Clock className="w-5 h-5 text-amber-600" />,    iconBg: 'bg-amber-100 dark:bg-amber-900/30' },
    debloquer: { title: 'Débloquer le compte ?',    desc: 'Le conducteur pourra se reconnecter.',       btnLabel: 'Débloquer', btnColor: 'bg-green-600 hover:bg-green-700',  icon: <ShieldCheck className="w-5 h-5 text-green-600" />, iconBg: 'bg-green-100 dark:bg-green-900/30' },
    blacklist: { title: 'Retirer de la blacklist ?',desc: 'Cette action réactivera le compte.',         btnLabel: 'Retirer',   btnColor: 'bg-green-600 hover:bg-green-700',  icon: <CheckCircle className="w-5 h-5 text-green-600" />, iconBg: 'bg-green-100 dark:bg-green-900/30' },
  };
  const cfg = configs[type];

  const handleConfirm = async () => {
    setLoading(true);
    try { await onConfirm(); } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${cfg.iconBg}`}>
            {cfg.icon}
          </div>
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white">{cfg.title}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">{cfg.desc}</p>
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 mb-5 text-sm space-y-0.5">
          <p className="font-semibold text-gray-800 dark:text-gray-200">{item.prenom} {item.nom}</p>
          {item.email && <p className="text-gray-500 dark:text-gray-400">{item.email}</p>}
          {item.numero_cin && <p className="text-gray-500 dark:text-gray-400">CIN : {item.numero_cin}</p>}
          {item.suspension_raison && <p className="text-gray-500 dark:text-gray-400">Raison : {item.suspension_raison}</p>}
        </div>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-sm font-medium">
            Annuler
          </button>
          <button onClick={handleConfirm} disabled={loading} className={`flex-1 px-4 py-2 rounded-xl text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-60 ${cfg.btnColor}`}>
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : cfg.icon}
            {cfg.btnLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Carte utilisateur suspendu/bloqué ────────────────────────────────────────
function CarteUser({ user, onAction }) {
  const isSuspendu = user.statut === 'suspendu';
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -16 }}
      className={`bg-white dark:bg-gray-800 rounded-xl border p-4 flex items-center gap-4 ${
        isSuspendu ? 'border-amber-200 dark:border-amber-800/50' : 'border-red-200 dark:border-red-800/50'
      }`}
    >
      <div className="relative flex-shrink-0">
        {user.photo_profil
          ? <img src={`http://localhost:5000/uploads/profiles/${user.photo_profil}`} alt="" className={`w-11 h-11 rounded-full object-cover ${!isSuspendu ? 'grayscale' : ''}`} />
          : <div className={`w-11 h-11 rounded-full flex items-center justify-center ${isSuspendu ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
              {isSuspendu ? <Clock className="w-5 h-5 text-amber-600" /> : <Ban className="w-5 h-5 text-red-600" />}
            </div>
        }
        <span className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-gray-800 ${isSuspendu ? 'bg-amber-500' : 'bg-red-600'}`} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 dark:text-white truncate text-sm">{user.prenom} {user.nom}</p>
        <p className="text-xs text-gray-400 truncate">{user.email}</p>
        {user.suspension_raison && <p className="text-xs text-amber-600 dark:text-amber-400 truncate mt-0.5">{user.suspension_raison}</p>}
      </div>

      {isSuspendu && user.suspension_fin && (
        <div className="text-right flex-shrink-0 hidden sm:block">
          <p className="text-xs text-gray-400 mb-0.5">Reste</p>
          <Countdown fin={user.suspension_fin} />
          <p className="text-xs text-gray-400 mt-0.5">
            {new Date(user.suspension_fin).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
          </p>
        </div>
      )}

      <button
        onClick={() => onAction(user, isSuspendu ? 'lever' : 'debloquer')}
        className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
          isSuspendu
            ? 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/20 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-700'
            : 'bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40 text-green-700 dark:text-green-400 border-green-200 dark:border-green-700'
        }`}
      >
        {isSuspendu ? <><Clock className="w-3.5 h-3.5" /> Lever</> : <><ShieldCheck className="w-3.5 h-3.5" /> Débloquer</>}
      </button>
    </motion.div>
  );
}

// ─── Carte blacklist ───────────────────────────────────────────────────────────
function CarteBlacklist({ entry, onAction }) {
  const date = new Date(entry.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
      className="bg-white dark:bg-gray-800 rounded-xl border border-red-100 dark:border-red-900/30 shadow-sm p-4"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center flex-shrink-0">
            {entry.photo_profil
              ? <img src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/uploads/${entry.photo_profil}`} alt="" className="w-11 h-11 rounded-full object-cover" />
              : <User className="w-5 h-5 text-red-500" />
            }
          </div>
          <div className="min-w-0">
            <p className="font-bold text-gray-900 dark:text-white text-sm truncate">{entry.prenom || '—'} {entry.nom || '—'}</p>
            {entry.email && <p className="text-xs text-gray-400 truncate">{entry.email}</p>}
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {entry.numero_cin && (
                <span className="inline-flex items-center gap-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-lg">
                  <CreditCard className="w-3 h-3" />{entry.numero_cin}
                </span>
              )}
              {entry.telephone && (
                <span className="inline-flex items-center gap-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-lg">
                  <Phone className="w-3 h-3" />{entry.telephone}
                </span>
              )}
            </div>
            {entry.raison && (
              <div className="mt-1.5 flex items-start gap-1">
                <AlertCircle className="w-3 h-3 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-red-600 dark:text-red-400 line-clamp-2">{entry.raison}</p>
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <span className="inline-flex items-center gap-1 text-xs text-gray-400">
            <Calendar className="w-3 h-3" />{date}
          </span>
          <button
            onClick={() => onAction(entry, 'blacklist')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500 hover:bg-green-600 text-white text-xs font-semibold transition-colors group"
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

// ─── Section vide ──────────────────────────────────────────────────────────────
function Empty({ message }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-200 dark:border-gray-700 p-10 text-center">
      <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
      <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>
    </div>
  );
}

// ─── Page principale ───────────────────────────────────────────────────────────
export default function Sanctions() {
  const [tab, setTab] = useState('tous');
  const [suspendus, setSuspendus] = useState([]);
  const [bloques, setBloques]     = useState([]);
  const [blacklist, setBlacklist] = useState([]);
  const [search, setSearch]       = useState('');
  const [loading, setLoading]     = useState(true);
  const [modal, setModal]         = useState(null); // { item, type }

  const charger = useCallback(async () => {
    setLoading(true);
    try {
      const [r1, r2] = await Promise.all([
        api.get('/api/admin/conducteurs/suspendus'),
        api.get('/api/admin/blacklist'),
      ]);
      console.log('[Sanctions] suspendus:', r1.data.suspendus);
      console.log('[Sanctions] bloques:', r1.data.bloques);
      console.log('[Sanctions] blacklist:', r2.data);
      setSuspendus(r1.data.suspendus);
      setBloques(r1.data.bloques);
      setBlacklist(r2.data);
    } catch {
      toast.error('Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { charger(); }, [charger]);

  const handleConfirm = async () => {
    const { item, type } = modal;
    try {
      if (type === 'lever') {
        await api.put(`/api/admin/users/${item.id}/annuler-suspension`);
        toast.success(`Suspension levée pour ${item.prenom} ${item.nom}.`);
      } else if (type === 'debloquer') {
        await api.put(`/api/admin/users/${item.id}/debloquer`);
        toast.success(`${item.prenom} ${item.nom} débloqué.`);
      } else {
        await api.delete(`/api/admin/blacklist/${item.id}`);
        toast.success('Retiré de la blacklist. Compte réactivé.');
      }
      setModal(null);
      charger();
    } catch {
      toast.error('Erreur. Réessayez.');
    }
  };

  // Filtrage blacklist par recherche
  const blFiltered = blacklist.filter(e => {
    const q = search.toLowerCase();
    return (
      (e.nom || '').toLowerCase().includes(q) ||
      (e.prenom || '').toLowerCase().includes(q) ||
      (e.numero_cin || '').toLowerCase().includes(q) ||
      (e.telephone || '').toLowerCase().includes(q) ||
      (e.email || '').toLowerCase().includes(q)
    );
  });

  const total = suspendus.length + bloques.length + blacklist.length;

  const tabCounts = {
    tous:      total,
    suspendus: suspendus.length,
    bloques:   bloques.length + blacklist.length,
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
      <AdminSidebar />

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">

          {/* En-tête */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Ban className="w-6 h-6 text-red-500" />
                Sanctions
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                {total === 0 ? 'Aucun compte restreint.' : `${total} compte${total > 1 ? 's' : ''} restreint${total > 1 ? 's' : ''}`}
              </p>
            </div>
            <button onClick={charger} className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
              <RefreshCw className="w-4 h-4" />
              Actualiser
            </button>
          </div>

          {/* Onglets */}
          <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl mb-6">
            {TABS.map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  tab === t.key
                    ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                }`}
              >
                {t.label}
                {tabCounts[t.key] > 0 && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${
                    tab === t.key ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 'bg-gray-200 dark:bg-gray-600 text-gray-500 dark:text-gray-400'
                  }`}>
                    {tabCounts[t.key]}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Contenu */}
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <RefreshCw className="w-8 h-8 text-[#00B894] animate-spin" />
            </div>
          ) : (
            <AnimatePresence mode="wait">

              {/* ── Tous ── */}
              {tab === 'tous' && (
                <motion.div key="tous" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
                  {/* Suspendus */}
                  {suspendus.length > 0 && (
                    <section>
                      <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" /> Suspendus ({suspendus.length})
                      </p>
                      <div className="space-y-2">
                        <AnimatePresence mode="popLayout">
                          {suspendus.map(u => <CarteUser key={u.id} user={u} onAction={(item, type) => setModal({ item, type })} />)}
                        </AnimatePresence>
                      </div>
                    </section>
                  )}
                  {/* Bloqués */}
                  {bloques.length > 0 && (
                    <section>
                      <p className="text-xs font-semibold text-red-600 dark:text-red-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Ban className="w-3.5 h-3.5" /> Bloqués ({bloques.length})
                      </p>
                      <div className="space-y-2">
                        <AnimatePresence mode="popLayout">
                          {bloques.map(u => <CarteUser key={u.id} user={u} onAction={(item, type) => setModal({ item, type })} />)}
                        </AnimatePresence>
                      </div>
                    </section>
                  )}
                  {/* Blacklist */}
                  {blacklist.length > 0 && (
                    <section>
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <ShieldOff className="w-3.5 h-3.5" /> Blacklist ({blacklist.length})
                      </p>
                      <div className="space-y-2">
                        <AnimatePresence>
                          {blacklist.map(e => <CarteBlacklist key={e.id} entry={e} onAction={(item, type) => setModal({ item, type })} />)}
                        </AnimatePresence>
                      </div>
                    </section>
                  )}
                  {total === 0 && <Empty message="Aucun compte restreint pour l'instant." />}
                </motion.div>
              )}

              {/* ── Suspendus ── */}
              {tab === 'suspendus' && (
                <motion.div key="suspendus" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2">
                  <AnimatePresence mode="popLayout">
                    {suspendus.length > 0
                      ? suspendus.map(u => <CarteUser key={u.id} user={u} onAction={(item, type) => setModal({ item, type })} />)
                      : <Empty message="Aucun conducteur suspendu." />
                    }
                  </AnimatePresence>
                </motion.div>
              )}

              {/* ── Bloqués + Blacklist ── */}
              {tab === 'bloques' && (
                <motion.div key="bloques" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
                  {/* Section Bloqués */}
                  <section>
                    <p className="text-xs font-semibold text-red-600 dark:text-red-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Ban className="w-3.5 h-3.5" /> Bloqués ({bloques.length})
                    </p>
                    <div className="space-y-2">
                      <AnimatePresence mode="popLayout">
                        {bloques.length > 0
                          ? bloques.map(u => <CarteUser key={u.id} user={u} onAction={(item, type) => setModal({ item, type })} />)
                          : <Empty message="Aucun conducteur bloqué." />
                        }
                      </AnimatePresence>
                    </div>
                  </section>

                  {/* Section Blacklist */}
                  <section>
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <ShieldOff className="w-3.5 h-3.5" /> Blacklist ({blacklist.length})
                    </p>
                    <input
                      type="text"
                      placeholder="Rechercher par nom, CIN, téléphone…"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      className="w-full mb-3 px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-400"
                    />
                    <div className="space-y-2">
                      <AnimatePresence>
                        {blFiltered.length > 0
                          ? blFiltered.map(e => <CarteBlacklist key={e.id} entry={e} onAction={(item, type) => setModal({ item, type })} />)
                          : <Empty message={search ? 'Aucun résultat.' : 'Blacklist vide.'} />
                        }
                      </AnimatePresence>
                    </div>
                  </section>
                </motion.div>
              )}

            </AnimatePresence>
          )}
        </div>
      </main>

      <AnimatePresence>
        {modal && (
          <ConfirmModal
            item={modal.item}
            type={modal.type}
            onConfirm={handleConfirm}
            onClose={() => setModal(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
