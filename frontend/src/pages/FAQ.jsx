import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, HelpCircle } from 'lucide-react';

const faqs = [
  { q: "Comment s'inscrire sur TunisRide ?", a: "Cliquez sur 'S'inscrire', remplissez le formulaire en 3 etapes et confirmez votre email. Votre compte sera actif immediatement apres confirmation." },
  { q: "Comment reserver un trajet ?", a: "Recherchez un trajet sur la page Trajets, selectionnez celui qui vous convient et cliquez sur 'Reserver'. Un QR code vous sera envoy par email." },
  { q: "Comment devenir conducteur ?", a: "Depuis votre profil, cliquez sur 'Devenir conducteur', uploadezvos documents (permis, photo voiture). L'admin validera votre demande sous 48h." },
  { q: "Comment contacter mon conducteur/passager ?", a: "Apres confirmation de reservation, un chat interne s'ouvre automatiquement. Vous recevez aussi le numero de telephone et un lien WhatsApp." },
  { q: "Que faire en cas d'urgence durant un trajet ?", a: "Utilisez le bouton SOS rouge visible en bas de l'ecran. Il enverra votre position GPS et une alerte immediate a notre equipe." },
  { q: "Comment annuler une reservation ?", a: "Depuis votre profil, section 'Mes reservations', cliquez sur 'Annuler'. L'annulation est possible jusqu'au demarrage du trajet." },
  { q: "Comment fonctionne le systeme de fidelite ?", a: "Gagnez des points a chaque reservation (10 pts) et trajet complete (20 pts). Atteignez les niveaux Bronze, Argent et Or pour des avantages exclusifs." },
  { q: "Comment evaluer un conducteur ?", a: "Apres un trajet termine, une evaluation vous est demandee automatiquement. Notez de 1 a 5 etoiles et laissez un commentaire." },
  { q: "Puis-je partager mon trajet avec un proche ?", a: "Oui, depuis votre reservation, cliquez sur 'Partager'. Entrez l'email de votre proche et il recevra les details du trajet pour votre securite." },
  { q: "Comment telecharger mon historique en PDF ?", a: "Depuis votre profil, cliquez sur 'Telecharger historique PDF'. Un document professionnel avec tous vos trajets sera genere." }
];

function FAQItem({ faq, index }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden"
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 text-left bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors"
      >
        <span className="font-medium text-gray-900 dark:text-white text-sm pr-4">{faq.q}</span>
        <ChevronDown className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            style={{ overflow: 'hidden' }}
          >
            <div className="p-4 pt-0 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
              <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{faq.a}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function FAQ() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-[#00B894]/10 rounded-2xl mb-4">
            <HelpCircle className="text-[#00B894] w-7 h-7" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Questions frequentes</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-3">Trouvez les reponses a vos questions</p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, i) => <FAQItem key={i} faq={faq} index={i} />)}
        </div>

        <div className="mt-12 text-center p-6 bg-[#1A2E4A] rounded-2xl">
          <p className="text-white font-semibold mb-2">Une autre question ?</p>
          <p className="text-gray-300 text-sm mb-4">Notre equipe est disponible pour vous aider</p>
          <a href="mailto:contact@tunisride.tn" className="inline-block px-6 py-2.5 bg-[#00B894] text-white rounded-lg text-sm font-semibold hover:bg-[#00a382] transition-colors">
            Nous contacter
          </a>
        </div>
      </div>
    </div>
  );
}
