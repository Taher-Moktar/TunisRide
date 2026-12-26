import { MapPin } from 'lucide-react';

// Marquee villes
const VILLES = [
  'Tunis','Sfax','Sousse','Bizerte','Nabeul','Kairouan','Gabès','Monastir',
  'Mahdia','Béja','Jendouba','Siliana','Le Kef','Kasserine','Sidi Bouzid',
  'Gafsa','Tozeur','Kébili','Médenine','Tataouine','Zaghouan','Ariana','Ben Arous','Manouba'
];

function Marquee() {
  const items = [...VILLES, ...VILLES];
  return (
    <div className="overflow-hidden py-3 bg-[#1A2E4A]/5 dark:bg-white/5">
      <style>{`
        @keyframes marqueeScroll {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
        .marquee-track {
          display: inline-block;
          white-space: nowrap;
          animation: marqueeScroll 40s linear infinite;
        }
        .marquee-track:hover { animation-play-state: paused; }
      `}</style>
      <div className="marquee-track">
        {items.map((v, i) => (
          <span key={i} className="inline-flex items-center gap-1.5 mx-4 text-sm font-semibold text-[#1A2E4A] dark:text-gray-300 opacity-70">
            <MapPin className="w-3 h-3 text-[#00B894]" />
            {v}
          </span>
        ))}
      </div>
    </div>
  );
}

export default Marquee;
