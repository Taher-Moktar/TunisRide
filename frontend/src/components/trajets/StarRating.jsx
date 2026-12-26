import { Star } from 'lucide-react';

function StarRating({ note, size = 'sm' }) {
  const stars = Math.round(note || 0);
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`${size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'} ${i <= stars ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
      ))}
      {note > 0 && <span className="text-xs text-gray-500 ml-1">{parseFloat(note).toFixed(1)}</span>}
    </div>
  );
}

export default StarRating;
