import { useState, useEffect } from 'react';

// Compte à rebours
function Countdown({ fin }) {
  const [reste, setReste] = useState('');
  useEffect(() => {
    const calc = () => {
      const diff = new Date(fin) - new Date();
      if (diff <= 0) { setReste('Expirée'); return; }
      const j = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      if (j > 0) setReste(`${j}j ${h}h ${m}m`);
      else if (h > 0) setReste(`${h}h ${m}m ${s}s`);
      else setReste(`${m}m ${s}s`);
    };
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [fin]);
  const urgent = new Date(fin) - new Date() < 3600000;
  return (
    <span className={`font-mono text-xs font-bold ${urgent ? 'text-red-500' : 'text-amber-600 dark:text-amber-400'}`}>
      {reste}
    </span>
  );
}

export default Countdown;
