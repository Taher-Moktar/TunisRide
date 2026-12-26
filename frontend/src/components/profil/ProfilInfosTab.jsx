import { motion, AnimatePresence } from 'framer-motion';
import { Key, CheckCircle, AlertTriangle } from 'lucide-react';

export default function ProfilInfosTab({ editMode, form, handleChangePassword, handleSaveProfile, loading, pwForm, setEditMode, setForm, setPwForm, setShowPasswordForm, showPasswordForm, user }) {
  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
        <h2 className="font-bold text-gray-900 dark:text-white mb-5">Informations personnelles</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: 'Prenom', key: 'prenom' },
            { label: 'Nom', key: 'nom' },
            { label: 'Telephone', key: 'telephone' },
            { label: 'Date de naissance', key: 'date_naissance', type: 'date' }
          ].map(({ label, key, type }) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</label>
              <input type={type || 'text'} value={form[key] || ''} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                disabled={!editMode}
                className={`w-full px-3 py-2.5 border rounded-lg text-sm transition-colors ${editMode ? 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B894]' : 'border-transparent bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`} />
            </div>
          ))}
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Email</label>
            <input value={user.email} disabled className="w-full px-3 py-2.5 border-transparent bg-gray-50 dark:bg-gray-700 text-gray-400 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Theme</label>
            <select value={form.theme || 'light'} onChange={e => setForm(p => ({ ...p, theme: e.target.value }))} disabled={!editMode}
              className={`w-full px-3 py-2.5 border rounded-lg text-sm ${editMode ? 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00B894]' : 'border-transparent bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}>
              <option value="light">Clair</option>
              <option value="dark">Sombre</option>
            </select>
          </div>
        </div>
        {editMode && (
          <div className="flex gap-3 mt-5">
            <button onClick={() => setEditMode(false)} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Annuler</button>
            <button onClick={handleSaveProfile} disabled={loading} className="px-4 py-2 bg-[#00B894] hover:bg-[#00a382] text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50">
              {loading ? 'Sauvegarde...' : 'Sauvegarder'}
            </button>
          </div>
        )}
      </div>

      {/* Contact d'urgence SOS */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 border border-red-100 dark:border-red-900/30">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900 dark:text-white text-sm">Contact d'urgence SOS</h2>
            <p className="text-xs text-gray-400">
              Ce proche recevra un SMS automatique si vous declenchez une alerte SOS
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
              Prenom du proche
            </label>
            <input
              type="text"
              value={form.nom_proche || ''}
              onChange={e => setForm(p => ({ ...p, nom_proche: e.target.value }))}
              disabled={!editMode}
              placeholder="Ex: Mohamed"
              className={`w-full px-3 py-2.5 border rounded-lg text-sm transition-colors ${editMode ? 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-400' : 'border-transparent bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
              Telephone du proche (sans 0)
            </label>
            <div className={`flex items-center border rounded-lg overflow-hidden ${editMode ? 'border-gray-300 dark:border-gray-600' : 'border-transparent'}`}>
              <span className={`px-2.5 py-2.5 text-sm font-medium border-r ${editMode ? 'bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 border-gray-300 dark:border-gray-600' : 'bg-gray-50 dark:bg-gray-700 text-gray-400 border-transparent'}`}>
                +216
              </span>
              <input
                type="tel"
                value={form.telephone_proche || ''}
                onChange={e => setForm(p => ({ ...p, telephone_proche: e.target.value }))}
                disabled={!editMode}
                placeholder="20123456"
                className={`flex-1 px-3 py-2.5 text-sm ${editMode ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none' : 'bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
              />
            </div>
          </div>
        </div>
        {form.telephone_proche && (
          <p className="text-xs text-green-600 dark:text-green-400 mt-2 flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            {form.nom_proche || 'Votre proche'} (+216{form.telephone_proche}) recevra un SMS en cas de SOS
          </p>
        )}
        {!editMode && !form.telephone_proche && (
          <p className="text-xs text-red-500 mt-2">
            Aucun contact d'urgence configure — cliquez sur "Modifier" pour en ajouter un
          </p>
        )}
      </div>

      {/* Securite */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-gray-900 dark:text-white">Securite</h2>
          <button onClick={() => setShowPasswordForm(!showPasswordForm)}
            className="flex items-center gap-1.5 text-sm text-[#00B894] hover:underline">
            <Key className="w-4 h-4" /> Changer mot de passe
          </button>
        </div>
        <AnimatePresence>
          {showPasswordForm && (
            <motion.form initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              onSubmit={handleChangePassword} className="space-y-3 overflow-hidden">
              {[
                { key: 'ancien', label: 'Mot de passe actuel' },
                { key: 'nouveau', label: 'Nouveau mot de passe' },
                { key: 'confirmation', label: 'Confirmer' }
              ].map(({ key, label }) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                  <input type="password" value={pwForm[key]} onChange={e => setPwForm(p => ({ ...p, [key]: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]" />
                </div>
              ))}
              <button type="submit" className="w-full py-2.5 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-lg text-sm font-semibold transition-colors">Modifier</button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
