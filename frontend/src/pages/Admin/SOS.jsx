import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle, MapPin, Phone, Clock, X, Loader, Car, Shield, User, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { AdminSidebar } from './Dashboard';
import { useSocket } from '../../context/SocketContext';
import api from '../../utils/axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const STATUT_CONFIG = {
  actif:    { label: 'Actif',             color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',       border: 'border-red-300 dark:border-red-700',     pulse: true },
  en_cours: { label: 'En cours',          color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', border: 'border-amber-300 dark:border-amber-600', pulse: false },
  résolu:   { label: 'Résolu',            color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', border: 'border-gray-200 dark:border-gray-700',   pulse: false }
};

function NoteModal({ title, confirmLabel, confirmColor, onConfirm, onClose, requireNote = true }) {
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (requireNote && !note.trim()) {
      toast.error('Note admin obligatoire.');
      return;
    }
    setLoading(true);
    try {
      await onConfirm(note.trim());
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-900 dark:text-white text-base">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <textarea
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder={requireNote ? 'Note admin (obligatoire)...' : 'Note admin (optionnel)...'}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#1A2E4A] mb-4"
        />

        <div className="flex gap-2">
          <button onClick={onClose} disabled={loading}
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50">
            Annuler
          </button>
          <button onClick={submit} disabled={loading}
            className={`flex-1 px-3 py-2 ${confirmColor} text-white rounded-xl text-sm font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5`}>
            {loading ? <Loader className="w-3.5 h-3.5 animate-spin" /> : null}
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function AdminSOS() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // { alertId, type: 'resolu_ok' | 'resolu_mesures' }
  const { socket } = useSocket();

  useEffect(() => {
    fetchAlerts();
    if (socket) {
      socket.on('sos_alert', (alert) => {
        setAlerts(prev => [{ ...alert, statut: 'actif' }, ...prev]);
        try { new Audio('/notification.mp3').play(); } catch (e) {}
        toast.error('Nouvelle alerte SOS !', { duration: 6000, icon: '🚨' });
      });
      socket.on('sos_statut_update', ({ id, statut }) => {
        setAlerts(prev => prev.map(a => a.id === id ? { ...a, statut } : a));
      });
      return () => {
        socket.off('sos_alert');
        socket.off('sos_statut_update');
      };
    }
  }, [socket]);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/admin/sos');
      setAlerts(data);
    } catch (e) {
      toast.error('Erreur chargement.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatut = async (id, statut, note = '') => {
    try {
      await api.put(`/api/admin/sos/${id}/statut`, { statut, note_admin: note || undefined });
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, statut, note_admin: note || a.note_admin } : a));
      toast.success(statut === 'en_cours' ? 'Prise en charge enregistree.' : 'SOS marque comme resolu.');
      setModal(null);
    } catch (e) {
      toast.error('Erreur.');
    }
  };

  const actifs = alerts.filter(a => a.statut === 'actif').length;
  const enCours = alerts.filter(a => a.statut === 'en_cours').length;

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 lg:p-8">

          {/* Header */}
          <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Urgences SOS</h1>
                {actifs > 0 && (
                  <span className="animate-pulse px-2.5 py-1 bg-red-600 text-white text-xs font-bold rounded-full">
                    {actifs} ACTIF{actifs > 1 ? 'S' : ''}
                  </span>
                )}
                {enCours > 0 && (
                  <span className="px-2.5 py-1 bg-amber-500 text-white text-xs font-bold rounded-full">
                    {enCours} en cours
                  </span>
                )}
              </div>
              <p className="text-gray-400 text-sm mt-1">
                {alerts.length} alerte{alerts.length > 1 ? 's' : ''} au total
              </p>
            </div>

            {/* Boutons urgence nationaux */}
            <div className="flex items-center gap-2">
              <a href="tel:197"
                className="flex items-center gap-2 px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white rounded-xl text-sm font-bold transition-colors shadow-sm">
                <Shield className="w-4 h-4" />
                Police — 197
              </a>
              <a href="tel:190"
                className="flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-sm font-bold transition-colors shadow-sm">
                <Phone className="w-4 h-4" />
                SAMU — 190
              </a>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-4 border-red-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map((a, i) => {
                const cfg = STATUT_CONFIG[a.statut] || STATUT_CONFIG.résolu;
                return (
                  <motion.div key={a.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className={`bg-white dark:bg-gray-800 rounded-xl p-4 border shadow-sm ${cfg.border}`}
                  >
                    <div className="flex items-start gap-4">
                      {/* Icone statut */}
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        a.statut === 'actif' ? 'bg-red-100 dark:bg-red-900/30' :
                        a.statut === 'en_cours' ? 'bg-amber-100 dark:bg-amber-900/30' :
                        'bg-gray-100 dark:bg-gray-700'
                      } ${cfg.pulse ? 'animate-pulse' : ''}`}>
                        <AlertTriangle className={`w-5 h-5 ${
                          a.statut === 'actif' ? 'text-red-500' :
                          a.statut === 'en_cours' ? 'text-amber-500' :
                          'text-gray-400'
                        }`} />
                      </div>

                      {/* Contenu */}
                      <div className="flex-1 min-w-0">
                        {/* Nom + badge statut */}
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="font-bold text-gray-900 dark:text-white text-sm">
                            {a.prenom} {a.nom}
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${cfg.color}`}>
                            {cfg.label}
                          </span>
                        </div>

                        {/* Contacts utilisateur */}
                        <div className="flex items-center gap-3 flex-wrap mb-1">
                          {a.telephone && (
                            <a href={`tel:+216${a.telephone}`}
                              className="flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700 hover:underline">
                              <Phone className="w-3 h-3" />
                              Appeler utilisateur (+216 {a.telephone})
                            </a>
                          )}
                          {a.latitude && a.longitude && (
                            <a href={`https://maps.google.com?q=${a.latitude},${a.longitude}`}
                              target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-1 text-xs text-blue-500 hover:underline">
                              <MapPin className="w-3 h-3" /> Voir position GPS
                            </a>
                          )}
                        </div>

                        {/* Trajet */}
                        {(a.trajet_depart || a.trajet_arrivee) && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">
                            Trajet: <span className="font-medium">{a.trajet_depart} → {a.trajet_arrivee}</span>
                          </p>
                        )}

                        {/* Section Conducteur */}
                        {(a.conducteur_nom || a.numero_plaque) && (
                          <div className="mt-1.5 mb-1.5 bg-gray-50 dark:bg-gray-700/50 rounded-lg px-2.5 py-2 border border-gray-200 dark:border-gray-600">
                            <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                              <Car className="w-3 h-3" /> Conducteur
                            </p>
                            <div className="flex items-center gap-2.5">
                              {a.conducteur_photo ? (
                                <img src={`${API_URL}/uploads/profiles/${a.conducteur_photo}`} alt=""
                                  className="w-9 h-9 rounded-full object-cover flex-shrink-0 border-2 border-[#00B894]" />
                              ) : (
                                <div className="w-9 h-9 rounded-full bg-[#1A2E4A] flex items-center justify-center flex-shrink-0">
                                  <User className="w-4 h-4 text-white" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                {a.conducteur_telephone ? (
                                  <a href={`tel:+216${a.conducteur_telephone}`}
                                    className="flex items-center gap-1 text-xs font-semibold text-[#00B894] hover:underline">
                                    <Phone className="w-3 h-3" />
                                    {a.conducteur_prenom} {a.conducteur_nom} · +216 {a.conducteur_telephone}
                                  </a>
                                ) : (
                                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                    {a.conducteur_prenom} {a.conducteur_nom}
                                  </span>
                                )}
                                <div className="flex items-center gap-2 flex-wrap mt-0.5">
                                  {a.numero_plaque && (
                                    <span className="text-xs font-bold bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 px-2 py-0.5 rounded font-mono tracking-widest">
                                      {a.numero_plaque}
                                    </span>
                                  )}
                                  {(a.marque_voiture || a.couleur_voiture) && (
                                    <span className="text-xs text-gray-400">{a.marque_voiture} {a.couleur_voiture}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Section Passagers à bord */}
                        {a.passagers_bord?.length > 0 && (
                          <div className="mt-1.5 mb-1.5 bg-blue-50 dark:bg-blue-900/20 rounded-lg px-2.5 py-2 border border-blue-200 dark:border-blue-800">
                            <p className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                              <Users className="w-3 h-3" /> Passagers à bord ({a.passagers_bord.length})
                            </p>
                            <div className="space-y-1">
                              {a.passagers_bord.map((p, i) => (
                                <div key={i} className="flex items-center gap-2">
                                  {p.photo_profil ? (
                                    <img src={`${API_URL}/uploads/profiles/${p.photo_profil}`} alt=""
                                      className="w-6 h-6 rounded-full object-cover flex-shrink-0" />
                                  ) : (
                                    <div className="w-6 h-6 rounded-full bg-blue-200 dark:bg-blue-800 flex items-center justify-center flex-shrink-0">
                                      <span className="text-blue-700 dark:text-blue-300 text-[10px] font-bold">{p.prenom?.[0]}</span>
                                    </div>
                                  )}
                                  <span className="text-xs text-gray-700 dark:text-gray-300 flex-1">
                                    {p.prenom} {p.nom}
                                  </span>
                                  {p.telephone && (
                                    <a href={`tel:+216${p.telephone}`}
                                      className="flex items-center gap-0.5 text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium flex-shrink-0">
                                      <Phone className="w-3 h-3" />{p.telephone}
                                    </a>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Message SOS */}
                        {a.message && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 italic mb-0.5">"{a.message}"</p>
                        )}

                        {/* Note admin */}
                        {a.note_admin && (
                          <p className="text-xs text-gray-400 italic mb-0.5">Note: {a.note_admin}</p>
                        )}

                        {/* Date */}
                        <p className="text-xs text-gray-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(a.created_at).toLocaleString('fr-TN')}
                        </p>
                      </div>

                      {/* Actions */}
                      {a.statut !== 'résolu' && (
                        <div className="flex flex-col gap-1.5 flex-shrink-0">
                          {a.statut === 'actif' && (
                            <button
                              onClick={() => handleStatut(a.id, 'en_cours')}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                            >
                              <Clock className="w-3.5 h-3.5" /> En cours de traitement
                            </button>
                          )}
                          <button
                            onClick={() => setModal({ alertId: a.id, type: 'resolu_ok' })}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#00B894] hover:bg-[#00a382] text-white rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> Resolu — tout va bien
                          </button>
                          <button
                            onClick={() => setModal({ alertId: a.id, type: 'resolu_mesures' })}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1A2E4A] hover:bg-[#243d5c] text-white rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> Resolu — mesures prises
                          </button>
                        </div>
                      )}

                      {a.statut === 'résolu' && (
                        <span className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400 font-semibold flex-shrink-0">
                          <CheckCircle className="w-4 h-4" /> Resolu
                        </span>
                      )}
                    </div>
                  </motion.div>
                );
              })}

              {alerts.length === 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-200 dark:border-gray-700">
                  <CheckCircle className="w-12 h-12 text-[#00B894] mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">Aucune alerte SOS</p>
                  <p className="text-gray-400 text-sm mt-1">Tout est calme pour le moment</p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Modal résolu */}
      <AnimatePresence>
        {modal && (
          <NoteModal
            title={modal.type === 'resolu_ok' ? 'Resolu — tout va bien' : 'Resolu — mesures prises'}
            confirmLabel="Confirmer"
            confirmColor={modal.type === 'resolu_ok' ? 'bg-[#00B894] hover:bg-[#00a382]' : 'bg-[#1A2E4A] hover:bg-[#243d5c]'}
            requireNote={false}
            onConfirm={async (note) => {
              const noteFinale = note || (modal.type === 'resolu_ok' ? 'Resolu — tout va bien' : 'Resolu — mesures prises');
              await handleStatut(modal.alertId, 'résolu', noteFinale);
            }}
            onClose={() => setModal(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
