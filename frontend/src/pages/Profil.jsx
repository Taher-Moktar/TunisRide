import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Mail, Phone, Car, Star, Award, Download,
  Shield, Edit3, Key, Camera, Plus, QrCode,
  CheckCircle, Clock, XCircle, Upload, MessageSquare, X, AlertTriangle
} from 'lucide-react';
import { useMessages } from '../context/MessageContext';
import QRCode from 'react-qr-code';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../utils/axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const tabs = ['Profil', 'Reservations', 'Fidelite', 'Conducteur'];

export default function Profil() {
  const { user, conducteur, updateUser, fetchProfile } = useAuth();
  const { openChatWith } = useMessages();
  const [activeTab, setActiveTab] = useState('Profil');
  const [reservations, setReservations] = useState([]);
  const [fidelite, setFidelite] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [showQR, setShowQR] = useState(null);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [pwForm, setPwForm] = useState({ ancien: '', nouveau: '', confirmation: '' });
  const [showDevenirConducteur, setShowDevenirConducteur] = useState(false);
  const [evaluations, setEvaluations] = useState(null);

  useEffect(() => {
    if (user) {
      setForm({
        prenom: user.prenom || '',
        nom: user.nom || '',
        telephone: user.telephone || '',
        date_naissance: user.date_naissance?.substring(0, 10) || '',
        theme: user.theme || 'light',
        langue: user.langue || 'fr',
        telephone_proche: user.telephone_proche || '',
        nom_proche: user.nom_proche || ''
      });
    }
  }, [user]);

  useEffect(() => {
    if (activeTab === 'Reservations') fetchReservations();
    if (activeTab === 'Fidelite') fetchFidelite();
    if (activeTab === 'Conducteur' && user) fetchEvaluations();
  }, [activeTab]);

  const fetchEvaluations = async () => {
    try {
      const { data } = await api.get(`/api/evaluations/conducteur/${user.id}`);
      setEvaluations(data);
    } catch (e) {}
  };

  const fetchReservations = async () => {
    try {
      const { data } = await api.get('/api/reservations');
      setReservations(data);
    } catch (e) {}
  };

  const fetchFidelite = async () => {
    try {
      const { data } = await api.get('/api/users/fidelite');
      setFidelite(data);
    } catch (e) {}
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      const { data } = await api.put('/api/users/profile', form);
      updateUser(data);
      setEditMode(false);
      toast.success('Profil mis a jour.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur de mise a jour.');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('photo_profil', file);
    try {
      await api.post('/api/users/upload-photo', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      await fetchProfile();
      toast.success('Photo mise a jour.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur upload.');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.nouveau !== pwForm.confirmation) {
      toast.error('Les mots de passe ne correspondent pas.');
      return;
    }
    try {
      await api.put('/api/users/change-password', {
        ancien_mot_de_passe: pwForm.ancien,
        nouveau_mot_de_passe: pwForm.nouveau
      });
      toast.success('Mot de passe modifie.');
      setShowPasswordForm(false);
      setPwForm({ ancien: '', nouveau: '', confirmation: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur modification.');
    }
  };

  const handleDownloadPDF = async () => {
    try {
      const res = await api.get('/api/users/pdf-historique', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `tunisride-historique-${user.prenom}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('PDF telecharge.');
    } catch (err) {
      toast.error('Erreur generation PDF.');
    }
  };

  const handleAnnulerReservation = async (id) => {
    try {
      await api.delete(`/api/reservations/${id}`);
      toast.success('Reservation annulee.');
      fetchReservations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur annulation.');
    }
  };

  const niveauColors = { bronze: '#cd7f32', argent: '#9e9e9e', or: '#f1c40f' };
  const niveau = user?.niveau_fidelite || 'bronze';

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden mb-6">
          <div className="bg-[#1A2E4A] h-24" />
          <div className="px-6 pb-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 -mt-12 mb-4">
              <div className="relative">
                {user.photo_profil ? (
                  <img src={`${API_URL}/uploads/profiles/${user.photo_profil}`} alt=""
                    className="w-20 h-20 rounded-2xl object-cover border-4 border-white dark:border-gray-800 shadow-lg" />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-[#1A2E4A] border-4 border-white dark:border-gray-800 flex items-center justify-center shadow-lg">
                    <span className="text-white font-bold text-2xl">{user.prenom?.[0]}{user.nom?.[0]}</span>
                  </div>
                )}
                <label className="absolute -bottom-1 -right-1 w-7 h-7 bg-[#00B894] rounded-lg flex items-center justify-center cursor-pointer shadow">
                  <Camera className="w-3.5 h-3.5 text-white" />
                  <input type="file" accept="image/jpeg,image/png" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
              <div className="flex-1 sm:pb-1">
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">{user.prenom} {user.nom}</h1>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-xs px-2.5 py-0.5 rounded-full text-white font-semibold"
                    style={{ background: niveauColors[niveau] }}>
                    {niveau.charAt(0).toUpperCase() + niveau.slice(1)}
                  </span>
                  <span className="text-sm text-gray-400">{user.points_fidelite} pts</span>
                  {user.email_verifie && <span className="flex items-center gap-1 text-xs text-[#00B894]"><CheckCircle className="w-3 h-3" /> Email verifie</span>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={handleDownloadPDF}
                  className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <Download className="w-4 h-4" /> PDF
                </button>
                <button onClick={() => setEditMode(!editMode)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-lg text-sm transition-colors">
                  <Edit3 className="w-4 h-4" /> Modifier
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white dark:bg-gray-800 rounded-xl p-1 mb-6 shadow-sm overflow-x-auto">
          {tabs.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`flex-1 min-w-max px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab ? 'bg-[#1A2E4A] text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
              }`}>
              {tab}
            </button>
          ))}
        </div>

        {/* Tab: Profil */}
        {activeTab === 'Profil' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
              <h2 className="font-bold text-gray-900 dark:text-white mb-5">Informations personnelles</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: 'Prenom', key: 'prenom' },
                  { label: 'Nom', key: 'nom' },
                  { label: 'Telephone', key: 'telephone' },
                  { label: 'Date de naissance', key: 'date_naissance', type: 'date' }
                ].map(({ label, key, type }) => (
                  <div key={key}>
                    <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</label>
                    <input type={type || 'text'} value={form[key] || ''} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                      disabled={!editMode}
                      className={`w-full px-3 py-2.5 border rounded-lg text-sm transition-colors ${editMode ? 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B894]' : 'border-transparent bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`} />
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Email</label>
                  <input value={user.email} disabled className="w-full px-3 py-2.5 border-transparent bg-gray-50 dark:bg-gray-700 text-gray-400 rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Theme</label>
                  <select value={form.theme || 'light'} onChange={e => setForm(p => ({ ...p, theme: e.target.value }))} disabled={!editMode}
                    className={`w-full px-3 py-2.5 border rounded-lg text-sm ${editMode ? 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B894]' : 'border-transparent bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}>
                    <option value="light">Clair</option>
                    <option value="dark">Sombre</option>
                  </select>
                </div>
              </div>
              {editMode && (
                <div className="flex gap-3 mt-5">
                  <button onClick={() => setEditMode(false)} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Annuler</button>
                  <button onClick={handleSaveProfile} disabled={loading} className="px-4 py-2 bg-[#00B894] hover:bg-[#00a382] text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50">
                    {loading ? 'Sauvegarde...' : 'Sauvegarder'}
                  </button>
                </div>
              )}
            </div>

            {/* Contact d'urgence SOS */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 border border-red-100 dark:border-red-900/30">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                </div>
                <div>
                  <h2 className="font-bold text-gray-900 dark:text-white text-sm">Contact d'urgence SOS</h2>
                  <p className="text-xs text-gray-400">
                    Ce proche recevra un SMS automatique si vous declenchez une alerte SOS
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Prenom du proche
                  </label>
                  <input
                    type="text"
                    value={form.nom_proche || ''}
                    onChange={e => setForm(p => ({ ...p, nom_proche: e.target.value }))}
                    disabled={!editMode}
                    placeholder="Ex: Mohamed"
                    className={`w-full px-3 py-2.5 border rounded-lg text-sm transition-colors ${editMode ? 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-400' : 'border-transparent bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                    Telephone du proche (sans 0)
                  </label>
                  <div className={`flex items-center border rounded-lg overflow-hidden ${editMode ? 'border-gray-300 dark:border-gray-600' : 'border-transparent'}`}>
                    <span className={`px-2.5 py-2.5 text-sm font-medium border-r ${editMode ? 'bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 border-gray-300 dark:border-gray-600' : 'bg-gray-50 dark:bg-gray-700 text-gray-400 border-transparent'}`}>
                      +216
                    </span>
                    <input
                      type="tel"
                      value={form.telephone_proche || ''}
                      onChange={e => setForm(p => ({ ...p, telephone_proche: e.target.value }))}
                      disabled={!editMode}
                      placeholder="20123456"
                      className={`flex-1 px-3 py-2.5 text-sm ${editMode ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none' : 'bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
                    />
                  </div>
                </div>
              </div>
              {form.telephone_proche && (
                <p className="text-xs text-green-600 dark:text-green-400 mt-2 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  {form.nom_proche || 'Votre proche'} (+216{form.telephone_proche}) recevra un SMS en cas de SOS
                </p>
              )}
              {!editMode && !form.telephone_proche && (
                <p className="text-xs text-red-500 mt-2">
                  Aucun contact d'urgence configure — cliquez sur "Modifier" pour en ajouter un
                </p>
              )}
            </div>

            {/* Securite */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-gray-900 dark:text-white">Securite</h2>
                <button onClick={() => setShowPasswordForm(!showPasswordForm)}
                  className="flex items-center gap-1.5 text-sm text-[#00B894] hover:underline">
                  <Key className="w-4 h-4" /> Changer mot de passe
                </button>
              </div>
              <AnimatePresence>
                {showPasswordForm && (
                  <motion.form initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    onSubmit={handleChangePassword} className="space-y-3 overflow-hidden">
                    {[
                      { key: 'ancien', label: 'Mot de passe actuel' },
                      { key: 'nouveau', label: 'Nouveau mot de passe' },
                      { key: 'confirmation', label: 'Confirmer' }
                    ].map(({ key, label }) => (
                      <div key={key}>
                        <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                        <input type="password" value={pwForm[key]} onChange={e => setPwForm(p => ({ ...p, [key]: e.target.value }))}
                          className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
                      </div>
                    ))}
                    <button type="submit" className="w-full py-2.5 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-lg text-sm font-semibold transition-colors">Modifier</button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
        {/* Tab: Reservations */}
        {activeTab === 'Reservations' && (
          <div className="space-y-3">
            {reservations.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-12 text-center">
                <Car className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">Aucune reservation</p>
                <Link to="/trajets" className="inline-block mt-3 px-4 py-2 bg-[#00B894] text-white rounded-lg text-sm font-semibold hover:bg-[#00a382] transition-colors">
                  Trouver un trajet
                </Link>
              </div>
            ) : reservations.map(r => (
              <motion.div key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-bold text-gray-900 dark:text-white">{r.gouvernorat_depart} → {r.gouvernorat_arrivee}</p>
                    <p className="text-sm text-gray-400">{r.conducteur_prenom} {r.conducteur_nom} · {new Date(r.date_depart).toLocaleDateString('fr-TN')} a {String(r.heure_depart).substring(0,5)}</p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                    r.statut === 'confirmé' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                    r.statut === 'annulé' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                    'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                  }`}>{r.statut}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-[#00B894]">{parseFloat(r.prix).toFixed(3)} TND</span>
                  <div className="flex items-center gap-2">
                    {r.statut === 'confirmé' && (
                      <>
                        <button onClick={() => setShowQR(showQR === r.id ? null : r.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                          <QrCode className="w-3.5 h-3.5" /> QR
                        </button>
                        <button
                          onClick={() => openChatWith(
                            r.conducteur_id || r.conducteur_user_id,
                            { prenom: r.conducteur_prenom, nom: r.conducteur_nom, photo_profil: r.conducteur_photo },
                            r.trajet_id
                          )}
                          className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                          <MessageSquare className="w-3.5 h-3.5" /> Chat
                        </button>
                        <button onClick={() => handleAnnulerReservation(r.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 rounded-lg text-xs hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                          <XCircle className="w-3.5 h-3.5" /> Annuler
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <AnimatePresence>
                  {showQR === r.id && (
                    <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
                      className="overflow-hidden mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-center">
                      <div className="p-4 bg-white rounded-xl shadow-sm">
                        <QRCode value={JSON.stringify({ reservation_id: r.id, trajet_id: r.trajet_id })} size={150} fgColor="#1A2E4A" />
                        <p className="text-xs text-gray-400 text-center mt-2">Presentez au conducteur</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        )}

        {/* Tab: Fidelite */}
        {activeTab === 'Fidelite' && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
            <h2 className="font-bold text-gray-900 dark:text-white mb-6">Programme de fidelite</h2>
            <div className="text-center py-4">
              <div className="text-5xl font-bold mb-1" style={{ color: niveauColors[niveau] }}>{user.points_fidelite}</div>
              <p className="text-gray-400 text-sm">points</p>
              <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-white font-semibold text-sm"
                style={{ background: niveauColors[niveau] }}>
                <Award className="w-4 h-4" /> {niveau.charAt(0).toUpperCase() + niveau.slice(1)}
              </div>
            </div>
            <div className="mt-4 mb-6">
              <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                <span>0</span><span>101</span><span>301+</span>
              </div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${Math.min((user.points_fidelite / 301) * 100, 100)}%`, background: `linear-gradient(90deg, #cd7f32, ${niveauColors[niveau]})` }} />
              </div>
            </div>
            <div className="space-y-2">
              {[['Reservation confirmee', '+10 pts'], ['Trajet termine (conducteur)', '+20 pts'], ['Evaluation 5 etoiles donnee', '+5 pts']].map(([l, v]) => (
                <div key={l} className="flex justify-between items-center p-2.5 bg-gray-50 dark:bg-gray-700 rounded-lg text-sm">
                  <span className="text-gray-600 dark:text-gray-300">{l}</span>
                  <span className="text-[#00B894] font-semibold">{v}</span>
                </div>
              ))}
            </div>
            {fidelite?.historique?.length > 0 && (
              <div className="mt-6">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3 text-sm">Historique</h3>
                <div className="space-y-2">
                  {fidelite.historique.map(h => (
                    <div key={h.id} className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700 last:border-0 text-sm">
                      <div>
                        <p className="text-gray-900 dark:text-white">{h.description}</p>
                        <p className="text-xs text-gray-400">{new Date(h.created_at).toLocaleDateString('fr-TN')}</p>
                      </div>
                      <span className="text-[#00B894] font-bold">+{h.points}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab: Conducteur */}
        {activeTab === 'Conducteur' && (
          <div>
            {conducteur ? (
              conducteur.statut_verification === 'refusé' ? (
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-8 text-center">
                  <XCircle className="w-14 h-14 text-red-400 mx-auto mb-4" />
                  <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-2">Votre demande a été refusée</h3>
                  {conducteur.refus_raison && (
                    <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-3 mb-6">
                      {conducteur.refus_raison}
                    </p>
                  )}
                  <button onClick={() => setShowDevenirConducteur(true)}
                    className="px-6 py-3 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-xl font-semibold text-sm transition-colors">
                    Soumettre une nouvelle demande
                  </button>
                </div>
              ) : (
              <><div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
                <h2 className="font-bold text-gray-900 dark:text-white mb-5">Informations conducteur</h2>
                <div className="flex items-center gap-3 mb-5 p-3 rounded-xl"
                  style={{ background: conducteur.statut_verification === 'vérifié' ? '#00B89415' : '#f39c1215' }}>
                  {conducteur.statut_verification === 'vérifié' ? <CheckCircle className="text-[#00B894] w-5 h-5" /> :
                   conducteur.statut_verification === 'en_attente' ? <Clock className="text-amber-500 w-5 h-5" /> :
                   <XCircle className="text-red-500 w-5 h-5" />}
                  <p className="font-semibold text-gray-900 dark:text-white text-sm">
                    {conducteur.statut_verification === 'vérifié' ? 'Conducteur verifie' :
                     conducteur.statut_verification === 'en_attente' ? 'Verification en cours (24-48h)' : 'Demande refusee'}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4 mb-5">
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4 text-center">
                    <p className="text-2xl font-bold text-[#00B894]">{parseFloat(conducteur.note_moyenne || 0).toFixed(1)}</p>
                    <p className="text-xs text-gray-400">Note</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4 text-center">
                    <p className="text-2xl font-bold text-[#1A2E4A] dark:text-white">{conducteur.nombre_trajets_effectues}</p>
                    <p className="text-xs text-gray-400">Trajets</p>
                  </div>
                </div>
                {conducteur.statut_verification === 'vérifié' && (
                  <Link to="/trajets" className="flex items-center justify-center gap-2 w-full py-3 bg-[#00B894] hover:bg-[#00a382] text-white rounded-xl font-semibold text-sm transition-colors">
                    <Plus className="w-4 h-4" /> Proposer un trajet
                  </Link>
                )}
              </div>
              {evaluations && (
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 mt-4">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-bold text-gray-900 dark:text-white">Mes evaluations</h2>
                    <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">
                      {evaluations.stats?.total || 0} avis
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mb-5 p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
                    <div className="text-center">
                      <p className="text-3xl font-bold text-[#00B894]">
                        {parseFloat(evaluations.stats?.note_moyenne || 0).toFixed(1)}
                      </p>
                      <div className="flex items-center gap-0.5 mt-1">
                        {[1,2,3,4,5].map(i => (
                          <Star key={i} className={`w-4 h-4 ${i <= Math.round(evaluations.stats?.note_moyenne || 0) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                        ))}
                      </div>
                    </div>
                    <div className="flex-1 ml-4 space-y-1">
                      {[5,4,3,2,1].map(n => {
                        const count = evaluations.stats?.[['','une_etoile','deux_etoiles','trois_etoiles','quatre_etoiles','cinq_etoiles'][n]] || 0;
                        const total = evaluations.stats?.total || 1;
                        return (
                          <div key={n} className="flex items-center gap-2">
                            <span className="text-xs text-gray-400 w-3">{n}</span>
                            <div className="flex-1 bg-gray-200 dark:bg-gray-600 rounded-full h-1.5">
                              <div className="bg-amber-400 h-1.5 rounded-full" style={{ width: `${(count / total) * 100}%` }} />
                            </div>
                            <span className="text-xs text-gray-400 w-3">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  {evaluations.evaluations?.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-4">Aucune evaluation pour le moment.</p>
                  ) : (
                    <div className="space-y-3">
                      {evaluations.evaluations.map((ev, i) => (
                        <div key={i} className="border-b border-gray-100 dark:border-gray-700 pb-3 last:border-0 last:pb-0">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="w-7 h-7 rounded-full bg-[#1A2E4A] flex items-center justify-center flex-shrink-0">
                              {ev.evaluateur_photo ? (
                                <img src={`${API_URL}/uploads/profiles/${ev.evaluateur_photo}`} alt="" className="w-7 h-7 rounded-full object-cover" />
                              ) : (
                                <span className="text-white text-xs font-bold">{ev.evaluateur_prenom?.[0]}{ev.evaluateur_nom?.[0]}</span>
                              )}
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-semibold text-gray-900 dark:text-white">{ev.evaluateur_prenom} {ev.evaluateur_nom}</p>
                              <div className="flex items-center gap-1">
                                {[1,2,3,4,5].map(i => (
                                  <Star key={i} className={`w-3 h-3 ${i <= ev.note ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                                ))}
                              </div>
                            </div>
                            <span className="text-xs text-gray-400">{new Date(ev.created_at).toLocaleDateString('fr-FR')}</span>
                          </div>
                          {ev.commentaire && <p className="text-xs text-gray-600 dark:text-gray-300 ml-9">{ev.commentaire}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              </>
              ))
             : (
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-8 text-center">
                <Car className="w-14 h-14 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-2">Devenir conducteur</h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">Proposez vos trajets et gagnez de l'argent en rendant service.</p>
                <button onClick={() => setShowDevenirConducteur(true)}
                  className="px-6 py-3 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-xl font-semibold text-sm transition-colors">
                  Soumettre ma demande
                </button>
              </div>
            )}
            <AnimatePresence>
              {showDevenirConducteur && (
                <DevenirConducteurModal
                  onClose={() => setShowDevenirConducteur(false)}
                  onSuccess={() => { setShowDevenirConducteur(false); fetchProfile(); toast.success('Demande soumise !'); }}
                />
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

function DevenirConducteurModal({ onClose, onSuccess }) {
  const { user } = useAuth();
  const [form, setForm] = useState({ numero_permis: '', marque_voiture: '', modele_voiture: '', couleur_voiture: '', numero_plaque: '', annee_voiture: '', nombre_places_total: 4, numero_cin: '' });
  const [files, setFiles] = useState({ photo_permis: null, photo_voiture: null, photo_cin_recto: null, selfie_cin: null });
  const [previews, setPreviews] = useState({ photo_permis: null, photo_voiture: null, photo_cin_recto: null, selfie_cin: null });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const needsCin = !user?.numero_cin;

  const handleFile = (key, file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError(`${key}: fichier trop lourd (max 5MB)`); return; }
    setFiles(p => ({ ...p, [key]: file }));
    setPreviews(p => ({ ...p, [key]: URL.createObjectURL(file) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (needsCin && !form.numero_cin.trim()) { setError('Le numéro CIN est obligatoire.'); return; }
    if (!files.photo_cin_recto) { setError('La photo CIN (recto) est obligatoire.'); return; }
    if (!files.selfie_cin) { setError('Le selfie avec CIN est obligatoire.'); return; }
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v) formData.append(k, v); });
      if (files.photo_permis) formData.append('photo_permis', files.photo_permis);
      if (files.photo_voiture) formData.append('photo_voiture', files.photo_voiture);
      formData.append('photo_cin_recto', files.photo_cin_recto);
      formData.append('selfie_cin', files.selfie_cin);
      console.log('FormData keys:');
      for (let key of formData.keys()) {
        console.log(key, formData.get(key));
      }
      await api.post('/api/users/devenir-conducteur', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la soumission.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
        className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Demande conducteur</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg"><p className="text-sm text-red-600 dark:text-red-400">{error}</p></div>}
        <form onSubmit={handleSubmit} className="space-y-3">
          {needsCin ? (
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Numéro CIN <span className="text-red-500">*</span></label>
              <input
                value={form.numero_cin}
                onChange={e => setForm(p => ({ ...p, numero_cin: e.target.value }))}
                placeholder="Ex: 12345678"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
              />
            </div>
          ) : (
            <div className="px-3 py-2 bg-gray-50 dark:bg-gray-700 rounded-lg text-sm text-gray-600 dark:text-gray-300">
              CIN : {user.numero_cin}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            {[['numero_permis', 'N Permis'], ['marque_voiture', 'Marque'], ['modele_voiture', 'Modele'], ['couleur_voiture', 'Couleur'], ['numero_plaque', 'Plaque'], ['annee_voiture', 'Annee']].map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
                <input value={form[key]} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
              </div>
            ))}
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre de places</label>
            <select value={form.nombre_places_total} onChange={e => setForm(p => ({ ...p, nombre_places_total: parseInt(e.target.value) }))}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]">
              {[2,3,4,5,6].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          {[['photo_permis', 'Photo permis', false], ['photo_voiture', 'Photo vehicule', false], ['photo_cin_recto', 'Photo CIN (recto) *', true], ['selfie_cin', 'Selfie avec CIN *', true]].map(([key, label, required]) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
              <label className={`flex items-center gap-2 px-3 py-2.5 border border-dashed rounded-lg cursor-pointer hover:border-[#00B894] text-sm text-gray-500 dark:text-gray-400 ${required && !files[key] ? 'border-red-400 dark:border-red-500' : 'border-gray-300 dark:border-gray-600'}`}>
                <Upload className="w-4 h-4 shrink-0" />
                <span className="truncate">{files[key] ? files[key].name : 'Choisir (JPG/PNG, max 5MB)...'}</span>
                <input type="file" accept="image/jpeg,image/png" onChange={e => handleFile(key, e.target.files[0])} className="hidden" />
              </label>
              {previews[key] && (
                <img src={previews[key]} alt={label} className="mt-2 rounded-lg w-full max-h-32 object-cover border border-gray-200 dark:border-gray-600" />
              )}
            </div>
          ))}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Annuler</button>
            <button type="submit" disabled={loading} className="flex-1 py-2.5 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-lg text-sm font-bold transition-colors disabled:opacity-50">
              {loading ? 'Soumission...' : 'Soumettre'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
