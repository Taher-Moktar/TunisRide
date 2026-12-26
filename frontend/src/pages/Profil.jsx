import { useState, useEffect } from 'react';
import { Download, Edit3, Camera, CheckCircle } from 'lucide-react';
import { useMessages } from '../context/MessageContext';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../utils/axios';
import { API_URL } from '../config';
import ProfilInfosTab from '../components/profil/ProfilInfosTab';
import ProfilReservationsTab from '../components/profil/ProfilReservationsTab';
import ProfilFideliteTab from '../components/profil/ProfilFideliteTab';
import ProfilConducteurTab from '../components/profil/ProfilConducteurTab';

const tabs = ['Profil', 'Reservations', 'Fidelite', 'Conducteur'];

export default function Profil() {
  const { user, conducteur, updateUser, fetchProfile } = useAuth();
  const { openChatWith } = useMessages();
  const [activeTab, setActiveTab] = useState('Profil');
  const [reservations, setReservations] = useState([]);
  const [fidelite, setFidelite] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [showQR, setShowQR] = useState(null);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [pwForm, setPwForm] = useState({ ancien: '', nouveau: '', confirmation: '' });
  const [showDevenirConducteur, setShowDevenirConducteur] = useState(false);
  const [evaluations, setEvaluations] = useState(null);

  useEffect(() => {
    if (user) {
      setForm({
        prenom: user.prenom || '',
        nom: user.nom || '',
        telephone: user.telephone || '',
        date_naissance: user.date_naissance?.substring(0, 10) || '',
        theme: user.theme || 'light',
        langue: user.langue || 'fr',
        telephone_proche: user.telephone_proche || '',
        nom_proche: user.nom_proche || ''
      });
    }
  }, [user]);

  useEffect(() => {
    if (activeTab === 'Reservations') fetchReservations();
    if (activeTab === 'Fidelite') fetchFidelite();
    if (activeTab === 'Conducteur' && user) fetchEvaluations();
  }, [activeTab]);

  const fetchEvaluations = async () => {
    try {
      const { data } = await api.get(`/api/evaluations/conducteur/${user.id}`);
      setEvaluations(data);
    } catch (e) {}
  };

  const fetchReservations = async () => {
    try {
      const { data } = await api.get('/api/reservations');
      setReservations(data);
    } catch (e) {}
  };

  const fetchFidelite = async () => {
    try {
      const { data } = await api.get('/api/users/fidelite');
      setFidelite(data);
    } catch (e) {}
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      const { data } = await api.put('/api/users/profile', form);
      updateUser(data);
      setEditMode(false);
      toast.success('Profil mis a jour.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur de mise a jour.');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('photo_profil', file);
    try {
      await api.post('/api/users/upload-photo', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      await fetchProfile();
      toast.success('Photo mise a jour.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur upload.');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.nouveau !== pwForm.confirmation) {
      toast.error('Les mots de passe ne correspondent pas.');
      return;
    }
    try {
      await api.put('/api/users/change-password', {
        ancien_mot_de_passe: pwForm.ancien,
        nouveau_mot_de_passe: pwForm.nouveau
      });
      toast.success('Mot de passe modifie.');
      setShowPasswordForm(false);
      setPwForm({ ancien: '', nouveau: '', confirmation: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur modification.');
    }
  };

  const handleDownloadPDF = async () => {
    try {
      const res = await api.get('/api/users/pdf-historique', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `tunisride-historique-${user.prenom}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('PDF telecharge.');
    } catch (err) {
      toast.error('Erreur generation PDF.');
    }
  };

  const handleAnnulerReservation = async (id) => {
    try {
      await api.delete(`/api/reservations/${id}`);
      toast.success('Reservation annulee.');
      fetchReservations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur annulation.');
    }
  };

  const niveauColors = { bronze: '#cd7f32', argent: '#9e9e9e', or: '#f1c40f' };
  const niveau = user?.niveau_fidelite || 'bronze';

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden mb-6">
          <div className="bg-[#1A2E4A] h-24" />
          <div className="px-6 pb-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 -mt-12 mb-4">
              <div className="relative">
                {user.photo_profil ? (
                  <img src={`${API_URL}/uploads/profiles/${user.photo_profil}`} alt=""
                    className="w-20 h-20 rounded-2xl object-cover border-4 border-white dark:border-gray-800 shadow-lg" />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-[#1A2E4A] border-4 border-white dark:border-gray-800 flex items-center justify-center shadow-lg">
                    <span className="text-white font-bold text-2xl">{user.prenom?.[0]}{user.nom?.[0]}</span>
                  </div>
                )}
                <label className="absolute -bottom-1 -right-1 w-7 h-7 bg-[#00B894] rounded-lg flex items-center justify-center cursor-pointer shadow">
                  <Camera className="w-3.5 h-3.5 text-white" />
                  <input type="file" accept="image/jpeg,image/png" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
              <div className="flex-1 sm:pb-1">
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">{user.prenom} {user.nom}</h1>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-xs px-2.5 py-0.5 rounded-full text-white font-semibold"
                    style={{ background: niveauColors[niveau] }}>
                    {niveau.charAt(0).toUpperCase() + niveau.slice(1)}
                  </span>
                  <span className="text-sm text-gray-400">{user.points_fidelite} pts</span>
                  {user.email_verifie && <span className="flex items-center gap-1 text-xs text-[#00B894]"><CheckCircle className="w-3 h-3" /> Email verifie</span>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={handleDownloadPDF}
                  className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <Download className="w-4 h-4" /> PDF
                </button>
                <button onClick={() => setEditMode(!editMode)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-lg text-sm transition-colors">
                  <Edit3 className="w-4 h-4" /> Modifier
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white dark:bg-gray-800 rounded-xl p-1 mb-6 shadow-sm overflow-x-auto">
          {tabs.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`flex-1 min-w-max px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab ? 'bg-[#1A2E4A] text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
              }`}>
              {tab}
            </button>
          ))}
        </div>

        {/* Tab: Profil */}
        {activeTab === 'Profil' && <ProfilInfosTab
            editMode={editMode}
            form={form}
            handleChangePassword={handleChangePassword}
            handleSaveProfile={handleSaveProfile}
            loading={loading}
            pwForm={pwForm}
            setEditMode={setEditMode}
            setForm={setForm}
            setPwForm={setPwForm}
            setShowPasswordForm={setShowPasswordForm}
            showPasswordForm={showPasswordForm}
            user={user}
          />}
        {/* Tab: Reservations */}
        {activeTab === 'Reservations' && <ProfilReservationsTab
            handleAnnulerReservation={handleAnnulerReservation}
            openChatWith={openChatWith}
            reservations={reservations}
            setShowQR={setShowQR}
            showQR={showQR}
          />}

        {/* Tab: Fidelite */}
        {activeTab === 'Fidelite' && <ProfilFideliteTab
            fidelite={fidelite}
            niveau={niveau}
            niveauColors={niveauColors}
            user={user}
          />}

        {/* Tab: Conducteur */}
        {activeTab === 'Conducteur' && <ProfilConducteurTab
            conducteur={conducteur}
            evaluations={evaluations}
            fetchProfile={fetchProfile}
            setShowDevenirConducteur={setShowDevenirConducteur}
            showDevenirConducteur={showDevenirConducteur}
          />}
      </div>
    </div>
  );
}
