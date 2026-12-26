import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../utils/axios';
import { X, Navigation } from 'lucide-react';

function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function CreateTrajetModal({ gouvernorats, onClose, onCreated }) {
  const [form, setForm] = useState({
    gouvernorat_depart_id: '', gouvernorat_arrivee_id: '',
    arret_depart_id: '', arret_arrivee_id: '',
    date_depart: '', heure_depart: '', places_total: 3, prix: '', description: '',
    adresse_depart: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [arretsByGouv, setArretsByGouv] = useState({});
  const [geoLoading, setGeoLoading] = useState(false);

  useEffect(() => {
    api.get('/api/trajets/arrets').then(r => {
      const grouped = {};
      (r.data || []).forEach(a => {
        if (!grouped[a.gouvernorat_id]) grouped[a.gouvernorat_id] = [];
        grouped[a.gouvernorat_id].push(a);
      });
      setArretsByGouv(grouped);
    }).catch(() => {});
  }, []);

  const handleGeoDepart = () => {
    if (!form.gouvernorat_depart_id) { setError('Choisissez d\'abord le gouvernorat de départ.'); return; }
    if (!navigator.geolocation) { setError('Géolocalisation non supportée.'); return; }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(pos => {
      const { latitude, longitude } = pos.coords;
      const arrets = arretsByGouv[form.gouvernorat_depart_id] || [];
      if (!arrets.length) { setGeoLoading(false); return; }
      let nearest = arrets[0];
      let minDist = haversine(latitude, longitude, arrets[0].latitude, arrets[0].longitude);
      arrets.forEach(a => {
        const d = haversine(latitude, longitude, a.latitude, a.longitude);
        if (d < minDist) { minDist = d; nearest = a; }
      });
      setForm(p => ({ ...p, arret_depart_id: String(nearest.id) }));
      setGeoLoading(false);
    }, () => { setError('Impossible d\'obtenir votre position.'); setGeoLoading(false); });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.gouvernorat_depart_id || !form.gouvernorat_arrivee_id || !form.date_depart || !form.heure_depart || !form.prix) {
      setError('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    setLoading(true);
    try {
      const payload = { ...form };
      if (!payload.arret_depart_id) delete payload.arret_depart_id;
      if (!payload.arret_arrivee_id) delete payload.arret_arrivee_id;
      await api.post('/api/trajets', payload);
      onCreated();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la creation.');
    } finally {
      setLoading(false);
    }
  };

  const arretsDepart = arretsByGouv[form.gouvernorat_depart_id] || [];
  const arretsArrivee = arretsByGouv[form.gouvernorat_arrivee_id] || [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">Proposer un trajet</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Gouvernorat départ */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Gouvernorat de départ *</label>
            <select
              value={form.gouvernorat_depart_id}
              onChange={e => setForm(p => ({ ...p, gouvernorat_depart_id: e.target.value, arret_depart_id: '' }))}
              className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
            >
              <option value="">Choisir...</option>
              {gouvernorats.map(g => <option key={g.id} value={g.id}>{g.nom}</option>)}
            </select>
          </div>

          {/* Point de départ précis (texte libre) */}
          {form.gouvernorat_depart_id && (
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Point de départ précis <span className="text-gray-400 font-normal">(optionnel)</span></label>
              <input
                type="text"
                value={form.adresse_depart}
                onChange={e => setForm(p => ({ ...p, adresse_depart: e.target.value }))}
                placeholder="Ex: Gare de Sfax, Café Saf Saf, Place Bab Bhar..."
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
              />
            </div>
          )}

          {/* Arrêt départ */}
          {form.gouvernorat_depart_id && arretsDepart.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Point de départ précis</label>
                <button
                  type="button"
                  onClick={handleGeoDepart}
                  disabled={geoLoading}
                  className="flex items-center gap-1 text-xs text-[#00B894] hover:text-[#00a382] disabled:opacity-50"
                >
                  <Navigation className="w-3 h-3" />
                  {geoLoading ? 'Localisation...' : 'Ma position'}
                </button>
              </div>
              <select
                value={form.arret_depart_id}
                onChange={e => setForm(p => ({ ...p, arret_depart_id: e.target.value }))}
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
              >
                <option value="">Arrêt (optionnel)</option>
                {arretsDepart.map(a => <option key={a.id} value={a.id}>{a.nom}</option>)}
              </select>
            </div>
          )}

          {/* Gouvernorat arrivée */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Gouvernorat d'arrivée *</label>
            <select
              value={form.gouvernorat_arrivee_id}
              onChange={e => setForm(p => ({ ...p, gouvernorat_arrivee_id: e.target.value, arret_arrivee_id: '' }))}
              className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
            >
              <option value="">Choisir...</option>
              {gouvernorats.map(g => <option key={g.id} value={g.id}>{g.nom}</option>)}
            </select>
          </div>

          {/* Arrêt arrivée */}
          {form.gouvernorat_arrivee_id && arretsArrivee.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Point d'arrivée précis</label>
              <select
                value={form.arret_arrivee_id}
                onChange={e => setForm(p => ({ ...p, arret_arrivee_id: e.target.value }))}
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
              >
                <option value="">Arrêt (optionnel)</option>
                {arretsArrivee.map(a => <option key={a.id} value={a.id}>{a.nom}</option>)}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Date *</label>
              <input type="date" value={form.date_depart} onChange={e => setForm(p => ({ ...p, date_depart: e.target.value }))}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Heure *</label>
              <input type="time" value={form.heure_depart} onChange={e => setForm(p => ({ ...p, heure_depart: e.target.value }))}
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Prix (TND) *</label>
              <input type="number" step="0.001" min="0" value={form.prix} onChange={e => setForm(p => ({ ...p, prix: e.target.value }))}
                placeholder="Ex: 25.000"
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Places *</label>
              <select value={form.places_total} onChange={e => setForm(p => ({ ...p, places_total: parseInt(e.target.value) }))}
                className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]">
                {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} place{n > 1 ? 's' : ''}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
            <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              placeholder="Informations complementaires..."
              rows={2}
              className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894] resize-none" />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
              Annuler
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-[#00B894] hover:bg-[#00a382] text-white rounded-lg text-sm font-bold transition-colors disabled:opacity-50">
              {loading ? 'Creation...' : 'Publier le trajet'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

export default CreateTrajetModal;
