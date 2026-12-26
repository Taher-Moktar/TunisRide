import { Star } from 'lucide-react';

function StarRow({ note }) {
  if (!note) return <span className="text-xs text-gray-400">Nouveau</span>;
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-3.5 h-3.5 ${i <= Math.round(note) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
      ))}
      <span className="text-xs text-gray-500 ml-1">{parseFloat(note).toFixed(1)}</span>
    </div>
  );
}

export default StarRow;
