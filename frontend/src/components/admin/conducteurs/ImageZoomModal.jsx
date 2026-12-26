import { motion } from 'framer-motion';
import { X } from 'lucide-react';

function ImageZoomModal({ src, alt, onClose }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="relative max-w-2xl w-full" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute -top-10 right-0 text-white hover:text-gray-300 transition-colors">
          <X className="w-6 h-6" />
        </button>
        <img src={src} alt={alt} className="w-full rounded-2xl shadow-2xl" />
        <p className="text-white text-center text-sm mt-3 opacity-70">{alt}</p>
      </motion.div>
    </div>
  );
}

export default ImageZoomModal;
