import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Phone, Calendar, Camera, User } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/axios';
import { useAuth } from '../context/AuthContext';

export default function CompleteProfileModal({ onComplete }) {
  const { fetchProfile } = useAuth();
  const [form, setForm] = useState({ telephone: '', date_naissance: '' });
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const fileRef = useRef();

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors(prev => ({ ...prev, [e.target.name]: '' }));
  };

  const handlePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const validate = () => {
    const errs = {};
    if (!form.telephone.trim()) errs.telephone = 'Le numéro de téléphone est obligatoire.';
    if (!form.date_naissance) errs.date_naissance = 'La date de naissance est obligatoire.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      if (photo) {
        const formData = new FormData();
        formData.append('photo_profil', photo);
        await api.post('/api/users/upload-photo', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      await api.put('/api/users/profile', {
        telephone: form.telephone,
        date_naissance: form.date_naissance
      });

      await fetchProfile();
      toast.success('Profil complété avec succès !');
      onComplete();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la mise à jour du profil.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8"
      >
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-blue-100 rounded-xl">
            <User className="w-6 h-6 text-blue-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Complétez votre profil</h2>
        </div>
        <p className="text-sm text-gray-500 mb-6">
          Ces informations sont nécessaires pour utiliser TunisRide.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Photo de profil */}
          <div className="flex flex-col items-center gap-3">
            <div
              className="relative w-20 h-20 rounded-full bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center cursor-pointer overflow-hidden hover:border-blue-400 transition-colors"
              onClick={() => fileRef.current.click()}
            >
              {photoPreview ? (
                <img src={photoPreview} alt="preview" className="w-full h-full object-cover" />
              ) : (
                <Camera className="w-7 h-7 text-gray-400" />
              )}
            </div>
            <button
              type="button"
              onClick={() => fileRef.current.click()}
              className="text-sm text-blue-600 hover:underline"
            >
              {photoPreview ? 'Changer la photo' : 'Ajouter une photo (optionnel)'}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhoto}
            />
          </div>

          {/* Téléphone */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Numéro de téléphone <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="tel"
                name="telephone"
                value={form.telephone}
                onChange={handleChange}
                placeholder="Ex: 22 123 456"
                className={`w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.telephone ? 'border-red-400' : 'border-gray-300'
                }`}
              />
            </div>
            {errors.telephone && <p className="text-xs text-red-500 mt-1">{errors.telephone}</p>}
          </div>

          {/* Date de naissance */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date de naissance <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="date"
                name="date_naissance"
                value={form.date_naissance}
                onChange={handleChange}
                max={new Date(Date.now() - 18 * 365.25 * 24 * 3600 * 1000).toISOString().split('T')[0]}
                className={`w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.date_naissance ? 'border-red-400' : 'border-gray-300'
                }`}
              />
            </div>
            {errors.date_naissance && <p className="text-xs text-red-500 mt-1">{errors.date_naissance}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? 'Enregistrement...' : 'Enregistrer et continuer'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
