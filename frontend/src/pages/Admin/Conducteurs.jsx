import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, Car, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminSidebar from '../../components/admin/AdminSidebar';
import api from '../../utils/axios';
import { API_URL } from '../../config';
import ConducteurDetailModal from '../../components/admin/conducteurs/ConducteurDetailModal';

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
