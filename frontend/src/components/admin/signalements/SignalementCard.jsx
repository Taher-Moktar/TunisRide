import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Phone, ChevronDown, ChevronUp } from 'lucide-react';
import { ACTIONS, RAISON_LABELS } from './utils';

const STATUT_CONFIG = {
  en_attente: { label: 'En attente',  color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  averti:     { label: 'Averti',      color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
  suspendu:   { label: 'Suspendu',    color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  bloqué:     { label: 'Bloque',      color: 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900' },
  classé:     { label: 'Classe',      color: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400' },
  traité:     { label: 'Traite',      color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' }
};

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

export default SignalementCard;
