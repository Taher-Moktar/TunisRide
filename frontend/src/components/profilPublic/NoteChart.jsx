import { Star } from 'lucide-react';

function NoteChart({ evaluations }) {
  const counts = [5,4,3,2,1].map(n => ({
    note: n,
    count: evaluations.filter(e => e.note === n).length
  }));
  const max = Math.max(...counts.map(c => c.count), 1);
  return (
    <div className="space-y-1.5 mb-4">
      {counts.map(({ note, count }) => (
        <div key={note} className="flex items-center gap-2 text-xs">
          <span className="w-3 text-right text-gray-500">{note}</span>
          <Star className="w-3 h-3 text-amber-400 fill-amber-400 flex-shrink-0" />
          <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-amber-400 h-2 rounded-full transition-all"
              style={{ width: `${(count / max) * 100}%` }}
            />
          </div>
          <span className="w-4 text-gray-400">{count}</span>
        </div>
      ))}
    </div>
  );
}

export default NoteChart;
