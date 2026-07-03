import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle, AlertTriangle, Phone, Flag, Ban, Shield,
  X, Loader, User, ChevronDown, ChevronUp, Info
} from 'lucide-react';
import toast from 'react-hot-toast';
import { AdminSidebar } from './Dashboard';
import api from '../../utils/axios';

const RAISON_LABELS = {
  dangereux:       'Conduite dangereuse',
  retard:          'Retard important',
  irresponsable:   'Comportement irrespectueux',
  harcelement:     'Harcelement',
  prix_different:  'Prix different du convenu',
  arnaque:         'Arnaque'
};

const STATUT_CONFIG = {
  en_attente: { label: 'En attente',  color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  averti:     { label: 'Averti',      color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
  suspendu:   { label: 'Suspendu',    color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  bloqué:     { label: 'Bloque',      color: 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900' },
  classé:     { label: 'Classe',      color: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400' },
  traité:     { label: 'Traite',      color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' }
};

const ACTIONS = [
  {
    key: 'avertir',
    label: 'Avertir le conducteur',
    icon: Flag,
    color: 'bg-amber-500 hover:bg-amber-600',
    description: 'Un email d\'avertissement sera envoye au conducteur.'
  },
  {
    key: 'suspendre',
    label: 'Suspendre le compte',
    icon: Ban,
    color: 'bg-red-500 hover:bg-red-600',
    description: 'Le compte sera suspendu et un email envoye. Action reversible.'
  },
  {
    key: 'bloquer',
    label: 'Bloquer definitivement',
    icon: Shield,
    color: 'bg-gray-900 hover:bg-black',
    description: 'Blocage definitif du compte + email. Action irreversible.'
  },
  {
    key: 'classer',
    label: 'Classer sans suite',
    icon: CheckCircle,
    color: 'bg-gray-500 hover:bg-gray-600',
    description: 'Le signalement sera ferme sans action.'
  }
];

function ActionModal({ signalement, action, onConfirm, onClose }) {
  const [note, setNote] = useState('');
  const [dureeSelect, setDureeSelect] = useState('7');
  const [customDays, setCustomDays] = useState('');
  const [loading, setLoading] = useState(false);
  const actionCfg = ACTIONS.find(a => a.key === action);
  const ActionIcon = actionCfg?.icon || Flag;

  const getDureeJours = () => {
    if (dureeSelect === 'custom') {
      const val = parseInt(customDays, 10);
      return isNaN(val) || val < 1 ? null : val;
    }
    return parseInt(dureeSelect, 10);
  };

  const submit = async () => {
    if (!note.trim()) {
      toast.error('La note admin est obligatoire.');
      return;
    }
    if (action === 'suspendre') {
      const duree = getDureeJours();
      if (!duree) {
        toast.error('Durée invalide (minimum 1 jour).');
        return;
      }
    }
    setLoading(true);
    try {
      await onConfirm(action, note.trim(), action === 'suspendre' ? getDureeJours() : undefined);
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
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${actionCfg?.color?.split(' ')[0]} bg-opacity-20`}>
              <ActionIcon className="w-4 h-4 text-gray-700 dark:text-gray-300" />
            </div>
            <h3 className="font-bold text-gray-900 dark:text-white text-sm">{actionCfg?.label}</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Infos signalement */}
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 mb-3 text-xs text-gray-600 dark:text-gray-400">
          <p>Conducteur : <span className="font-semibold text-gray-900 dark:text-white">{signalement.reported_prenom} {signalement.reported_nom}</span></p>
          <p className="mt-0.5">Motif : <span className="font-medium">{RAISON_LABELS[signalement.raison] || signalement.raison}</span></p>
        </div>

        {/* Description action */}
        <div className="flex items-start gap-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-3 mb-4">
          <Info className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-blue-700 dark:text-blue-300">{actionCfg?.description}</p>
        </div>

        {/* Durée suspension — visible uniquement pour l'action 'suspendre' */}
        {action === 'suspendre' && (
          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
              Durée de suspension
            </label>
            <select
              value={dureeSelect}
              onChange={e => setDureeSelect(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1A2E4A]"
            >
              <option value="3">3 jours</option>
              <option value="7">7 jours</option>
              <option value="15">15 jours</option>
              <option value="30">30 jours</option>
              <option value="custom">Durée personnalisée</option>
            </select>
            {dureeSelect === 'custom' && (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  value={customDays}
                  onChange={e => setCustomDays(e.target.value)}
                  placeholder="Nombre de jours"
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1A2E4A]"
                />
                <span className="text-sm text-gray-500 dark:text-gray-400">jours</span>
              </div>
            )}
          </div>
        )}

        <textarea
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="Note admin obligatoire (visible en interne uniquement)..."
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#1A2E4A] mb-4"
        />

        <div className="flex gap-2">
          <button onClick={onClose} disabled={loading}
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50">
            Annuler
          </button>
          <button onClick={submit} disabled={loading}
            className={`flex-1 px-3 py-2 ${actionCfg?.color} text-white rounded-xl text-sm font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5`}>
            {loading && <Loader className="w-3.5 h-3.5 animate-spin" />}
            Confirmer
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function SignalementCard({ s, onAction }) {
  const [expanded, setExpanded] = useState(false);
  const statutCfg = STATUT_CONFIG[s.statut] || STATUT_CONFIG.en_attente;
  const isPending = s.statut === 'en_attente';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white dark:bg-gray-800 rounded-xl border shadow-sm overflow-hidden ${
        isPending ? 'border-orange-200 dark:border-orange-800' : 'border-gray-200 dark:border-gray-700'
      }`}
    >
      {/* Ligne principale */}
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
            isPending ? 'bg-orange-100 dark:bg-orange-900/30' : 'bg-gray-100 dark:bg-gray-700'
          }`}>
            <AlertTriangle className={`w-4 h-4 ${isPending ? 'text-orange-500' : 'text-gray-400'}`} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-sm font-semibold text-gray-900 dark:text-white">
                {s.reporter_prenom} {s.reporter_nom}
              </span>
              <span className="text-gray-400 text-xs">a signale</span>
              <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                {s.reported_prenom} {s.reported_nom}
              </span>
              {s.nombre_signalements > 1 && (
                <span className="text-xs px-1.5 py-0.5 bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400 rounded-full font-bold">
                  {s.nombre_signalements} signalements
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs px-2 py-0.5 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-full font-medium">
                {RAISON_LABELS[s.raison] || s.raison}
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statutCfg.color}`}>
                {statutCfg.label}
              </span>
              {s.trajet_depart && (
                <span className="text-xs text-gray-400">{s.trajet_depart} → {s.trajet_arrivee}</span>
              )}
            </div>

            <p className="text-xs text-gray-400 mt-1">{new Date(s.created_at).toLocaleDateString('fr-TN')}</p>
          </div>

          {/* Bouton expand */}
          <button onClick={() => setExpanded(v => !v)}
            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 flex-shrink-0">
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Détails expandus */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-gray-100 dark:border-gray-700 overflow-hidden"
          >
            <div className="p-4 bg-gray-50 dark:bg-gray-700/30">
              {/* Description */}
              {s.description && (
                <div className="mb-3">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Description</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 rounded-lg p-2.5 border border-gray-200 dark:border-gray-600">
                    {s.description}
                  </p>
                </div>
              )}

              {/* Note admin */}
              {s.note_admin && (
                <div className="mb-3">
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Note admin</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 italic bg-white dark:bg-gray-700 rounded-lg p-2 border border-gray-200 dark:border-gray-600">
                    {s.note_admin}
                  </p>
                </div>
              )}

              {/* Contact conducteur */}
              {s.reported_telephone && (
                <div className="mb-3">
                  <a href={`tel:+216${s.reported_telephone}`}
                    className="inline-flex items-center gap-1.5 text-xs text-[#00B894] hover:underline font-semibold">
                    <Phone className="w-3.5 h-3.5" />
                    Contacter le conducteur (+216 {s.reported_telephone})
                  </a>
                </div>
              )}

              {/* Statut conducteur */}
              {s.reported_statut && s.reported_statut !== 'actif' && (
                <p className="text-xs text-gray-400 mb-3">
                  Statut compte conducteur : <span className="font-semibold text-red-500">{s.reported_statut}</span>
                </p>
              )}

              {/* Actions */}
              {isPending && (
                <div className="grid grid-cols-2 gap-2">
                  {ACTIONS.map(action => {
                    const Icon = action.icon;
                    return (
                      <button key={action.key}
                        onClick={() => onAction(s, action.key)}
                        className={`flex items-center justify-center gap-1.5 px-3 py-2 ${action.color} text-white rounded-lg text-xs font-semibold transition-colors`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {action.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function AdminSignalements() {
  const [signalements, setSignalements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionModal, setActionModal] = useState(null); // { signalement, action }

  useEffect(() => { fetchSignalements(); }, []);

  const fetchSignalements = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/admin/signalements');
      setSignalements(data);
    } catch (e) {
      toast.error('Erreur chargement.');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action, note, duree_jours) => {
    try {
      const body = { action, note_admin: note };
      if (action === 'suspendre' && duree_jours) body.duree_jours = duree_jours;
      await api.put(`/api/admin/signalements/${actionModal.signalement.id}/action`, body);
      toast.success('Action effectuee avec succes.');
      setActionModal(null);
      fetchSignalements();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Erreur.');
      throw e;
    }
  };

  const pending = signalements.filter(s => s.statut === 'en_attente').length;

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 lg:p-8">

          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Signalements conducteurs</h1>
                {pending > 0 && (
                  <span className="px-2.5 py-1 bg-orange-500 text-white text-xs font-bold rounded-full">
                    {pending} en attente
                  </span>
                )}
              </div>
              <p className="text-gray-400 text-sm mt-1">
                {signalements.length} signalement{signalements.length > 1 ? 's' : ''} au total
              </p>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-3">
              {signalements.map(s => (
                <SignalementCard
                  key={s.id}
                  s={s}
                  onAction={(sig, action) => setActionModal({ signalement: sig, action })}
                />
              ))}
              {signalements.length === 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-200 dark:border-gray-700">
                  <CheckCircle className="w-12 h-12 text-[#00B894] mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">Aucun signalement</p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Modal action */}
      <AnimatePresence>
        {actionModal && (
          <ActionModal
            signalement={actionModal.signalement}
            action={actionModal.action}
            onConfirm={handleAction}
            onClose={() => setActionModal(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
