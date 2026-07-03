import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle, XCircle, Car, Eye, X, Star, ZoomIn,
  ChevronLeft, ChevronRight, User, Phone, Mail, Calendar,
  AlertTriangle, FileText
} from 'lucide-react';
import toast from 'react-hot-toast';
import { AdminSidebar } from './Dashboard';
import api from '../../utils/axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function DocBadge({ valide }) {
  if (valide === null || valide === undefined) return <span className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded-full">Non vérifié</span>;
  if (valide === 1 || valide === true) return <span className="text-xs px-1.5 py-0.5 bg-green-100 text-green-700 rounded-full">✓ Valide</span>;
  return <span className="text-xs px-1.5 py-0.5 bg-red-100 text-red-700 rounded-full">✗ Refusé</span>;
}

function ImageZoomModal({ src, alt, onClose }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="relative max-w-2xl w-full" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute -top-10 right-0 text-white hover:text-gray-300 transition-colors">
          <X className="w-6 h-6" />
        </button>
        <img src={src} alt={alt} className="w-full rounded-2xl shadow-2xl" />
        <p className="text-white text-center text-sm mt-3 opacity-70">{alt}</p>
      </motion.div>
    </div>
  );
}

function DocumentCard({ title, src, valide, subtitle, onValider, onRefuser, loading }) {
  const [zoom, setZoom] = useState(false);

  if (!src) {
    return (
      <div className="border-2 border-dashed border-gray-200 dark:border-gray-600 rounded-xl p-4 text-center">
        <FileText className="w-8 h-8 text-gray-300 mx-auto mb-1" />
        <p className="text-xs text-gray-400">{title}</p>
        <p className="text-xs text-red-400 font-medium mt-0.5">Non fourni</p>
      </div>
    );
  }

  return (
    <>
      <div className="border border-gray-200 dark:border-gray-600 rounded-xl overflow-hidden">
        <div className="relative group cursor-pointer" onClick={() => setZoom(true)}>
          <img src={src} alt={title} className="w-full h-32 object-cover" />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center">
            <ZoomIn className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </div>
        <div className="p-2.5">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{title}</span>
            <DocBadge valide={valide} />
          </div>
          {subtitle && (
            <p className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 rounded-lg px-2 py-1 mb-2 truncate" title={subtitle}>
              {subtitle}
            </p>
          )}
          <div className="flex gap-1.5">
            <button
              onClick={onRefuser}
              disabled={loading}
              className="flex-1 py-1.5 text-xs font-semibold border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              Refuser
            </button>
            <button
              onClick={onValider}
              disabled={loading}
              className="flex-1 py-1.5 text-xs font-semibold bg-[#00B894] text-white rounded-lg hover:bg-[#00a382] transition-colors disabled:opacity-50"
            >
              Valider
            </button>
          </div>
        </div>
      </div>
      <AnimatePresence>
        {zoom && <ImageZoomModal src={src} alt={title} onClose={() => setZoom(false)} />}
      </AnimatePresence>
    </>
  );
}

function ConducteurDetailModal({ conducteurId, onClose, onRefetch }) {
  const [cond, setCond] = useState(null);
  const [loading, setLoading] = useState(true);
  const [docLoading, setDocLoading] = useState(false);

  useEffect(() => {
    fetchDetails();
  }, [conducteurId]);

  const fetchDetails = () => {
    setLoading(true);
    api.get(`/api/admin/conducteurs/${conducteurId}/details`)
      .then(r => setCond(r.data))
      .catch(() => toast.error('Erreur chargement.'))
      .finally(() => setLoading(false));
  };

  const handleDoc = async (document, valide) => {
    let raison = null;
    if (!valide) {
      raison = window.prompt(`Raison du refus pour ${document} (optionnel) :`);
      if (raison === null) return; // annulé
    }
    setDocLoading(true);
    try {
      await api.put(`/api/admin/conducteurs/${conducteurId}/valider-document`, { document, valide, raison });
      toast.success(`${document} ${valide ? 'validé' : 'refusé'}.`);
      fetchDetails();
      onRefetch();
    } catch (e) {
      toast.error('Erreur.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleValiderTout = async () => {
    setDocLoading(true);
    try {
      for (const doc of ['cin', 'permis', 'voiture', 'selfie']) {
        await api.put(`/api/admin/conducteurs/${conducteurId}/valider-document`, { document: doc, valide: true });
      }
      toast.success('Tous les documents validés !');
      fetchDetails();
      onRefetch();
    } catch (e) {
      toast.error('Erreur.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleRefuserAvecMotif = async () => {
    const raison = window.prompt('Motif de refus global (obligatoire) :');
    if (!raison?.trim()) return;
    try {
      await api.put(`/api/admin/conducteurs/${conducteurId}/refuser`, { raison });
      toast.success('Demande refusée.');
      onRefetch();
      onClose();
    } catch (e) {
      toast.error('Erreur.');
    }
  };

  const docs = cond ? [
    {
      key: 'cin',
      title: 'Photo CIN',
      src: cond.photo_cin_recto ? `${API_URL}/uploads/divers/${cond.photo_cin_recto}` : null,
      valide: !!cond.photo_cin_recto,
      subtitle: cond.numero_cin ? `CIN : ${cond.numero_cin}` : null,
    },
    {
      key: 'permis',
      title: 'Permis de conduire',
      src: cond.photo_permis ? `${API_URL}/uploads/permis/${cond.photo_permis}` : null,
      valide: cond.permis_valide,
      subtitle: cond.numero_permis ? `Permis : ${cond.numero_permis}` : null,
    },
    {
      key: 'voiture',
      title: 'Photo voiture',
      src: cond.photo_voiture ? `${API_URL}/uploads/voitures/${cond.photo_voiture}` : null,
      valide: cond.voiture_valide,
      subtitle: cond.numero_plaque
        ? [cond.numero_plaque, cond.marque_voiture, cond.modele_voiture, cond.couleur_voiture].filter(Boolean).join(' · ')
        : null,
    },
    {
      key: 'selfie',
      title: 'Selfie',
      src: cond.selfie_cin ? `${API_URL}/uploads/divers/${cond.selfie_cin}` : null,
      valide: !!cond.selfie_cin,
      subtitle: (cond.prenom || cond.nom) ? `${cond.prenom ?? ''} ${cond.nom ?? ''}`.trim() : null,
    },
  ] : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white dark:bg-gray-800 rounded-2xl max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800 z-10">
          <h3 className="font-bold text-gray-900 dark:text-white">Détails conducteur</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-[#00B894] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : cond ? (
          <div className="p-5 space-y-5">
            {/* Profil */}
            <div className="flex items-center gap-4">
              {cond.photo_profil ? (
                <img src={`${API_URL}/uploads/profiles/${cond.photo_profil}`} alt="" className="w-16 h-16 rounded-2xl object-cover" />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-[#1A2E4A] flex items-center justify-center">
                  <span className="text-white font-black text-xl">{cond.prenom?.[0]}{cond.nom?.[0]}</span>
                </div>
              )}
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white text-lg">{cond.prenom} {cond.nom}</h4>
                <p className="text-sm text-gray-400">{cond.email}</p>
                <p className="text-sm text-gray-400">{cond.telephone}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold mt-1 inline-block ${
                  cond.statut_verification === 'vérifié' ? 'bg-green-100 text-green-700' :
                  cond.statut_verification === 'refusé' ? 'bg-red-100 text-red-700' :
                  'bg-amber-100 text-amber-700'
                }`}>{cond.statut_verification}</span>
              </div>
              {cond.note_moyenne > 0 && (
                <div className="ml-auto flex items-center gap-1">
                  <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                  <span className="font-black text-gray-900 dark:text-white text-lg">{parseFloat(cond.note_moyenne).toFixed(1)}</span>
                </div>
              )}
            </div>

            {/* Voiture */}
            {cond.marque_voiture && (
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-700 rounded-xl p-3">
                <Car className="w-4 h-4 text-[#00B894]" />
                <span>{cond.marque_voiture} {cond.modele_voiture} {cond.annee_voiture} · {cond.couleur_voiture} · {cond.numero_plaque}</span>
              </div>
            )}

            {/* Documents */}
            <div>
              <h5 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Documents à vérifier</h5>
              <div className="grid grid-cols-2 gap-3">
                {docs.map(({ key, title, src, valide, subtitle }) => (
                  <DocumentCard
                    key={key}
                    title={title}
                    src={src}
                    valide={valide}
                    subtitle={subtitle}
                    loading={docLoading}
                    onValider={() => handleDoc(key, true)}
                    onRefuser={() => handleDoc(key, false)}
                  />
                ))}
              </div>
            </div>

            {/* Raison refus */}
            {cond.refus_raison && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl p-3">
                <p className="text-xs font-bold text-red-600 dark:text-red-400 mb-1">Motif de refus précédent</p>
                <p className="text-sm text-red-700 dark:text-red-300">{cond.refus_raison}</p>
              </div>
            )}

            {/* Trajets */}
            {cond.trajets?.length > 0 && (
              <div>
                <h5 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Derniers trajets</h5>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {cond.trajets.map(t => (
                    <div key={t.id} className="flex items-center justify-between text-sm bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-2">
                      <span className="text-gray-700 dark:text-gray-300">{t.depart} → {t.arrivee}</span>
                      <span className="text-gray-400 text-xs">{new Date(t.date_depart).toLocaleDateString('fr-TN')}</span>
                      <span className="text-[#00B894] text-xs font-semibold">{t.nb_passagers} pass.</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Évaluations */}
            {cond.evaluations?.length > 0 && (
              <div>
                <h5 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Évaluations reçues</h5>
                <div className="space-y-2 max-h-36 overflow-y-auto">
                  {cond.evaluations.map((e, i) => (
                    <div key={i} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-2.5">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="flex gap-0.5">
                          {[1,2,3,4,5].map(n => (
                            <Star key={n} className={`w-3 h-3 ${n <= e.note ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                          ))}
                        </div>
                        <span className="text-xs text-gray-400">{e.prenom} {e.nom}</span>
                      </div>
                      {e.commentaire && <p className="text-xs text-gray-600 dark:text-gray-400 italic">"{e.commentaire}"</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions globales */}
            <div className="flex gap-3 pt-2 border-t border-gray-100 dark:border-gray-700">
              <button
                onClick={handleRefuserAvecMotif}
                disabled={docLoading}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 border border-red-200 text-red-600 rounded-xl text-sm font-semibold hover:bg-red-50 transition-colors disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" /> Refuser tout
              </button>
              <button
                onClick={handleValiderTout}
                disabled={docLoading}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-[#00B894] text-white rounded-xl text-sm font-semibold hover:bg-[#00a382] transition-colors disabled:opacity-50"
              >
                <CheckCircle className="w-4 h-4" /> Valider tout
              </button>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-gray-400">Conducteur introuvable.</div>
        )}
      </motion.div>
    </div>
  );
}

export default function AdminConducteurs() {
  const [conducteurs, setConducteurs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => { fetchConducteurs(); }, []);

  const fetchConducteurs = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/admin/conducteurs/pending');
      setConducteurs(data);
    } catch (e) {
      toast.error('Erreur chargement.');
    } finally {
      setLoading(false);
    }
  };

  const handleValider = async (id) => {
    try {
      await api.put(`/api/admin/conducteurs/${id}/valider`);
      toast.success('Conducteur validé.');
      fetchConducteurs();
    } catch (e) {
      toast.error('Erreur validation.');
    }
  };

  const handleRefuser = async (id) => {
    const raison = window.prompt('Raison du refus (optionnel) :');
    try {
      await api.put(`/api/admin/conducteurs/${id}/refuser`, { raison });
      toast.success('Demande refusée.');
      fetchConducteurs();
    } catch (e) {
      toast.error('Erreur refus.');
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 lg:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Conducteurs en attente</h1>
            <p className="text-gray-400 text-sm mt-1">{conducteurs.length} demande(s) à traiter</p>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-4 border-[#00B894] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : conducteurs.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-200 dark:border-gray-700">
              <CheckCircle className="w-12 h-12 text-[#00B894] mx-auto mb-3" />
              <p className="text-gray-500 font-medium">Aucune demande en attente</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {conducteurs.map((c, i) => (
                <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                  className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-200 dark:border-gray-700 shadow-sm">
                  <div className="flex items-start gap-3 mb-4">
                    {c.photo_profil ? (
                      <img src={`${API_URL}/uploads/profiles/${c.photo_profil}`} alt="" className="w-12 h-12 rounded-xl object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#1A2E4A] flex items-center justify-center">
                        <span className="text-white font-bold">{c.prenom?.[0]}{c.nom?.[0]}</span>
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="font-bold text-gray-900 dark:text-white">{c.prenom} {c.nom}</p>
                      <p className="text-sm text-gray-400">{c.email}</p>
                      <p className="text-sm text-gray-400">{c.telephone}</p>
                    </div>
                    <span className="text-xs px-2 py-1 bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 rounded-full font-medium">
                      En attente
                    </span>
                  </div>

                  {c.marque_voiture && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-700 rounded-lg p-2.5 mb-3">
                      <Car className="w-4 h-4 text-[#00B894]" />
                      {c.marque_voiture} {c.modele_voiture} {c.annee_voiture} · {c.couleur_voiture} · {c.numero_plaque}
                    </div>
                  )}

                  {/* État documents */}
                  <div className="grid grid-cols-4 gap-1.5 mb-3">
                    {[
                      { label: 'CIN', has: !!c.photo_cin_recto },
                      { label: 'Permis', has: !!c.photo_permis },
                      { label: 'Voiture', has: !!c.photo_voiture },
                      { label: 'Selfie', has: !!c.selfie_cin }
                    ].map(({ label, has }) => (
                      <div key={label} className={`text-center text-xs py-1 rounded-lg font-medium ${
                        has ? 'bg-green-50 text-green-700 dark:bg-green-900/20' : 'bg-red-50 text-red-600 dark:bg-red-900/20'
                      }`}>
                        {has ? '✓' : '✗'} {label}
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedId(c.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      <Eye className="w-4 h-4" /> Voir détails
                    </button>
                    <button onClick={() => handleRefuser(c.id)}
                      className="flex items-center justify-center gap-1 px-3 py-2.5 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 rounded-xl text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                      <XCircle className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleValider(c.id)}
                      className="flex items-center justify-center gap-1 px-3 py-2.5 bg-[#00B894] hover:bg-[#00a382] text-white rounded-xl text-sm font-semibold transition-colors">
                      <CheckCircle className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </main>

      <AnimatePresence>
        {selectedId && (
          <ConducteurDetailModal
            conducteurId={selectedId}
            onClose={() => setSelectedId(null)}
            onRefetch={fetchConducteurs}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
