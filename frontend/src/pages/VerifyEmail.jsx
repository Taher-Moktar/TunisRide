import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle, Car, ArrowLeft, RefreshCw } from 'lucide-react';
import api from '../utils/axios';

export default function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email || '';

  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [resendMsg, setResendMsg] = useState('');

  const inputRefs = useRef([]);

  useEffect(() => {
    if (!email) navigate('/register', { replace: true });
  }, [email, navigate]);

  const handleDigitChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newDigits = [...digits];
    newDigits[index] = value.slice(-1);
    setDigits(newDigits);
    setError('');
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setDigits(pasted.split(''));
      inputRefs.current[5]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = digits.join('');
    if (code.length < 6) {
      setError('Entrez les 6 chiffres du code.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post('/api/auth/verify-email', { email, code });
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Code incorrect ou expiré.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setResendMsg('');
    setError('');
    try {
      await api.post('/api/auth/resend-verification', { email });
      setResendMsg('Nouveau code envoyé. Vérifiez votre boîte mail.');
      setDigits(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du renvoi.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <Car className="text-[#00B894] w-8 h-8" />
            <span className="text-[#1A2E4A] dark:text-white font-bold text-2xl">TunisRide</span>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Vérification email</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm">
            Code envoyé à <strong>{email}</strong>
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
          {success ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <CheckCircle className="text-[#00B894] w-16 h-16 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Email vérifié !</h2>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">
                Votre compte est activé. Vous pouvez maintenant vous connecter.
              </p>
              <Link
                to="/login"
                className="inline-block px-6 py-2.5 bg-[#00B894] text-white rounded-lg font-semibold text-sm hover:bg-[#00a382] transition-colors"
              >
                Se connecter
              </Link>
            </motion.div>
          ) : (
            <div className="space-y-6">
              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <p className="text-sm text-red-600 dark:text-red-400 text-center">{error}</p>
                </div>
              )}
              {resendMsg && (
                <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                  <p className="text-sm text-green-600 dark:text-green-400 text-center">{resendMsg}</p>
                </div>
              )}

              {/* OTP inputs */}
              <div className="flex justify-center gap-3" onPaste={handlePaste}>
                {digits.map((digit, i) => (
                  <input
                    key={i}
                    ref={el => inputRefs.current[i] = el}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={e => handleDigitChange(i, e.target.value)}
                    onKeyDown={e => handleKeyDown(i, e)}
                    className="w-12 h-14 text-center text-2xl font-bold border-2 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:border-[#00B894] transition-colors
                      border-gray-300 dark:border-gray-600"
                  />
                ))}
              </div>

              <button
                onClick={handleVerify}
                disabled={loading || digits.join('').length < 6}
                className="w-full py-3 bg-[#1A2E4A] hover:bg-[#243d61] text-white rounded-lg font-semibold text-sm transition-colors disabled:opacity-50"
              >
                {loading ? 'Vérification...' : 'Vérifier'}
              </button>

              <div className="flex items-center justify-between text-sm">
                <Link to="/login" className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                  <ArrowLeft className="w-4 h-4" />
                  Connexion
                </Link>
                <button
                  onClick={handleResend}
                  disabled={resending}
                  className="inline-flex items-center gap-1.5 text-[#00B894] hover:underline disabled:opacity-50 font-medium"
                >
                  <RefreshCw className={`w-4 h-4 ${resending ? 'animate-spin' : ''}`} />
                  Renvoyer le code
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
