import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Ban, Clock, ShieldOff, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/axios';
import AdminSidebar from '../../components/admin/AdminSidebar';
import CarteUser from '../../components/admin/sanctions/CarteUser';
import CarteBlacklist from '../../components/admin/sanctions/CarteBlacklist';
import Empty from '../../components/admin/sanctions/Empty';
import ConfirmModal from '../../components/admin/sanctions/ConfirmModal';

const TABS = [
  { key: 'tous',      label: 'Tous' },
  { key: 'suspendus', label: 'Suspendus' },
  { key: 'bloques',   label: 'Bloqués' },
];

// Page principale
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
