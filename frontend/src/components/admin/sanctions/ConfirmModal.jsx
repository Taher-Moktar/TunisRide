import { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, ShieldCheck, CheckCircle, RefreshCw } from 'lucide-react';

// Modal confirmation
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

export default ConfirmModal;
