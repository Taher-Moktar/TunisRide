import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/axios';

const HOLD_DURATION = 3000; // 3 secondes
const RADIUS = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function SOSButton() {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);  // 0-100
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const animRef    = useRef(null);
  const startRef   = useRef(null);
  const holdingRef = useRef(false);

  // Nettoyer au démontage
  useEffect(() => () => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
  }, []);

  const sendSOS = useCallback(async () => {
    setSending(true);
    setHolding(false);
    setProgress(0);
    holdingRef.current = false;

    try {
      // GPS + trajet actif en parallèle
      const [position, trajetRes] = await Promise.all([
        navigator.geolocation
          ? new Promise(resolve => {
              navigator.geolocation.getCurrentPosition(
                p => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
                () => resolve(null),
                { timeout: 5000 }
              );
            })
          : Promise.resolve(null),
        api.get('/api/sos/trajet-actif').catch(() => ({ data: { trajet_id: null } }))
      ]);

      await api.post('/api/sos', {
        trajet_id: trajetRes.data.trajet_id || null,
        latitude:  position?.latitude  || null,
        longitude: position?.longitude || null
      });

      setSent(true);
      toast.success('Alerte SOS envoyee. L\'administration a ete notifiee.', {
        duration: 6000,
        icon: '🚨'
      });
      setTimeout(() => setSent(false), 8000);
    } catch {
      toast.error('Erreur envoi alerte. Reessayez.');
    } finally {
      setSending(false);
    }
  }, []);

  const startHold = useCallback((e) => {
    e.preventDefault();
    if (sending || sent) return;

    holdingRef.current = true;
    setHolding(true);
    setProgress(0);
    startRef.current = performance.now();

    const tick = (now) => {
      if (!holdingRef.current) return;
      const elapsed = now - startRef.current;
      const prog = Math.min((elapsed / HOLD_DURATION) * 100, 100);
      setProgress(prog);

      if (prog >= 100) {
        sendSOS();
        return;
      }
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
  }, [sending, sent, sendSOS]);

  const cancelHold = useCallback(() => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setHolding(false);
    setProgress(0);
    if (animRef.current) cancelAnimationFrame(animRef.current);
  }, []);

  const strokeDashoffset = CIRCUMFERENCE * (1 - progress / 100);
  const secondsLeft = Math.ceil((HOLD_DURATION - (progress / 100) * HOLD_DURATION) / 1000);

  return (
    <div
      className="fixed bottom-6 right-24 z-[101]"
      onMouseDown={startHold}
      onMouseUp={cancelHold}
      onMouseLeave={cancelHold}
      onTouchStart={startHold}
      onTouchEnd={cancelHold}
      onContextMenu={e => e.preventDefault()}
      style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
    >
      {/* Anneau de progression SVG */}
      <svg
        width={70}
        height={70}
        viewBox="0 0 70 70"
        className={`absolute inset-0 -m-2 transition-opacity duration-150 ${holding ? 'opacity-100' : 'opacity-0'}`}
        style={{ pointerEvents: 'none' }}
      >
        {/* Piste de fond */}
        <circle cx={35} cy={35} r={RADIUS} fill="none" stroke="rgba(220,38,38,0.2)" strokeWidth={5} />
        {/* Progression */}
        <circle
          cx={35} cy={35} r={RADIUS}
          fill="none"
          stroke="#dc2626"
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 35 35)"
          style={{ transition: 'stroke-dashoffset 0.05s linear' }}
        />
      </svg>

      {/* Bouton SOS */}
      <motion.button
        className={`relative w-14 h-14 rounded-full shadow-2xl flex flex-col items-center justify-center font-black text-white select-none cursor-pointer transition-colors ${
          sent    ? 'bg-green-500'  :
          sending ? 'bg-red-400'   :
          holding ? 'bg-red-700'   :
          'bg-red-600 hover:bg-red-700'
        }`}
        animate={!holding && !sending && !sent ? {
          boxShadow: [
            '0 0 0 0 rgba(220,38,38,0.5)',
            '0 0 0 8px rgba(220,38,38,0)',
            '0 0 0 0 rgba(220,38,38,0)'
          ]
        } : {}}
        transition={{ duration: 2.5, repeat: Infinity }}
        title="Maintenir appuye 3 secondes pour declencher l'alerte SOS"
        style={{ touchAction: 'none' }}
      >
        {sending ? (
          <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : sent ? (
          <span className="text-xs font-bold leading-none">OK</span>
        ) : holding ? (
          <span className="text-lg font-black leading-none">{secondsLeft}</span>
        ) : (
          <span className="text-sm font-black leading-none tracking-wide">SOS</span>
        )}
      </motion.button>

      {/* Tooltip "Maintenir 3s" */}
      <AnimatePresence>
        {holding && (
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className="absolute right-16 top-1/2 -translate-y-1/2 bg-gray-900 text-white text-xs font-semibold px-3 py-1.5 rounded-lg whitespace-nowrap shadow-lg pointer-events-none"
          >
            Relacher pour annuler
            <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1.5 w-2 h-2 bg-gray-900 rotate-45" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
