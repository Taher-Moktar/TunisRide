import { Award } from 'lucide-react';

export default function ProfilFideliteTab({ fidelite, niveau, niveauColors, user }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
      <h2 className="font-bold text-gray-900 dark:text-white mb-6">Programme de fidelite</h2>
      <div className="text-center py-4">
        <div className="text-5xl font-bold mb-1" style={{ color: niveauColors[niveau] }}>{user.points_fidelite}</div>
        <p className="text-gray-400 text-sm">points</p>
        <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-white font-semibold text-sm"
          style={{ background: niveauColors[niveau] }}>
          <Award className="w-4 h-4" /> {niveau.charAt(0).toUpperCase() + niveau.slice(1)}
        </div>
      </div>
      <div className="mt-4 mb-6">
        <div className="flex justify-between text-xs text-gray-400 mb-1.5">
          <span>0</span><span>101</span><span>301+</span>
        </div>
        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${Math.min((user.points_fidelite / 301) * 100, 100)}%`, background: `linear-gradient(90deg, #cd7f32, ${niveauColors[niveau]})` }} />
        </div>
      </div>
      <div className="space-y-2">
        {[['Reservation confirmee', '+10 pts'], ['Trajet termine (conducteur)', '+20 pts'], ['Evaluation 5 etoiles donnee', '+5 pts']].map(([l, v]) => (
          <div key={l} className="flex justify-between items-center p-2.5 bg-gray-50 dark:bg-gray-700 rounded-lg text-sm">
            <span className="text-gray-600 dark:text-gray-300">{l}</span>
            <span className="text-[#00B894] font-semibold">{v}</span>
          </div>
        ))}
      </div>
      {fidelite?.historique?.length > 0 && (
        <div className="mt-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-3 text-sm">Historique</h3>
          <div className="space-y-2">
            {fidelite.historique.map(h => (
              <div key={h.id} className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700 last:border-0 text-sm">
                <div>
                  <p className="text-gray-900 dark:text-white">{h.description}</p>
                  <p className="text-xs text-gray-400">{new Date(h.created_at).toLocaleDateString('fr-TN')}</p>
                </div>
                <span className="text-[#00B894] font-bold">+{h.points}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
