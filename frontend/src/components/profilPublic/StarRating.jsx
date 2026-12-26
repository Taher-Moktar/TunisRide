import { Star } from 'lucide-react';

function StarRating({ note, total }) {
  return (
    <div className="flex items-center gap-1.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-5 h-5 ${i <= Math.round(note) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
      ))}
      <span className="font-bold text-gray-900 dark:text-white ml-1">{parseFloat(note || 0).toFixed(1)}</span>
      {total !== undefined && <span className="text-gray-400 text-sm">({total} avis)</span>}
    </div>
  );
}

export default StarRating;
