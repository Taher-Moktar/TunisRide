import React from 'react';
import { FileText } from 'lucide-react';

const sections = [
  { title: "1. Presentation", content: "TunisRide est une plateforme de covoiturage permettant aux utilisateurs de proposer et de reserver des trajets en Tunisie. TunisRide agit comme intermediaire et n'est pas partie prenante des contrats de transport entre conducteurs et passagers." },
  { title: "2. Inscription", content: "L'inscription est gratuite et ouverte a toute personne majeure. Vous devez fournir des informations exactes et maintenir votre profil a jour. Un email de verification est obligatoire pour activer votre compte." },
  { title: "3. Responsabilites", content: "Les conducteurs s'engagent a respecter le code de la route tunisien, a maintenir leur vehicule en bon etat, et a ne transporter que le nombre de passagers indique. TunisRide ne peut etre tenu responsable des accidents ou incidents survenus lors des trajets." },
  { title: "4. Paiement", content: "Le prix des trajets est fixe par les conducteurs. TunisRide ne percoit pas de commission sur les transactions actuellement. Les paiements sont effectues directement entre conducteurs et passagers." },
  { title: "5. Annulations", content: "Les passagers peuvent annuler leurs reservations avant le demarrage du trajet. En cas d'annulation repetee sans motif valable, le compte peut etre suspendu." },
  { title: "6. Signalements", content: "Tout comportement inapproprie doit etre signale via la plateforme. Trois signalements valides peuvent entrainer la suspension automatique d'un compte." },
  { title: "7. Donnees personnelles", content: "Vos donnees sont stockees securis sur des serveurs en Tunisie. Elles ne sont jamais vendues a des tiers. Vous avez le droit d'acceder, modifier ou supprimer vos donnees a tout moment." },
  { title: "8. Modifications", content: "TunisRide se reserve le droit de modifier ces conditions. Les utilisateurs seront notifies par email de tout changement important." }
];

export default function CGU() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-[#1A2E4A]/10 rounded-2xl mb-4">
            <FileText className="text-[#1A2E4A] dark:text-white w-7 h-7" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Conditions d'utilisation</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-3 text-sm">Derniere mise a jour : janvier 2024</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-8 space-y-8">
          {sections.map((s, i) => (
            <div key={i}>
              <h2 className="text-lg font-bold text-[#1A2E4A] dark:text-white mb-3">{s.title}</h2>
              <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">{s.content}</p>
              {i < sections.length - 1 && <hr className="border-gray-100 dark:border-gray-700 mt-8" />}
            </div>
          ))}
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          En utilisant TunisRide, vous acceptez ces conditions d'utilisation.
        </p>
      </div>
    </div>
  );
}
