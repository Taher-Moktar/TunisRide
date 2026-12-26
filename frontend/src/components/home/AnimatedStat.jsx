import { useState, useEffect, useRef } from 'react';
import { useInView } from 'framer-motion';

// Hook compteur animé
function useCountUp(target, duration = 2200) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  const started = useRef(false);

  useEffect(() => {
    if (!inView || started.current || target === 0) return;
    started.current = true;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed  = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased    = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
      else setCount(target);
    };
    requestAnimationFrame(tick);
  }, [inView, target, duration]);

  return [count, ref];
}

// Compteur affiché
function AnimatedStat({ target, suffix = '', label }) {
  const [count, ref] = useCountUp(target);
  return (
    <div ref={ref} className="text-center">
      <div className="text-4xl sm:text-5xl font-black text-[#1A2E4A] dark:text-white tabular-nums">
        {count.toLocaleString('fr-TN')}{suffix}
      </div>
      <div className="text-gray-500 dark:text-gray-400 text-sm font-medium mt-2">{label}</div>
    </div>
  );
}

export default AnimatedStat;
