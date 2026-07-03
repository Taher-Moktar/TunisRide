import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Star, Car, Shield, Award, Phone, MessageCircle,
  ArrowLeft, Calendar, Clock, MapPin, ChevronRight, Users, MessageSquare,
  AlertTriangle, ChevronLeft
} from 'lucide-react';
import api from '../utils/axios';
import { useMessages } from '../context/MessageContext';
import { useAuth } from '../context/AuthContext';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const SIGNALEMENT_LABELS = {
  conduite_dangereuse: 'Conduite dangereuse',
  irresponsable: 'Comportement irresponsable',
  harcelement: 'Harcèlement',
  arnaque: 'Arnaque / Escroquerie',
  autre: 'Autre',
};

function StarRating({ note, total }) {
  return (
    <div className="flex items-center gap-1.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-5 h-5 ${i <= Math.round(note) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
      ))}
      <span className="font-bold text-gray-900 dark:text-white ml-1">{parseFloat(note || 0).toFixed(1)}</span>
      {total !== undefined && <span className="text-gray-400 text-sm">({total} avis)</span>}
    </div>
  );
}

function StarMini({ note }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-3 h-3 ${i <= note ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
      ))}
    </div>
  );
}

function NoteChart({ evaluations }) {
  const counts = [5,4,3,2,1].map(n => ({
    note: n,
    count: evaluations.filter(e => e.note === n).length
  }));
  const max = Math.max(...counts.map(c => c.count), 1);
  return (
    <div className="space-y-1.5 mb-4">
      {counts.map(({ note, count }) => (
        <div key={note} className="flex items-center gap-2 text-xs">
          <span className="w-3 text-right text-gray-500">{note}</span>
          <Star className="w-3 h-3 text-amber-400 fill-amber-400 flex-shrink-0" />
          <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-amber-400 h-2 rounded-full transition-all"
              style={{ width: `${(count / max) * 100}%` }}
            />
          </div>
          <span className="w-4 text-gray-400">{count}</span>
        </div>
      ))}
    </div>
  );
}

const PAGE_SIZE = 10;

export default function ProfilPublic() {
  const { id } = useParams();
  const { user } = useAuth();
  const { openChatWith } = useMessages();
  const [profil, setProfil] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterNote, setFilterNote] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.get(`/api/users/${id}/profil-public`)
      .then(r => setProfil(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-10 h-10 border-4 border-[#00B894] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!profil) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 font-medium">Profil introuvable.</p>
          <Link to="/trajets" className="text-[#00B894] text-sm hover:underline mt-2 inline-block">Retour aux trajets</Link>
        </div>
      </div>
    );
  }

  const niveauColors = { bronze: '#cd7f32', argent: '#C0C0C0', or: '#FFD700' };
  const tel = profil.telephone?.replace(/^0/, '');
  const waLink = tel
    ? `https://wa.me/216${tel}?text=${encodeURIComponent(`Bonjour, je vous contacte via TunisRide`)}`
    : null;

  const evaluations = profil.evaluations || [];
  const signalements = profil.signalements || [];
  const nb_signalements_total = profil.nb_signalements_total || 0;
  const nb_annules = profil.nb_annules || 0;

  const filteredEvals = filterNote > 0 ? evaluations.filter(e => e.note === filterNote) : evaluations;
  const totalPages = Math.ceil(filteredEvals.length / PAGE_SIZE);
  const pagedEvals = filteredEvals.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleFilterNote = (n) => {
    setFilterNote(n);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <Link to="/trajets" className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-6 text-sm">
          <ArrowLeft className="w-4 h-4" /> Retour aux trajets
        </Link>

        {/* Card profil */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden mb-4"
        >
          <div className="bg-[#1A2E4A] h-24" />
          <div className="px-6 pb-6">
            <div className="flex items-end gap-4 -mt-12 mb-4">
              {profil.photo_profil ? (
                <img src={`${API_URL}/uploads/profiles/${profil.photo_profil}`} alt=""
                  className="w-20 h-20 rounded-2xl object-cover border-4 border-white dark:border-gray-800 shadow-lg" />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-[#1A2E4A] border-4 border-white dark:border-gray-800 flex items-center justify-center shadow-lg">
                  <span className="text-white font-bold text-2xl">{profil.prenom?.[0]}{profil.nom?.[0]}</span>
                </div>
              )}
              <div className="pb-1 flex-1">
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">{profil.prenom} {profil.nom}</h1>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  {profil.niveau_fidelite && (
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold text-white"
                      style={{ background: niveauColors[profil.niveau_fidelite] || '#cd7f32' }}>
                      <Award className="w-3 h-3 inline mr-0.5" />
                      {profil.niveau_fidelite?.charAt(0).toUpperCase() + profil.niveau_fidelite?.slice(1)}
                    </span>
                  )}
                  {profil.statut_verification === 'vérifié' && (
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold text-[#00B894] bg-green-50 dark:bg-green-900/20 flex items-center gap-1">
                      <Shield className="w-3 h-3" /> Vérifié
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Membre depuis {new Date(profil.created_at).toLocaleDateString('fr-TN', { month: 'long', year: 'numeric' })}
                </p>
              </div>
            </div>

            {/* Voiture */}
            {profil.marque_voiture && (
              <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-xl mb-4">
                <Car className="text-[#00B894] w-5 h-5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {profil.marque_voiture} {profil.modele_voiture}
                  </p>
                  <p className="text-xs text-gray-400">{profil.couleur_voiture} · {profil.numero_plaque}</p>
                </div>
                {profil.statut_verification === 'vérifié' && (
                  <div className="flex items-center gap-1 text-xs text-[#00B894] font-medium">
                    <Shield className="w-3.5 h-3.5" /> Vérifié
                  </div>
                )}
              </div>
            )}

            {/* Boutons contact */}
            <div className="flex gap-2 flex-wrap">
              {profil.telephone && (
                <a
                  href={`tel:+216${tel}`}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#00B894] text-white text-sm font-medium hover:bg-[#00a382] transition-colors min-w-[100px]"
                >
                  <Phone className="w-4 h-4" />
                  Appeler
                </a>
              )}
              {waLink && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#25D366] text-white text-sm font-medium hover:bg-[#1cb855] transition-colors min-w-[100px]"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                </a>
              )}
              {user && user.id !== profil.id && (
                <button
                  onClick={() => openChatWith(
                    profil.id,
                    { prenom: profil.prenom, nom: profil.nom, photo_profil: profil.photo_profil }
                  )}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#1A2E4A] text-white text-sm font-medium hover:bg-[#243d5c] transition-colors min-w-[100px]"
                >
                  <MessageSquare className="w-4 h-4" />
                  Envoyer un message
                </button>
              )}
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="grid grid-cols-4 gap-3 mb-4"
        >
          {[
            { label: 'Note moy.', value: profil.note_moyenne ? parseFloat(profil.note_moyenne).toFixed(1) : '—', sub: '/ 5', color: 'text-amber-500' },
            { label: 'Trajets', value: profil.nombre_trajets_effectues || 0, sub: 'effectués', color: 'text-[#00B894]' },
            { label: 'Avis', value: evaluations.length, sub: 'reçus', color: 'text-blue-500' },
            { label: 'Annulés', value: nb_annules, sub: 'trajets', color: nb_annules > 3 ? 'text-red-500' : 'text-gray-500' },
          ].map(s => (
            <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-3 text-center">
              <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-400 leading-tight mt-0.5">{s.label}</p>
              <p className="text-xs text-gray-300 dark:text-gray-600">{s.sub}</p>
            </div>
          ))}
        </motion.div>

        {/* Signalements */}
        {signalements.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-5 mb-4 border border-red-100 dark:border-red-900/30"
          >
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <h2 className="font-bold text-red-600 dark:text-red-400 text-sm">
                Conducteur signalé ({nb_signalements_total} signalement{nb_signalements_total > 1 ? 's' : ''})
              </h2>
            </div>
            <div className="space-y-1.5">
              {signalements.map(s => (
                <div key={s.raison} className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">{SIGNALEMENT_LABELS[s.raison] || s.raison}</span>
                  <span className="font-semibold text-red-500 bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded-full text-xs">
                    ×{s.count}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Trajets disponibles */}
        {profil.trajets_disponibles && profil.trajets_disponibles.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 mb-4"
          >
            <h2 className="font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#00B894]" />
              Trajets disponibles
            </h2>
            <div className="space-y-2">
              {profil.trajets_disponibles.map(t => (
                <Link
                  key={t.id}
                  to={`/trajets`}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-medium text-gray-900 dark:text-white">
                      <span>{t.gouvernorat_depart}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                      <span>{t.gouvernorat_arrivee}</span>
                    </div>
                    {(t.arret_depart_nom || t.arret_arrivee_nom) && (
                      <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5" />
                        {t.arret_depart_nom || '—'} → {t.arret_arrivee_nom || '—'}
                      </p>
                    )}
                    <div className="flex items-center gap-3 text-xs text-gray-400 mt-0.5">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(t.date_depart).toLocaleDateString('fr-TN', { day: 'numeric', month: 'short' })}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {t.heure_depart?.substring(0, 5)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {t.places_disponibles} place{t.places_disponibles > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-[#00B894] text-sm">{t.prix} TND</span>
                </Link>
              ))}
            </div>
          </motion.div>
        )}

        {/* Evaluations */}
        {evaluations.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6"
          >
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-bold text-gray-900 dark:text-white">
                Avis ({evaluations.length})
              </h2>
            </div>

            <NoteChart evaluations={evaluations} />

            {/* Filtre par note */}
            <div className="flex gap-1.5 mb-4 flex-wrap">
              {[0,5,4,3,2,1].map(n => (
                <button
                  key={n}
                  onClick={() => handleFilterNote(n)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                    filterNote === n
                      ? 'bg-[#1A2E4A] text-white'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200'
                  }`}
                >
                  {n === 0 ? 'Tous' : `${n}★`}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {pagedEvals.map((ev, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="border-b border-gray-100 dark:border-gray-700 pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex items-center gap-3 mb-1.5">
                    {ev.evaluateur_photo ? (
                      <img src={`${API_URL}/uploads/profiles/${ev.evaluateur_photo}`} alt=""
                        className="w-9 h-9 rounded-full object-cover" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center">
                        <span className="text-gray-500 text-xs font-bold">{ev.evaluateur_prenom?.[0]}</span>
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {ev.evaluateur_prenom} {ev.evaluateur_nom}
                      </p>
                      <StarMini note={ev.note} />
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(ev.created_at).toLocaleDateString('fr-TN')}
                    </span>
                  </div>
                  {ev.depart && ev.arrivee && (
                    <p className="text-xs text-gray-400 ml-12 mb-1 flex items-center gap-1">
                      <MapPin className="w-2.5 h-2.5" />
                      {ev.depart} → {ev.arrivee}
                    </p>
                  )}
                  {ev.commentaire && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 ml-12 leading-relaxed">{ev.commentaire}</p>
                  )}
                </motion.div>
              ))}
              {filteredEvals.length === 0 && (
                <p className="text-center text-sm text-gray-400 py-4">Aucun avis pour cette note.</p>
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-5 pt-4 border-t border-gray-100 dark:border-gray-700">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-7 h-7 rounded-lg text-xs font-medium transition-colors ${
                      p === page
                        ? 'bg-[#1A2E4A] text-white'
                        : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
