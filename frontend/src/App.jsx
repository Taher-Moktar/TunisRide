import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { SocketProvider } from './context/SocketContext';
import { MessageProvider } from './context/MessageContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Loading from './components/Loading';
import SOSButton from './components/SOSButton';
import ChatPopup from './components/ChatPopup';
import Chatbot from './components/Chatbot';

const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const Trajets = lazy(() => import('./pages/Trajets'));
const Profil = lazy(() => import('./pages/Profil'));
const MesReservations = lazy(() => import('./pages/MesReservations'));
const ProfilPublic = lazy(() => import('./pages/ProfilPublic'));
const Chat = lazy(() => import('./pages/Chat'));
const MesMessages = lazy(() => import('./pages/MesMessages'));
const NotFound = lazy(() => import('./pages/NotFound'));
const FAQ = lazy(() => import('./pages/FAQ'));
const CGU = lazy(() => import('./pages/CGU'));

// Admin pages
const GoogleSuccess = lazy(() => import('./pages/GoogleSuccess'));
const AdminDashboard = lazy(() => import('./pages/Admin/Dashboard'));
const AdminUsers = lazy(() => import('./pages/Admin/Users'));
const AdminConducteurs = lazy(() => import('./pages/Admin/Conducteurs'));
const AdminSignalements = lazy(() => import('./pages/Admin/Signalements'));
const AdminSOS = lazy(() => import('./pages/Admin/SOS'));
const AdminReservations = lazy(() => import('./pages/Admin/Reservations'));
const AdminSanctions = lazy(() => import('./pages/Admin/Sanctions'));
const AdminTemoignages = lazy(() => import('./pages/Admin/Temoignages'));
const AdminTracking = lazy(() => import('./pages/Admin/Tracking'));
const MesClients = lazy(() => import('./pages/MesClients'));
const MonDashboard = lazy(() => import('./pages/MonDashboard'));

const ProtectedRoute = ({ children, roles, requireVerifiedConducteur }) => {
  const { user, loading, conducteur } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  if (requireVerifiedConducteur && conducteur?.statut_verification !== 'vérifié') return <Navigate to="/" replace />;
  return children;
};

const PublicOnlyRoute = ({ children }) => {
  const { user } = useAuth();
  if (user) return <Navigate to="/" replace />;
  return children;
};

const AppRoutes = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />

            <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
            <Route path="/register" element={<PublicOnlyRoute><Register /></PublicOnlyRoute>} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/auth/google/success" element={<GoogleSuccess />} />

            <Route path="/trajets" element={<Trajets />} />
            <Route path="/conducteur/:id" element={<ProfilPublic />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/cgu" element={<CGU />} />

            <Route path="/profil" element={<ProtectedRoute><Profil /></ProtectedRoute>} />
            <Route path="/mes-reservations" element={<ProtectedRoute><MesReservations /></ProtectedRoute>} />
            <Route path="/mes-clients" element={<ProtectedRoute roles={['conducteur', 'les_deux']} requireVerifiedConducteur><MesClients /></ProtectedRoute>} />
            <Route path="/mon-dashboard" element={<ProtectedRoute roles={['conducteur', 'les_deux']} requireVerifiedConducteur><MonDashboard /></ProtectedRoute>} />
            <Route path="/mes-messages" element={<ProtectedRoute><MesMessages /></ProtectedRoute>} />
            <Route path="/chat/:trajet_id" element={<ProtectedRoute><Chat /></ProtectedRoute>} />

            {/* Admin */}
            <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AdminUsers /></ProtectedRoute>} />
            <Route path="/admin/conducteurs" element={<ProtectedRoute roles={['admin']}><AdminConducteurs /></ProtectedRoute>} />
            <Route path="/admin/signalements" element={<ProtectedRoute roles={['admin']}><AdminSignalements /></ProtectedRoute>} />
            <Route path="/admin/sos" element={<ProtectedRoute roles={['admin']}><AdminSOS /></ProtectedRoute>} />
            <Route path="/admin/reservations" element={<ProtectedRoute roles={['admin']}><AdminReservations /></ProtectedRoute>} />
            <Route path="/admin/sanctions" element={<ProtectedRoute roles={['admin']}><AdminSanctions /></ProtectedRoute>} />
            <Route path="/admin/temoignages" element={<ProtectedRoute roles={['admin']}><AdminTemoignages /></ProtectedRoute>} />
            <Route path="/admin/tracking" element={<ProtectedRoute roles={['admin']}><AdminTracking /></ProtectedRoute>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      {user && !isAdmin && <SOSButton />}
      {user && <ChatPopup />}
      {!isAdmin && <Chatbot />}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1A2E4A',
            color: '#fff',
            borderRadius: '8px',
            fontSize: '14px'
          },
          success: { style: { background: '#00B894' } },
          error: { style: { background: '#e17055' } }
        }}
      />
    </>
  );
};

const App = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <MessageProvider>
            <Router>
              <AppRoutes />
            </Router>
          </MessageProvider>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
