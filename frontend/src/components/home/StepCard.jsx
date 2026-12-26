import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

// Card "Comment ça marche" avec animation scroll
function StepCard({ step, title, desc, color, index }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay: index * 0.18, ease: 'easeOut' }}
      className="text-center group"
    >
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black text-white mx-auto mb-5 shadow-lg group-hover:scale-110 transition-transform duration-300"
        style={{ background: color }}
      >
        {step}
      </div>
      <h3 className="font-bold text-[#1A2E4A] dark:text-white text-lg mb-2">{title}</h3>
      <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed max-w-xs mx-auto">{desc}</p>
    </motion.div>
  );
}

export default StepCard;
