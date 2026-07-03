import { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import Loading from '../components/Loading';
import CompleteProfileModal from '../components/CompleteProfileModal';

export default function GoogleSuccess() {
  const [searchParams] = useSearchParams();
  const { loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const token = searchParams.get('token');
    const refresh = searchParams.get('refresh');
    const error = searchParams.get('error');
    const profileComplete = searchParams.get('profile_complete') !== 'false';

    if (error || !token || !refresh) {
      toast.error('Connexion Google échouée. Réessayez.');
      navigate('/login', { replace: true });
      return;
    }

    loginWithGoogle(token, refresh)
      .then((user) => {
        toast.success(`Bienvenue, ${user.prenom} !`);
        if (!profileComplete) {
          setUserRole(user.role);
          setShowModal(true);
        } else {
          if (user.role === 'admin') navigate('/admin', { replace: true });
          else navigate('/', { replace: true });
        }
      })
      .catch((err) => {
        console.error('[GoogleSuccess] Erreur loginWithGoogle:', err);
        toast.error('Erreur lors de la connexion Google.');
        navigate('/login', { replace: true });
      });
  }, [searchParams, loginWithGoogle, navigate]);

  if (showModal) {
    return (
      <CompleteProfileModal
        onComplete={() => {
          if (userRole === 'admin') navigate('/admin', { replace: true });
          else navigate('/', { replace: true });
        }}
      />
    );
  }

  return <Loading />;
}