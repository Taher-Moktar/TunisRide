import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Shield, ShieldOff, Trash2, ChevronLeft, ChevronRight,
  AlertTriangle, X, User, Mail, Phone, Calendar, MapPin,
  Star, Flag, Award, Activity, Eye, MessageSquare
} from 'lucide-react';
import toast from 'react-hot-toast';
import { AdminSidebar } from './Dashboard';
import api from '../../utils/axios';
import { useMessages } from '../../context/MessageContext';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function DeleteModal({ user, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-red-500" />
          </div>
          <h3 className="font-bold text-gray-900 dark:text-white">Supprimer le compte</h3>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
          Supprimer définitivement <strong className="text-gray-900 dark:text-white">{user.prenom} {user.nom}</strong> ?
        </p>
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-xl p-3 my-4">
          <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed">
            <strong>Action irréversible.</strong> Tous ses trajets, réservations et données seront supprimés.
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Annuler</button>
          <button onClick={onConfirm} className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-sm font-bold transition-colors">Supprimer</button>
        </div>
      </motion.div>
    </div>
  );
}

function UserDetailModal({ userId, onClose }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/api/admin/users/${userId}`)
      .then(r => setUser(r.data))
      .catch(() => toast.error('Erreur chargement.'))
      .finally(() => setLoading(false));
  }, [userId]);

  const roleColors = { passager: '#6c5ce7', conducteur: '#00B894', les_deux: '#00cec9', admin: '#e17055' };
  const statutColors = { actif: '#00B894', bloqué: '#e17055', en_attente: '#fdcb6e', suspendu: '#fd79a8' };
  const niveauColors = { bronze: '#cd7f32', argent: '#9ca3af', or: '#f59e0b' };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white dark:bg-gray-800 rounded-2xl max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-700">
          <h3 className="font-bold text-gray-900 dark:text-white">Détails utilisateur</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-[#00B894] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : user ? (
          <div className="p-5 space-y-5">
            {/* Profil */}
            <div className="flex items-center gap-4">
              {user.photo_profil ? (
                <img src={`${API_URL}/uploads/profiles/${user.photo_profil}`} alt="" className="w-16 h-16 rounded-2xl object-cover" />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-[#1A2E4A] flex items-center justify-center">
                  <span className="text-white font-black text-xl">{user.prenom?.[0]}{user.nom?.[0]}</span>
                </div>
              )}
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white text-lg">{user.prenom} {user.nom}</h4>
                <div className="flex gap-2 mt-1">
                  <span className="text-xs px-2 py-0.5 rounded-full text-white font-semibold"
                    style={{ background: roleColors[user.role] || '#888' }}>{user.role}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                    style={{ background: (statutColors[user.statut] || '#888') + '20', color: statutColors[user.statut] || '#888' }}>{user.statut}</span>
                </div>
              </div>
            </div>

            {/* Infos personnelles */}
            <div className="space-y-2.5">
              <h5 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Informations</h5>
              {[
                { icon: Mail, label: 'Email', value: user.email },
                { icon: Phone, label: 'Téléphone', value: user.telephone || 'Non renseigné' },
                { icon: Calendar, label: 'Date naiss.', value: user.date_naissance ? new Date(user.date_naissance).toLocaleDateString('fr-TN') : 'Non renseignée' },
                { icon: Calendar, label: 'Inscrit le', value: new Date(user.created_at).toLocaleDateString('fr-TN') },
                { icon: Activity, label: 'Dernière connexion', value: user.derniere_connexion ? new Date(user.derniere_connexion).toLocaleDateString('fr-TN') : 'Jamais' },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-2.5 text-sm">
                  <Icon className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <span className="text-gray-500 dark:text-gray-400 w-32">{label}</span>
                  <span className="text-gray-900 dark:text-white font-medium">{value}</span>
                </div>
              ))}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Trajets', value: user.total_trajets || 0 },
                { label: 'Réservations', value: user.total_reservations || 0 },
                { label: 'Signalements', value: user.total_signalements || 0, danger: (user.total_signalements || 0) > 0 }
              ].map(({ label, value, danger }) => (
                <div key={label} className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3 text-center">
                  <div className={`text-xl font-black ${danger ? 'text-red-500' : 'text-[#1A2E4A] dark:text-white'}`}>{value}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{label}</div>
                </div>
              ))}
            </div>

            {/* Fidélité */}
            <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4" style={{ color: niveauColors[user.niveau_fidelite] || '#888' }} />
                <span className="text-sm font-semibold text-gray-900 dark:text-white capitalize">{user.niveau_fidelite}</span>
              </div>
              <span className="text-sm font-bold text-[#00B894]">{user.points_fidelite} pts</span>
            </div>

            {/* Info conducteur si applicable */}
            {user.statut_verification && (
              <div className="border border-gray-200 dark:border-gray-600 rounded-xl p-3">
                <h5 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Conducteur</h5>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Vérification</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    user.statut_verification === 'vérifié' ? 'bg-green-100 text-green-700' :
                    user.statut_verification === 'refusé' ? 'bg-red-100 text-red-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>{user.statut_verification}</span>
                </div>
                {user.note_moyenne > 0 && (
                  <div className="flex items-center gap-1 mt-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{parseFloat(user.note_moyenne).toFixed(1)}</span>
                    <span className="text-xs text-gray-400">({user.nombre_trajets_effectues} trajets)</span>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="p-8 text-center text-gray-400">Utilisateur introuvable.</div>
        )}
      </motion.div>
    </div>
  );
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [detailUserId, setDetailUserId] = useState(null);
  const limit = 20;
  const { openChatWith } = useMessages();

  useEffect(() => {
    fetchUsers();
  }, [page, search]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit, ...(search && { search }) });
      const { data } = await api.get(`/api/admin/users?${params}`);
      setUsers(data.users);
      setTotal(data.total);
    } catch (e) {
      toast.error('Erreur chargement.');
    } finally {
      setLoading(false);
    }
  };

  const handleBloquer = async (id, statut) => {
    try {
      const action = statut === 'bloqué' ? 'debloquer' : 'bloquer';
      await api.put(`/api/admin/users/${id}/${action}`);
      toast.success(statut === 'bloqué' ? 'Utilisateur débloqué.' : 'Utilisateur bloqué.');
      setUsers(prev => prev.map(u =>
        u.id === id ? { ...u, statut: statut === 'bloqué' ? 'actif' : 'bloqué' } : u
      ));
    } catch (e) {
      toast.error('Erreur.');
    }
  };

  const handleDeleteConfirm = async () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await api.delete(`/api/admin/users/${target.id}`);
      toast.success(`Compte supprimé définitivement.`);
      setUsers(prev => prev.filter(u => u.id !== target.id));
      setTotal(t => t - 1);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Erreur suppression.');
    }
  };

  const roleColors = { passager: '#6c5ce7', conducteur: '#00B894', les_deux: '#00cec9', admin: '#e17055' };
  const statutColors = { actif: '#00B894', bloqué: '#e17055', en_attente: '#fdcb6e', suspendu: '#fd79a8' };

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 lg:p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Utilisateurs</h1>
              <p className="text-gray-400 text-sm mt-1">{total} inscrits</p>
            </div>
          </div>

          <div className="relative mb-5">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Rechercher par nom, email..."
              className="w-full max-w-md pl-9 pr-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
            />
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden border border-gray-200 dark:border-gray-700">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-700">
                    {['Utilisateur', 'Rôle', 'Statut', 'Points', 'Signalements', 'Inscrit le', 'Actions'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={7} className="text-center py-12">
                      <div className="w-8 h-8 border-4 border-[#00B894] border-t-transparent rounded-full animate-spin mx-auto" />
                    </td></tr>
                  ) : users.map((u, i) => (
                    <motion.tr key={u.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                      className="border-b border-gray-50 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#1A2E4A] flex items-center justify-center flex-shrink-0">
                            <span className="text-white text-xs font-bold">{u.prenom?.[0]}{u.nom?.[0]}</span>
                          </div>
                          <div>
                            <button
                              onClick={() => setDetailUserId(u.id)}
                              className="text-sm font-semibold text-gray-900 dark:text-white hover:text-[#00B894] transition-colors text-left"
                            >
                              {u.prenom} {u.nom}
                            </button>
                            <p className="text-xs text-gray-400">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs px-2 py-0.5 rounded-full text-white font-semibold"
                          style={{ background: roleColors[u.role] || '#888' }}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                          style={{ background: (statutColors[u.statut] || '#888') + '20', color: statutColors[u.statut] || '#888' }}>
                          {u.statut}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">{u.points_fidelite}</td>
                      <td className="px-4 py-3">
                        <span className={`text-sm font-semibold ${u.nombre_signalements > 0 ? 'text-red-500' : 'text-gray-400'}`}>
                          {u.nombre_signalements}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">{new Date(u.created_at).toLocaleDateString('fr-TN')}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setDetailUserId(u.id)}
                            title="Voir détails"
                            className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                            <Eye className="w-4 h-4" />
                          </button>
                          {u.role !== 'admin' && (
                            <button
                              onClick={() => openChatWith(u.id, { prenom: u.prenom, nom: u.nom, photo_profil: u.photo_profil })}
                              title="Contacter"
                              className="p-1.5 rounded-lg text-[#00B894] hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors">
                              <MessageSquare className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleBloquer(u.id, u.statut)}
                            title={u.statut === 'bloqué' ? 'Débloquer' : 'Bloquer'}
                            className={`p-1.5 rounded-lg transition-colors ${u.statut === 'bloqué' ? 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20' : 'text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20'}`}>
                            {u.statut === 'bloqué' ? <Shield className="w-4 h-4" /> : <ShieldOff className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => setDeleteTarget(u)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            title="Supprimer définitivement"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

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

      <AnimatePresence>
        {deleteTarget && (
          <DeleteModal user={deleteTarget} onConfirm={handleDeleteConfirm} onCancel={() => setDeleteTarget(null)} />
        )}
        {detailUserId && (
          <UserDetailModal userId={detailUserId} onClose={() => setDetailUserId(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
