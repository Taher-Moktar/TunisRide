import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, Ban, ShieldCheck, User, AlertTriangle,
  RefreshCw, CheckCircle, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/axios';
import { AdminSidebar } from './Dashboard';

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

  const urgent = new Date(fin) - new Date() < 3600000; // < 1h
  return (
    <span className={`font-mono text-sm font-bold ${urgent ? 'text-red-500' : 'text-amber-600 dark:text-amber-400'}`}>
      {reste}
    </span>
  );
}

// ─── Modal de confirmation ─────────────────────────────────────────────────────
function ConfirmModal({ user, action, onConfirm, onClose }) {
  const [loading, setLoading] = useState(false);
  const isLever = action === 'lever';

  const handleConfirm = async () => {
    setLoading(true);
    try { await onConfirm(); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
            isLever ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-green-100 dark:bg-green-900/30'
          }`}>
            {isLever
              ? <Clock className="w-5 h-5 text-amber-600" />
              : <ShieldCheck className="w-5 h-5 text-green-600" />
            }
          </div>
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white">
              {isLever ? 'Lever la suspension ?' : 'Débloquer le compte ?'}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {isLever ? 'Le compte redeviendra actif immédiatement.' : 'Le conducteur pourra se reconnecter.'}
            </p>
          </div>
        </div>

        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 mb-5 text-sm">
          <p className="font-semibold text-gray-800 dark:text-gray-200">{user.prenom} {user.nom}</p>
          <p className="text-gray-500 dark:text-gray-400">{user.email}</p>
          {user.suspension_raison && (
            <p className="text-gray-500 dark:text-gray-400 mt-1">Raison : {user.suspension_raison}</p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-sm font-medium"
          >
            Annuler
          </button>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className={`flex-1 px-4 py-2 rounded-xl text-white transition-colors text-sm font-medium flex items-center justify-center gap-2 ${
              isLever
                ? 'bg-amber-500 hover:bg-amber-600'
                : 'bg-green-600 hover:bg-green-700'
            } disabled:opacity-60`}
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
            Confirmer
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Carte conducteur suspendu ─────────────────────────────────────────────────
function CarteSuspendu({ user, onAction }) {
  const dateDebut = new Date(user.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="bg-white dark:bg-gray-800 rounded-xl border border-amber-200 dark:border-amber-800/50 p-4 flex items-center gap-4"
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        {user.photo_profil
          ? <img src={`http://localhost:5000/uploads/profiles/${user.photo_profil}`} alt=""
              className="w-12 h-12 rounded-full object-cover" />
          : <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <User className="w-6 h-6 text-amber-600" />
            </div>
        }
        <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-amber-500 rounded-full border-2 border-white dark:border-gray-800" />
      </div>

      {/* Infos */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 dark:text-white truncate">
          {user.prenom} {user.nom}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
        {user.suspension_raison && (
          <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5 truncate">
            {user.suspension_raison}
          </p>
        )}
      </div>

      {/* Compte à rebours */}
      <div className="text-right flex-shrink-0 hidden sm:block">
        <p className="text-xs text-gray-400 mb-0.5">Reste</p>
        <Countdown fin={user.suspension_fin} />
        <p className="text-xs text-gray-400 mt-0.5">
          Fin : {new Date(user.suspension_fin).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
        </p>
      </div>

      {/* Bouton */}
      <button
        onClick={() => onAction(user, 'lever')}
        className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/20 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-400 text-sm font-medium transition-colors border border-amber-200 dark:border-amber-700"
      >
        <Clock className="w-3.5 h-3.5" />
        Lever
      </button>
    </motion.div>
  );
}

// ─── Carte conducteur bloqué ───────────────────────────────────────────────────
function CarteBloque({ user, onAction }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="bg-white dark:bg-gray-800 rounded-xl border border-red-200 dark:border-red-800/50 p-4 flex items-center gap-4"
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        {user.photo_profil
          ? <img src={`http://localhost:5000/uploads/profiles/${user.photo_profil}`} alt=""
              className="w-12 h-12 rounded-full object-cover grayscale" />
          : <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <Ban className="w-6 h-6 text-red-600" />
            </div>
        }
        <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-red-600 rounded-full border-2 border-white dark:border-gray-800" />
      </div>

      {/* Infos */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 dark:text-white truncate">
          {user.prenom} {user.nom}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
        {user.telephone && (
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{user.telephone}</p>
        )}
      </div>

      {/* Bouton */}
      <button
        onClick={() => onAction(user, 'debloquer')}
        className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40 text-green-700 dark:text-green-400 text-sm font-medium transition-colors border border-green-200 dark:border-green-700"
      >
        <ShieldCheck className="w-3.5 h-3.5" />
        Débloquer
      </button>
    </motion.div>
  );
}

// ─── Page principale ───────────────────────────────────────────────────────────
export default function ConducteursSuspendus() {
  const [data, setData] = useState({ suspendus: [], bloques: [] });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // { user, action }

  const charger = useCallback(async () => {
    try {
      const { data: d } = await api.get('/api/admin/conducteurs/suspendus');
      setData(d);
    } catch {
      toast.error('Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { charger(); }, [charger]);

  const handleAction = async () => {
    const { user, action } = modal;
    try {
      if (action === 'lever') {
        await api.put(`/api/admin/users/${user.id}/annuler-suspension`);
        toast.success(`Suspension levée pour ${user.prenom} ${user.nom}.`);
      } else {
        await api.put(`/api/admin/users/${user.id}/debloquer`);
        toast.success(`${user.prenom} ${user.nom} débloqué.`);
      }
      setModal(null);
      charger();
    } catch {
      toast.error('Erreur. Réessayez.');
    }
  };

  const total = data.suspendus.length + data.bloques.length;

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
      <AdminSidebar />

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">

          {/* En-tête */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Ban className="w-6 h-6 text-red-500" />
                Suspensions & Blocages
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {total === 0 ? 'Aucun compte restreint.' : `${total} compte${total > 1 ? 's' : ''} restreint${total > 1 ? 's' : ''}`}
              </p>
            </div>
            <button
              onClick={charger}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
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
            <div className="space-y-8">

              {/* ── Suspendus ── */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-4 h-4 text-amber-500" />
                  <h2 className="text-base font-semibold text-gray-800 dark:text-gray-200">
                    Suspendus temporairement
                  </h2>
                  <span className="ml-auto text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-full font-semibold">
                    {data.suspendus.length}
                  </span>
                </div>

                {data.suspendus.length === 0 ? (
                  <div className="bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-200 dark:border-gray-700 p-8 text-center">
                    <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">Aucun conducteur suspendu.</p>
                  </div>
                ) : (
                  <AnimatePresence mode="popLayout">
                    <div className="space-y-2">
                      {data.suspendus.map(u => (
                        <CarteSuspendu key={u.id} user={u} onAction={(user, action) => setModal({ user, action })} />
                      ))}
                    </div>
                  </AnimatePresence>
                )}
              </section>

              {/* ── Bloqués ── */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <Ban className="w-4 h-4 text-red-500" />
                  <h2 className="text-base font-semibold text-gray-800 dark:text-gray-200">
                    Bloqués définitivement
                  </h2>
                  <span className="ml-auto text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-2 py-0.5 rounded-full font-semibold">
                    {data.bloques.length}
                  </span>
                </div>

                {data.bloques.length === 0 ? (
                  <div className="bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-200 dark:border-gray-700 p-8 text-center">
                    <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">Aucun conducteur bloqué.</p>
                  </div>
                ) : (
                  <AnimatePresence mode="popLayout">
                    <div className="space-y-2">
                      {data.bloques.map(u => (
                        <CarteBloque key={u.id} user={u} onAction={(user, action) => setModal({ user, action })} />
                      ))}
                    </div>
                  </AnimatePresence>
                )}
              </section>

            </div>
          )}
        </div>
      </main>

      {/* Modal confirmation */}
      <AnimatePresence>
        {modal && (
          <ConfirmModal
            user={modal.user}
            action={modal.action}
            onConfirm={handleAction}
            onClose={() => setModal(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
