import { CheckCircle, Flag, Ban, Shield } from 'lucide-react';

export const RAISON_LABELS = {
  dangereux:       'Conduite dangereuse',
  retard:          'Retard important',
  irresponsable:   'Comportement irrespectueux',
  harcelement:     'Harcelement',
  prix_different:  'Prix different du convenu',
  arnaque:         'Arnaque'
};

export const ACTIONS = [
  {
    key: 'avertir',
    label: 'Avertir le conducteur',
    icon: Flag,
    color: 'bg-amber-500 hover:bg-amber-600',
    description: 'Un email d\'avertissement sera envoye au conducteur.'
  },
  {
    key: 'suspendre',
    label: 'Suspendre le compte',
    icon: Ban,
    color: 'bg-red-500 hover:bg-red-600',
    description: 'Le compte sera suspendu et un email envoye. Action reversible.'
  },
  {
    key: 'bloquer',
    label: 'Bloquer definitivement',
    icon: Shield,
    color: 'bg-gray-900 hover:bg-black',
    description: 'Blocage definitif du compte + email. Action irreversible.'
  },
  {
    key: 'classer',
    label: 'Classer sans suite',
    icon: CheckCircle,
    color: 'bg-gray-500 hover:bg-gray-600',
    description: 'Le signalement sera ferme sans action.'
  }
];
