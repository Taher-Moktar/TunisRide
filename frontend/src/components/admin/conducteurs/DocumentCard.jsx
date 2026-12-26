import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ZoomIn, FileText } from 'lucide-react';
import DocBadge from './DocBadge';
import ImageZoomModal from './ImageZoomModal';

function DocumentCard({ title, src, valide, subtitle, onValider, onRefuser, loading }) {
  const [zoom, setZoom] = useState(false);

  if (!src) {
    return (
      <div className="border-2 border-dashed border-gray-200 dark:border-gray-600 rounded-xl p-4 text-center">
        <FileText className="w-8 h-8 text-gray-300 mx-auto mb-1" />
        <p className="text-xs text-gray-400">{title}</p>
        <p className="text-xs text-red-400 font-medium mt-0.5">Non fourni</p>
      </div>
    );
  }

  return (
    <>
      <div className="border border-gray-200 dark:border-gray-600 rounded-xl overflow-hidden">
        <div className="relative group cursor-pointer" onClick={() => setZoom(true)}>
          <img src={src} alt={title} className="w-full h-32 object-cover" />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center">
            <ZoomIn className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </div>
        <div className="p-2.5">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{title}</span>
            <DocBadge valide={valide} />
          </div>
          {subtitle && (
            <p className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 rounded-lg px-2 py-1 mb-2 truncate" title={subtitle}>
              {subtitle}
            </p>
          )}
          <div className="flex gap-1.5">
            <button
              onClick={onRefuser}
              disabled={loading}
              className="flex-1 py-1.5 text-xs font-semibold border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              Refuser
            </button>
            <button
              onClick={onValider}
              disabled={loading}
              className="flex-1 py-1.5 text-xs font-semibold bg-[#00B894] text-white rounded-lg hover:bg-[#00a382] transition-colors disabled:opacity-50"
            >
              Valider
            </button>
          </div>
        </div>
      </div>
      <AnimatePresence>
        {zoom && <ImageZoomModal src={src} alt={title} onClose={() => setZoom(false)} />}
      </AnimatePresence>
    </>
  );
}

export default DocumentCard;
