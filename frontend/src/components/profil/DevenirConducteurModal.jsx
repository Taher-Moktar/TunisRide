import { useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/axios';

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

export default DevenirConducteurModal;
