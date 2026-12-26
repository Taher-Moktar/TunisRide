import { useState, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminSidebar from '../../components/admin/AdminSidebar';
import api from '../../utils/axios';
import SignalementCard from '../../components/admin/signalements/SignalementCard';
import ActionModal from '../../components/admin/signalements/ActionModal';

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
