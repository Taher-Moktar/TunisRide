import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Mail, Lock, Phone, Car, Upload, CheckCircle, AlertCircle, Eye, EyeOff, Calendar, CreditCard, Camera, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/axios';

const steps = ['Informations', 'Photo & Securite', 'Confirmation'];

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    nom: '', prenom: '', email: '', telephone: '',
    date_naissance: '', numero_cin: '',
    mot_de_passe: '', confirmation: ''
  });
  const [files, setFiles] = useState({
    photo_profil: null,
    photo_cin: null
  });
  const [previews, setPreviews] = useState({
    photo_profil: null
  });

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleFile = (e) => {
    const { name, files: fl } = e.target;
    const file = fl[0];
    if (!file) return;

    // Validation format et taille
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Format accepté : JPG ou PNG uniquement.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Taille maximale : 2 MB.');
      return;
    }

    setFiles(prev => ({ ...prev, [name]: file }));
    setError('');

    // Preview pour photo profil
    if (name === 'photo_profil') {
      const reader = new FileReader();
      reader.onload = (ev) => setPreviews(prev => ({ ...prev, photo_profil: ev.target.result }));
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setFiles(prev => ({ ...prev, photo_profil: null }));
    setPreviews(prev => ({ ...prev, photo_profil: null }));
  };

  const validateStep1 = () => {
    if (!form.nom || !form.prenom || !form.email) {
      setError('Nom, prénom et email sont obligatoires.');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError('Adresse email invalide.');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!files.photo_profil) {
      setError('Photo de profil obligatoire.');
      return false;
    }
    if (!form.mot_de_passe || !form.confirmation) {
      setError('Veuillez remplir le mot de passe et sa confirmation.');
      return false;
    }
    if (form.mot_de_passe.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return false;
    }
    if (form.mot_de_passe !== form.confirmation) {
      setError('Les mots de passe ne correspondent pas.');
      return false;
    }
    return true;
  };

  const nextStep = () => {
    setError('');
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setStep(prev => prev + 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        if (val && key !== 'confirmation') formData.append(key, val);
      });
      if (files.photo_profil) formData.append('photo_profil', files.photo_profil);
      if (files.photo_cin) formData.append('photo_cin', files.photo_cin);

      const { data } = await api.post('/api/auth/register', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      navigate('/verify-email', { state: { email: data.email || form.email } });
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de l\'inscription.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <Car className="text-[#00B894] w-8 h-8" />
            <span className="text-[#1A2E4A] dark:text-white font-bold text-2xl">TunisRide</span>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Créer un compte</h1>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {steps.map((s, i) => (
            <React.Fragment key={i}>
              <div className="flex items-center gap-1.5">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                  step > i + 1 ? 'bg-[#00B894] text-white' :
                  step === i + 1 ? 'bg-[#1A2E4A] text-white' :
                  'bg-gray-200 dark:bg-gray-700 text-gray-400'
                }`}>
                  {step > i + 1 ? <CheckCircle className="w-4 h-4" /> : i + 1}
                </div>
                <span className={`text-xs font-medium hidden sm:block ${
                  step === i + 1 ? 'text-gray-900 dark:text-white' : 'text-gray-400'
                }`}>{s}</span>
              </div>
              {i < steps.length - 1 && (
                <div className={`flex-1 h-0.5 max-w-12 ${step > i + 1 ? 'bg-[#00B894]' : 'bg-gray-200 dark:bg-gray-700'}`} />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg mb-5">
              <AlertCircle className="text-red-500 w-4 h-4 flex-shrink-0" />
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* Step 1 - Informations */}
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Prénom *</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <input name="prenom" value={form.prenom} onChange={handleChange} placeholder="Mohamed"
                        className="w-full pl-9 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Nom *</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <input name="nom" value={form.nom} onChange={handleChange} placeholder="Ben Ali"
                        className="w-full pl-9 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Email *</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="votre@email.tn"
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Téléphone</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input name="telephone" value={form.telephone} onChange={handleChange} placeholder="2X XXX XXX"
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Date de naissance</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <input type="date" name="date_naissance" value={form.date_naissance} onChange={handleChange}
                        className="w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Num. CIN</label>
                    <div className="relative">
                      <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <input name="numero_cin" value={form.numero_cin} onChange={handleChange} placeholder="12345678"
                        className="w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
                    </div>
                  </div>
                </div>

                {/* Google option */}
                <div className="flex items-center gap-3 pt-2">
                  <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
                  <span className="text-xs text-gray-400 font-medium">OU</span>
                  <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
                </div>
                <a
                  href={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/auth/google`}
                  className="flex items-center justify-center gap-3 w-full py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors text-sm font-medium text-gray-700 dark:text-gray-200"
                >
                  <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
                    <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4"/>
                    <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853"/>
                    <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z" fill="#FBBC05"/>
                    <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58Z" fill="#EA4335"/>
                  </svg>
                  S'inscrire avec Google
                </a>
              </motion.div>
            )}

            {/* Step 2 - Photo & Sécurité */}
            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">

                {/* Photo de profil OBLIGATOIRE */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    Photo de profil <span className="text-red-500">*</span>
                    <span className="text-xs text-gray-400 ml-1">(JPG/PNG, max 2MB)</span>
                  </label>

                  {previews.photo_profil ? (
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <img
                          src={previews.photo_profil}
                          alt="Preview"
                          className="w-20 h-20 rounded-full object-cover border-2 border-[#00B894]"
                        />
                        <button
                          type="button"
                          onClick={removePhoto}
                          className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-green-600 dark:text-green-400">Photo sélectionnée</p>
                        <p className="text-xs text-gray-400">{files.photo_profil?.name}</p>
                        <label className="text-xs text-[#00B894] cursor-pointer hover:underline mt-1 block">
                          Changer la photo
                          <input type="file" name="photo_profil" accept="image/jpeg,image/png" onChange={handleFile} className="hidden" />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <label className={`flex flex-col items-center justify-center gap-2 py-6 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                      !files.photo_profil && error.includes('profil')
                        ? 'border-red-400 bg-red-50 dark:bg-red-900/10'
                        : 'border-gray-300 dark:border-gray-600 hover:border-[#00B894] bg-gray-50 dark:bg-gray-700/50'
                    }`}>
                      <div className="w-12 h-12 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center">
                        <Camera className="w-6 h-6 text-gray-400" />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Ajouter votre photo</p>
                        <p className="text-xs text-gray-400 mt-0.5">JPG ou PNG, maximum 2 MB</p>
                      </div>
                      <input type="file" name="photo_profil" accept="image/jpeg,image/png" onChange={handleFile} className="hidden" />
                    </label>
                  )}
                  {!files.photo_profil && (
                    <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> Photo obligatoire pour finaliser l'inscription
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Mot de passe *</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input type={showPassword ? 'text' : 'password'} name="mot_de_passe" value={form.mot_de_passe} onChange={handleChange}
                      placeholder="Minimum 8 caractères"
                      className="w-full pl-10 pr-10 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Confirmer le mot de passe *</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input type={showPassword ? 'text' : 'password'} name="confirmation" value={form.confirmation} onChange={handleChange}
                      placeholder="Répétez votre mot de passe"
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
                  </div>
                </div>

                {form.mot_de_passe && (
                  <div className="grid grid-cols-4 gap-1">
                    {[8, 12, 16, 20].map((len, i) => (
                      <div key={i} className={`h-1.5 rounded-full ${form.mot_de_passe.length >= len ? 'bg-[#00B894]' : 'bg-gray-200 dark:bg-gray-700'}`} />
                    ))}
                    <span className="col-span-4 text-xs text-gray-400 mt-1">
                      {form.mot_de_passe.length < 8 ? 'Trop court' :
                       form.mot_de_passe.length < 12 ? 'Acceptable' :
                       form.mot_de_passe.length < 16 ? 'Bon' : 'Excellent'}
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Photo CIN (optionnel)</label>
                  <label className="flex items-center gap-2 px-3 py-2.5 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:border-[#00B894] transition-colors text-sm text-gray-500 dark:text-gray-400">
                    <Upload className="w-4 h-4" />
                    {files.photo_cin ? files.photo_cin.name : 'Choisir un fichier'}
                    <input type="file" name="photo_cin" accept="image/jpeg,image/png" onChange={handleFile} className="hidden" />
                  </label>
                </div>
              </motion.div>
            )}

            {/* Step 3 - Confirmation */}
            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4 space-y-2.5">
                  <h3 className="font-semibold text-gray-900 dark:text-white text-sm mb-3">Récapitulatif</h3>

                  {/* Photo preview dans récap */}
                  {previews.photo_profil && (
                    <div className="flex items-center gap-3 pb-2 border-b border-gray-200 dark:border-gray-600">
                      <img src={previews.photo_profil} alt="Photo profil" className="w-12 h-12 rounded-full object-cover border-2 border-[#00B894]" />
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Photo de profil</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{form.prenom} {form.nom}</p>
                      </div>
                    </div>
                  )}

                  {[
                    { label: 'Email', value: form.email },
                    { label: 'Téléphone', value: form.telephone || 'Non renseigné' },
                    { label: 'CIN', value: form.numero_cin || 'Non renseigné' }
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between text-sm">
                      <span className="text-gray-500 dark:text-gray-400">{label}</span>
                      <span className="text-gray-900 dark:text-white font-medium">{value}</span>
                    </div>
                  ))}
                </div>

                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                  <p className="text-xs text-blue-700 dark:text-blue-300">
                    Un email de vérification sera envoyé à <strong>{form.email}</strong>.
                    Vous devrez cliquer sur le lien pour activer votre compte.
                  </p>
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full py-3 bg-[#00B894] hover:bg-[#00a382] text-white rounded-lg font-semibold text-sm transition-colors disabled:opacity-50"
                >
                  {loading ? 'Création du compte...' : 'Créer mon compte'}
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
            {step > 1 ? (
              <button onClick={() => setStep(prev => prev - 1)} className="text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 font-medium">
                Précédent
              </button>
            ) : (
              <Link to="/login" className="text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                Déjà un compte ? Connexion
              </Link>
            )}
            {step < 3 && (
              <button onClick={nextStep} className="px-6 py-2.5 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-lg text-sm font-semibold transition-colors">
                Suivant
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
