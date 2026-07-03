import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [conducteur, setConducteur] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchProfile = async () => {
    try {
      const { data } = await api.get('/api/users/profile');
      setUser(data);
      localStorage.setItem('user', JSON.stringify(data));
      // Récupérer les infos conducteur si applicable
      if (data.role === 'conducteur' || data.role === 'les_deux') {
        setConducteur({
          marque_voiture: data.marque_voiture,
          modele_voiture: data.modele_voiture,
          couleur_voiture: data.couleur_voiture,
          numero_plaque: data.numero_plaque,
          note_moyenne: data.note_moyenne,
          nombre_trajets_effectues: data.nombre_trajets_effectues,
          statut_verification: data.statut_verification,
          nombre_places_total: data.nombre_places_total,
          refus_raison: data.refus_raison
        });
      }
    } catch (err) {
      logout();
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async (accessToken, refreshToken) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    await fetchProfile();
    const stored = JSON.parse(localStorage.getItem('user') || 'null');
    return stored;
  };

  const login = async (email, mot_de_passe) => {
    const { data } = await api.post('/api/auth/login', { email, mot_de_passe });
    const { accessToken, refreshToken, user: userData, conducteur: conducteurData } = data;

    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    localStorage.setItem('user', JSON.stringify(userData));

    setUser(userData);
    setConducteur(conducteurData);

    return userData;
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setUser(null);
    setConducteur(null);
  };

  const updateUser = (updatedData) => {
    setUser(prev => ({ ...prev, ...updatedData }));
  };

  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'admin';
  const isConducteurValide = user?.role === 'conducteur' || user?.role === 'les_deux';
  const canCreateTrajet = isConducteurValide && conducteur?.statut_verification === 'vérifié';

  return (
    <AuthContext.Provider value={{
      user, conducteur, loading, isAuthenticated, isAdmin,
      isConducteurValide, canCreateTrajet,
      login, loginWithGoogle, logout, updateUser, fetchProfile
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export default AuthContext;
