import React from 'react';
import { Link } from 'react-router-dom';
import { Car, Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#1A2E4A] text-gray-300 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <Car className="text-[#00B894] w-7 h-7" />
              <span className="text-white font-bold text-xl">TunisRide</span>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed max-w-sm">
              Plateforme de covoiturage en Tunisie. Voyagez ensemble, economisez, et reduisez votre empreinte carbone.
            </p>
            <div className="flex items-center gap-4 mt-4">
              <div className="flex items-center gap-1.5 text-sm">
                <Mail className="w-4 h-4 text-[#00B894]" />
                <span>contact@tunisride.tn</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm">
                <Phone className="w-4 h-4 text-[#00B894]" />
                <span>+216 71 000 000</span>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Navigation</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/" className="hover:text-[#00B894] transition-colors">Accueil</Link></li>
              <li><Link to="/trajets" className="hover:text-[#00B894] transition-colors">Trajets</Link></li>
              <li><Link to="/register" className="hover:text-[#00B894] transition-colors">S'inscrire</Link></li>
              <li><Link to="/faq" className="hover:text-[#00B894] transition-colors">FAQ</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Informations</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/cgu" className="hover:text-[#00B894] transition-colors">Conditions d'utilisation</Link></li>
              <li>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#00B894]" />
                  <span>Tunisie</span>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-500">
            2024 TunisRide. Tous droits reserves.
          </p>
          <p className="text-xs text-gray-600">
            Fait avec soin pour la Tunisie
          </p>
        </div>
      </div>
    </footer>
  );
}
