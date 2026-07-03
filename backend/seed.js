require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./config/database');

// ═══════════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════════

const ADMIN_ID = '00000000-0000-0000-0000-000000000001';

/** Génère un UUID déterministe réutilisable avec INSERT IGNORE */
const uid = (group, num) =>
  `00000000-0000-0000-${String(group).padStart(4, '0')}-${String(num).padStart(12, '0')}`;

/** Date YYYY-MM-DD avec décalage en jours depuis aujourd'hui */
const d = (offset) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toISOString().split('T')[0];
};

// ═══════════════════════════════════════════════════════════════
//  DONNÉES — UTILISATEURS
// ═══════════════════════════════════════════════════════════════

const PASSAGERS = [
  { id: uid(1,1),  nom:'Ben Ali',   prenom:'Mohamed', email:'mohamed.benali@test.tn',   tel:'21300001', cin:'12345671', dob:'1990-03-15', pts:50,  niv:'bronze' },
  { id: uid(1,2),  nom:'Trabelsi',  prenom:'Fatma',   email:'fatma.trabelsi@test.tn',   tel:'22300002', cin:'12345672', dob:'1988-07-22', pts:80,  niv:'bronze' },
  { id: uid(1,3),  nom:'Chaabane',  prenom:'Youssef', email:'youssef.chaabane@test.tn', tel:'23300003', cin:'12345673', dob:'1995-11-08', pts:30,  niv:'bronze' },
  { id: uid(1,4),  nom:'Mansour',   prenom:'Sarra',   email:'sarra.mansour@test.tn',    tel:'24300004', cin:'12345674', dob:'1992-05-30', pts:140, niv:'argent' },
  { id: uid(1,5),  nom:'Khedher',   prenom:'Amine',   email:'amine.khedher@test.tn',    tel:'25300005', cin:'12345675', dob:'1997-01-14', pts:60,  niv:'bronze' },
  { id: uid(1,6),  nom:'Bouazizi',  prenom:'Rania',   email:'rania.bouazizi@test.tn',   tel:'26300006', cin:'12345676', dob:'1994-09-02', pts:20,  niv:'bronze' },
  { id: uid(1,7),  nom:'Jlassi',    prenom:'Karim',   email:'karim.jlassi@test.tn',     tel:'27300007', cin:'12345677', dob:'1985-12-19', pts:200, niv:'argent' },
  { id: uid(1,8),  nom:'Ben Salah', prenom:'Nadia',   email:'nadia.bensalah@test.tn',   tel:'28300008', cin:'12345678', dob:'1993-04-25', pts:40,  niv:'bronze' },
  { id: uid(1,9),  nom:'Dridi',     prenom:'Tarek',   email:'tarek.dridi@test.tn',      tel:'29300009', cin:'12345679', dob:'1991-08-11', pts:70,  niv:'bronze' },
  { id: uid(1,10), nom:'Mejri',     prenom:'Emna',    email:'emna.mejri@test.tn',       tel:'20300010', cin:'12345680', dob:'1996-02-28', pts:50,  niv:'bronze' },
  { id: uid(1,11), nom:'Hamrouni',  prenom:'Anis',    email:'anis.hamrouni@test.tn',    tel:'21300011', cin:'12345681', dob:'1989-06-17', pts:160, niv:'argent' },
  { id: uid(1,12), nom:'Boukthir',  prenom:'Leila',   email:'leila.boukthir@test.tn',   tel:'22300012', cin:'12345682', dob:'1998-10-05', pts:90,  niv:'bronze' },
  { id: uid(1,13), nom:'Gharbi',    prenom:'Wiem',    email:'wiem.gharbi@test.tn',      tel:'23300013', cin:'12345683', dob:'2000-03-20', pts:10,  niv:'bronze' },
  { id: uid(1,14), nom:'Meddeb',    prenom:'Hichem',  email:'hichem.meddeb@test.tn',    tel:'24300014', cin:'12345684', dob:'1987-07-07', pts:60,  niv:'bronze' },
  { id: uid(1,15), nom:'Saidi',     prenom:'Dorra',   email:'dorra.saidi@test.tn',      tel:'25300015', cin:'12345685', dob:'1999-11-30', pts:30,  niv:'bronze' },
];

const CONDUCTEURS_VER = [
  { id:uid(2,1),  nom:'Gharbi',   prenom:'Khaled', email:'khaled.gharbi@test.tn',   tel:'26300016', cin:'23456781', dob:'1982-04-10',
    marque:'Toyota',     modele:'Corolla', couleur:'Grise',     plaque:'234 TN 5678', annee:2019, places:4, note:4.67, trajets:32, pts:640, niv:'or' },
  { id:uid(2,2),  nom:'Slimane',  prenom:'Nour',   email:'nour.slimane@test.tn',    tel:'27300017', cin:'23456782', dob:'1990-08-24',
    marque:'Volkswagen', modele:'Golf',    couleur:'Bleue',     plaque:'567 TN 1234', annee:2021, places:4, note:4.60, trajets:28, pts:560, niv:'or' },
  { id:uid(2,3),  nom:'Hamdi',    prenom:'Riadh',  email:'riadh.hamdi@test.tn',     tel:'28300018', cin:'23456783', dob:'1979-01-15',
    marque:'Renault',    modele:'Clio',    couleur:'Blanche',   plaque:'890 TN 4321', annee:2020, places:4, note:4.50, trajets:45, pts:900, niv:'or' },
  { id:uid(2,4),  nom:'Ferjani',  prenom:'Amira',  email:'amira.ferjani@test.tn',   tel:'29300019', cin:'23456784', dob:'1993-06-30',
    marque:'Peugeot',    modele:'208',     couleur:'Rouge',     plaque:'123 TN 9876', annee:2022, places:4, note:4.50, trajets:18, pts:360, niv:'or' },
  { id:uid(2,5),  nom:'Zouari',   prenom:'Maher',  email:'maher.zouari@test.tn',    tel:'20300020', cin:'23456785', dob:'1986-11-03',
    marque:'Hyundai',    modele:'i20',     couleur:'Noire',     plaque:'456 TN 7654', annee:2020, places:4, note:5.00, trajets:22, pts:440, niv:'or' },
  { id:uid(2,6),  nom:'Belhaj',   prenom:'Ines',   email:'ines.belhaj@test.tn',     tel:'21300021', cin:'23456786', dob:'1994-03-18',
    marque:'Kia',        modele:'Picanto', couleur:'Blanche',   plaque:'789 TN 3210', annee:2021, places:4, note:3.50, trajets:15, pts:300, niv:'argent' },
  { id:uid(2,7),  nom:'Baccar',   prenom:'Sami',   email:'sami.baccar@test.tn',     tel:'22300022', cin:'23456787', dob:'1980-09-27',
    marque:'Dacia',      modele:'Logan',   couleur:'Grise',     plaque:'321 TN 8765', annee:2018, places:5, note:4.50, trajets:38, pts:760, niv:'or' },
  { id:uid(2,8),  nom:'Berhouma', prenom:'Raja',   email:'raja.berhouma@test.tn',   tel:'23300023', cin:'23456788', dob:'1988-12-12',
    marque:'Citroen',    modele:'C3',      couleur:'Verte',     plaque:'654 TN 2109', annee:2022, places:4, note:4.80, trajets:25, pts:500, niv:'or' },
  { id:uid(2,9),  nom:'Dhouib',   prenom:'Bilel',  email:'bilel.dhouib@test.tn',    tel:'24300024', cin:'23456789', dob:'1991-05-08',
    marque:'Ford',       modele:'Focus',   couleur:'Noire',     plaque:'987 TN 6543', annee:2019, places:4, note:4.20, trajets:12, pts:240, niv:'argent' },
  { id:uid(2,10), nom:'Chebbi',   prenom:'Aymen',  email:'aymen.chebbi@test.tn',    tel:'25300025', cin:'23456790', dob:'1984-02-22',
    marque:'Fiat',       modele:'Punto',   couleur:'Beige',     plaque:'159 TN 7531', annee:2017, places:4, note:4.30, trajets:20, pts:400, niv:'or' },
];

const CONDUCTEURS_ATT = [
  { id:uid(3,1), nom:'Najjar',   prenom:'Walid',  email:'walid.najjar@test.tn',    tel:'26300026', cin:'34567891', dob:'1995-07-14',
    marque:'Toyota',  modele:'Yaris',  couleur:'Blanche',   plaque:'246 TN 1357', annee:2020, places:4 },
  { id:uid(3,2), nom:'Boudriga', prenom:'Hatem',  email:'hatem.boudriga@test.tn',  tel:'27300027', cin:'34567892', dob:'1988-10-31',
    marque:'Renault', modele:'Symbol', couleur:'Argentee',  plaque:'369 TN 2468', annee:2018, places:4 },
  { id:uid(3,3), nom:'Oueslati', prenom:'Sihem',  email:'sihem.oueslati@test.tn',  tel:'28300028', cin:'34567893', dob:'1992-01-06',
    marque:'Peugeot', modele:'301',    couleur:'Grise',     plaque:'481 TN 3579', annee:2019, places:4 },
];

const LES_DEUX = [
  { id:uid(4,1), nom:'Laabidi', prenom:'Slim', email:'slim.laabidi@test.tn',  tel:'29300029', cin:'45678901', dob:'1983-08-20',
    marque:'Volkswagen', modele:'Polo',   couleur:'Noire',   plaque:'753 TN 9512', annee:2020, places:4, note:5.00, trajets:45, pts:350, niv:'or' },
  { id:uid(4,2), nom:'Bsaies',  prenom:'Asma', email:'asma.bsaies@test.tn',   tel:'20300030', cin:'45678902', dob:'1990-04-15',
    marque:'Hyundai',   modele:'Accent', couleur:'Blanche', plaque:'852 TN 7413', annee:2021, places:4, note:4.50, trajets:30, pts:250, niv:'argent' },
];

const BLOQUES = [
  { id:uid(5,1), nom:'Abidi',  prenom:'Rami',   email:'rami.abidi@test.tn',   tel:'21300031', cin:'56789011', dob:'1995-12-03' },
  { id:uid(5,2), nom:'Karray', prenom:'Sawsen', email:'sawsen.karray@test.tn', tel:'22300032', cin:'56789012', dob:'1993-06-18' },
];

// ═══════════════════════════════════════════════════════════════
//  DONNÉES — TRAJETS (20)
// ═══════════════════════════════════════════════════════════════

// Tous les IDs conducteurs dans l'ordre (index 0-11)
const COND_IDS = [
  ...CONDUCTEURS_VER.map(c => c.id),  // 0..9
  ...LES_DEUX.map(c => c.id),         // 10..11
];

// Gouvernorats: 1=Tunis, 5=Nabeul, 7=Bizerte, 12=Sousse, 15=Sfax
const TRAJETS = [
  // ── Sfax → Tunis (5) ───────────────────────────────────────
  { id:uid(6,1),  cidx:0,  dep:15, arr:1,  date:d(-5), h:'06:00', dispo:2, total:4, prix:25.0, statut:'terminé',  desc:'Depart gare de Sfax, trajet direct autoroute A1' },
  { id:uid(6,2),  cidx:2,  dep:15, arr:1,  date:d(-3), h:'07:30', dispo:2, total:4, prix:22.0, statut:'terminé',  desc:'Clio climatisee, halte Msaken possible sur demande' },
  { id:uid(6,3),  cidx:6,  dep:15, arr:1,  date:d(0),  h:'08:00', dispo:2, total:5, prix:25.0, statut:'en_cours', desc:'Logan 5 places, trajet en cours vers Tunis' },
  { id:uid(6,4),  cidx:8,  dep:15, arr:1,  date:d(1),  h:'06:30', dispo:3, total:4, prix:23.0, statut:'planifié', desc:'Depart matinal, ideal pour RDV a Tunis' },
  { id:uid(6,5),  cidx:9,  dep:15, arr:1,  date:d(2),  h:'08:00', dispo:4, total:4, prix:28.0, statut:'planifié', desc:'Punto 2017, clim, musique, non-fumeur' },
  // ── Tunis → Sfax (4) ───────────────────────────────────────
  { id:uid(6,6),  cidx:0,  dep:1,  arr:15, date:d(-6), h:'14:00', dispo:3, total:4, prix:25.0, statut:'terminé',  desc:'Retour vers Sfax apres-midi, voiture confortable' },
  { id:uid(6,7),  cidx:1,  dep:1,  arr:15, date:d(1),  h:'15:00', dispo:3, total:4, prix:24.0, statut:'planifié', desc:'Golf 2021, clim, trajet rapide sans arret' },
  { id:uid(6,8),  cidx:2,  dep:1,  arr:15, date:d(2),  h:'16:00', dispo:4, total:4, prix:25.0, statut:'planifié', desc:'Clio Blanche, depart Bab Saadoun, direct' },
  { id:uid(6,9),  cidx:3,  dep:1,  arr:15, date:d(3),  h:'07:00', dispo:2, total:4, prix:22.0, statut:'planifié', desc:'Depart matinal Tunis-Sfax, 208 Rouge confortable' },
  // ── Sousse → Tunis (3) ─────────────────────────────────────
  { id:uid(6,10), cidx:3,  dep:12, arr:1,  date:d(-4), h:'08:00', dispo:2, total:4, prix:18.0, statut:'terminé',  desc:'208 Rouge, trajet Sousse-Tunis sans arret' },
  { id:uid(6,11), cidx:4,  dep:12, arr:1,  date:d(1),  h:'09:00', dispo:3, total:4, prix:16.0, statut:'planifié', desc:'i20 Noire, ponctuel et confortable' },
  { id:uid(6,12), cidx:5,  dep:12, arr:1,  date:d(3),  h:'08:30', dispo:4, total:4, prix:17.0, statut:'planifié', desc:'4 places disponibles, reservez vite !' },
  // ── Sfax → Sousse (3) ──────────────────────────────────────
  { id:uid(6,13), cidx:4,  dep:15, arr:12, date:d(-2), h:'09:00', dispo:2, total:3, prix:13.0, statut:'terminé',  desc:'Petit trajet Sfax-Sousse, 3 places maximum' },
  { id:uid(6,14), cidx:6,  dep:15, arr:12, date:d(2),  h:'10:00', dispo:2, total:3, prix:12.0, statut:'planifié', desc:'Logan depuis Sfax centre, 3 places' },
  { id:uid(6,15), cidx:7,  dep:15, arr:12, date:d(4),  h:'11:00', dispo:3, total:4, prix:14.0, statut:'planifié', desc:'C3 2022, grand confort, 4 places' },
  // ── Tunis → Nabeul (2) ─────────────────────────────────────
  { id:uid(6,16), cidx:1,  dep:1,  arr:5,  date:d(1),  h:'11:00', dispo:3, total:4, prix:12.0, statut:'planifié', desc:'Direction cap Bon, depart Bardo' },
  { id:uid(6,17), cidx:8,  dep:1,  arr:5,  date:d(4),  h:'10:00', dispo:4, total:4, prix:10.0, statut:'planifié', desc:'Bon prix pour Nabeul, Focus Noire' },
  // ── Bizerte → Tunis (3) ────────────────────────────────────
  { id:uid(6,18), cidx:5,  dep:7,  arr:1,  date:d(-1), h:'07:00', dispo:2, total:4, prix:15.0, statut:'terminé',  desc:'Picanto Blanche, depart Bizerte centre' },
  { id:uid(6,19), cidx:10, dep:7,  arr:1,  date:d(0),  h:'09:00', dispo:1, total:4, prix:15.0, statut:'en_cours', desc:'Polo Noire, trajet en cours, 1 place restante' },
  { id:uid(6,20), cidx:11, dep:7,  arr:1,  date:d(2),  h:'08:00', dispo:4, total:4, prix:14.0, statut:'planifié', desc:'Accent Blanche, 4 places disponibles' },
];

// ═══════════════════════════════════════════════════════════════
//  DONNÉES — RÉSERVATIONS (18)
// ═══════════════════════════════════════════════════════════════

// tidx = index TRAJETS (0-based) | pidx = index PASSAGERS (0-based)
const RESERVATIONS = [
  // Trajets terminés (10 reservations terminées)
  { id:uid(7,1),  tidx:0,  pidx:0,  statut:'terminé', qr:'SEED-QR-001' }, // T1  Sfax->Tunis: Ben Ali
  { id:uid(7,2),  tidx:0,  pidx:1,  statut:'terminé', qr:'SEED-QR-002' }, // T1  Sfax->Tunis: Trabelsi
  { id:uid(7,3),  tidx:1,  pidx:2,  statut:'terminé', qr:'SEED-QR-003' }, // T2  Sfax->Tunis: Chaabane
  { id:uid(7,4),  tidx:1,  pidx:3,  statut:'terminé', qr:'SEED-QR-004' }, // T2  Sfax->Tunis: Mansour
  { id:uid(7,5),  tidx:5,  pidx:4,  statut:'terminé', qr:'SEED-QR-005' }, // T6  Tunis->Sfax: Khedher
  { id:uid(7,6),  tidx:9,  pidx:5,  statut:'terminé', qr:'SEED-QR-006' }, // T10 Sousse->Tunis: Bouazizi
  { id:uid(7,7),  tidx:9,  pidx:6,  statut:'terminé', qr:'SEED-QR-007' }, // T10 Sousse->Tunis: Jlassi
  { id:uid(7,8),  tidx:12, pidx:7,  statut:'terminé', qr:'SEED-QR-008' }, // T13 Sfax->Sousse: Ben Salah
  { id:uid(7,9),  tidx:17, pidx:8,  statut:'terminé', qr:'SEED-QR-009' }, // T18 Bizerte->Tunis: Dridi
  { id:uid(7,10), tidx:17, pidx:9,  statut:'terminé', qr:'SEED-QR-010' }, // T18 Bizerte->Tunis: Mejri
  // Trajets en cours (5 reservations confirmées)
  { id:uid(7,11), tidx:2,  pidx:10, statut:'confirmé', qr:'SEED-QR-011' }, // T3  Sfax->Tunis en_cours: Hamrouni
  { id:uid(7,12), tidx:2,  pidx:11, statut:'confirmé', qr:'SEED-QR-012' }, // T3  Sfax->Tunis en_cours: Boukthir
  { id:uid(7,13), tidx:18, pidx:12, statut:'confirmé', qr:'SEED-QR-013' }, // T19 Bizerte->Tunis en_cours: W. Gharbi
  { id:uid(7,14), tidx:18, pidx:13, statut:'confirmé', qr:'SEED-QR-014' }, // T19 Bizerte->Tunis en_cours: Meddeb
  { id:uid(7,15), tidx:18, pidx:14, statut:'confirmé', qr:'SEED-QR-015' }, // T19 Bizerte->Tunis en_cours: Saidi
  // Reservations annulées (3)
  { id:uid(7,16), tidx:3,  pidx:0,  statut:'annulé',  qr:'SEED-QR-016' }, // T4  planifié: Ben Ali annulé
  { id:uid(7,17), tidx:6,  pidx:2,  statut:'annulé',  qr:'SEED-QR-017' }, // T7  planifié: Chaabane annulé
  { id:uid(7,18), tidx:10, pidx:5,  statut:'annulé',  qr:'SEED-QR-018' }, // T11 planifié: Bouazizi annulé
];

// ═══════════════════════════════════════════════════════════════
//  DONNÉES — ÉVALUATIONS (20)
//  UNIQUE KEY: (trajet_id, evaluateur_id, type)
//  → un passager évalue le conducteur UNE fois par trajet
//  → le conducteur évalue UN passager par trajet
// ═══════════════════════════════════════════════════════════════

// Alias lisibles
const P = PASSAGERS;
const CV = CONDUCTEURS_VER;
const LD = LES_DEUX;
const T = TRAJETS;

const EVALUATIONS = [
  // T[0] Sfax->Tunis terminé | conducteur: CV[0] Gharbi | pass: P[0] Ben Ali, P[1] Trabelsi
  { tidx:0,  eid:P[0].id,  evid:CV[0].id, note:5, type:'conducteur', comment:'Excellent conducteur, tres ponctuel et tres agreable !' },
  { tidx:0,  eid:P[1].id,  evid:CV[0].id, note:4, type:'conducteur', comment:'Bon trajet, voiture propre, climatisation parfaite.' },
  { tidx:0,  eid:CV[0].id, evid:P[0].id,  note:5, type:'passager',   comment:'Passager serieux, a l heure au point de rendez-vous.' },

  // T[1] Sfax->Tunis terminé | conducteur: CV[2] Hamdi | pass: P[2] Chaabane, P[3] Mansour
  { tidx:1,  eid:P[2].id,  evid:CV[2].id, note:5, type:'conducteur', comment:'Parfait ! Je recommande vivement. برشا مزيان يا سي رياض !' },
  { tidx:1,  eid:P[3].id,  evid:CV[2].id, note:4, type:'conducteur', comment:'Rapide et sympa, merci pour le trajet confortable.' },
  { tidx:1,  eid:CV[2].id, evid:P[2].id,  note:4, type:'passager',   comment:'Tres agreable, bonne conversation pendant tout le trajet.' },

  // T[5] Tunis->Sfax terminé | conducteur: CV[0] Gharbi | pass: P[4] Khedher
  { tidx:5,  eid:P[4].id,  evid:CV[0].id, note:5, type:'conducteur', comment:'وصلت بالسلامة، ربي يحفظك ! Trajet parfait encore une fois.' },
  { tidx:5,  eid:CV[0].id, evid:P[4].id,  note:5, type:'passager',   comment:'Ponctuel et respectueux, passager exemplaire.' },

  // T[9] Sousse->Tunis terminé | conducteur: CV[3] Ferjani | pass: P[5] Bouazizi, P[6] Jlassi
  { tidx:9,  eid:P[5].id,  evid:CV[3].id, note:5, type:'conducteur', comment:'Professionnelle et ponctuelle. سائق محترف وعندها ادب !' },
  { tidx:9,  eid:P[6].id,  evid:CV[3].id, note:4, type:'conducteur', comment:'Bien, voiture confortable et propre. Je rebooke !' },
  { tidx:9,  eid:CV[3].id, evid:P[5].id,  note:3, type:'passager',   comment:'Passagere correcte mais a demande un arret non prevu.' },

  // T[12] Sfax->Sousse terminé | conducteur: CV[4] Zouari | pass: P[7] Ben Salah
  { tidx:12, eid:P[7].id,  evid:CV[4].id, note:5, type:'conducteur', comment:'برشا مزيان ! Super trajet, conducteur au top, je recommande !' },
  { tidx:12, eid:CV[4].id, evid:P[7].id,  note:5, type:'passager',   comment:'مزيان، ولا احسن ! Passagere exemplaire et sympa.' },

  // T[17] Bizerte->Tunis terminé | conducteur: CV[5] Belhaj | pass: P[8] Dridi, P[9] Mejri
  { tidx:17, eid:P[8].id,  evid:CV[5].id, note:3, type:'conducteur', comment:'Trajet correct mais conductrice un peu rapide sur autoroute.' },
  { tidx:17, eid:P[9].id,  evid:CV[5].id, note:4, type:'conducteur', comment:'Bien dans l ensemble, voiture propre. Merci !' },
  { tidx:17, eid:CV[5].id, evid:P[8].id,  note:4, type:'passager',   comment:'Passager correct, a l heure au point de depart.' },

  // T[2] Sfax->Tunis en_cours | conducteur: CV[6] Baccar | pass: P[10] Hamrouni, P[11] Boukthir
  { tidx:2,  eid:P[10].id, evid:CV[6].id, note:5, type:'conducteur', comment:'Super conducteur ! Logan tres confortable, conduite douce.' },
  { tidx:2,  eid:P[11].id, evid:CV[6].id, note:4, type:'conducteur', comment:'Bon trajet, clim parfaite. شكرا بزاف استاذ سامي !' },

  // T[18] Bizerte->Tunis en_cours | conducteur: LD[0] Laabidi | pass: P[12] W. Gharbi
  { tidx:18, eid:P[12].id, evid:LD[0].id, note:5, type:'conducteur', comment:'Excellent ! Polo super confortable, conduite impeccable. 5/5 !' },
  { tidx:18, eid:LD[0].id, evid:P[12].id, note:4, type:'passager',   comment:'Passagere sympa et ponctuelle. مزيان برشا !' },
];

// ═══════════════════════════════════════════════════════════════
//  DONNÉES — SIGNALEMENTS (5)
// ═══════════════════════════════════════════════════════════════

const SIGNALEMENTS = [
  // 3 en attente
  { reporter_id:P[0].id,  reported_id:CV[8].id, trajet_id:null,        raison:'dangereux',    desc:'Conduite a grande vitesse, plus de 180 km/h sur l autoroute. Tres dangereux pour les passagers.', statut:'en_attente' },
  { reporter_id:P[2].id,  reported_id:CV[8].id, trajet_id:null,        raison:'irresponsable', desc:'Utilise son telephone en conduisant sans s arreter. Comportement irresponsable et dangereux.', statut:'en_attente' },
  { reporter_id:P[4].id,  reported_id:BLOQUES[0].id, trajet_id:null,   raison:'harcelement',   desc:'Messages deplaces et insistants via le chat interne apres le trajet. Tres genants.', statut:'en_attente' },
  // 2 traités
  { reporter_id:P[8].id,  reported_id:CV[5].id, trajet_id:T[17].id,    raison:'arnaque',       desc:'A demande un supplement en especes une fois arrives a destination, non prevu dans le prix affiche.', statut:'traité' },
  { reporter_id:P[7].id,  reported_id:BLOQUES[1].id, trajet_id:null,   raison:'irresponsable', desc:'A annule le trajet 10 minutes avant le depart sans prevenir les passagers confirmes.', statut:'traité' },
];

// ═══════════════════════════════════════════════════════════════
//  DONNÉES — NOTIFICATIONS (10 non lues)
// ═══════════════════════════════════════════════════════════════

const NOTIFICATIONS = [
  { user_id:P[0].id,   titre:'Reservation confirmee',      message:'Votre reservation pour Sfax - Tunis est confirmee. Retrouvez le conducteur a la gare de Sfax. Bon voyage !', type:'reservation' },
  { user_id:P[1].id,   titre:'Rappel de trajet',           message:'Votre trajet Sfax - Tunis demarre dans 2 heures. Preparez-vous et soyez a l heure !', type:'trajet' },
  { user_id:CV[0].id,  titre:'Nouveau passager',           message:'Anis Hamrouni a rejoint votre trajet Sfax - Tunis. Il vous reste 2 places disponibles.', type:'reservation' },
  { user_id:CV[2].id,  titre:'Nouvelle evaluation',        message:'Vous avez recu une evaluation 5 etoiles de Youssef Chaabane ! Votre note moyenne est maintenant 4.50.', type:'evaluation' },
  { user_id:CV[3].id,  titre:'Rappel de trajet',           message:'Votre trajet Sousse - Tunis demarre demain a 09h00. Vous avez 2 passagers confirmes.', type:'trajet' },
  { user_id:P[4].id,   titre:'Bienvenue sur TunisRide !',  message:'Votre compte est actif. Vous avez 60 points fidelite disponibles. Profitez de vos trajets !', type:'systeme' },
  { user_id:P[5].id,   titre:'Reservation annulee',        message:'Votre reservation pour Sousse - Tunis a ete annulee avec succes. Vos points ont ete credites.', type:'reservation' },
  { user_id:P[7].id,   titre:'Points fidelite credites',   message:'Felicitations ! Vous avez gagne 10 points fidelite suite a votre reservation confirmee.', type:'systeme' },
  { user_id:P[8].id,   titre:'Trajet demarre',             message:'Ines Belhaj a demarre le trajet Bizerte - Tunis. Suivez votre position en temps reel.', type:'trajet' },
  { user_id:ADMIN_ID,  titre:'Alerte SOS',                 message:'Nouvelle alerte SOS recue de Anis Hamrouni sur l autoroute A1 pres de Sfax. Intervention requise.', type:'sos' },
];

// ═══════════════════════════════════════════════════════════════
//  DONNÉES — HISTORIQUE POINTS
// ═══════════════════════════════════════════════════════════════

// Génère des entrées réalistes basées sur les points de chaque utilisateur
function buildHistorique(userId, totalPts, role) {
  const entries = [];
  if (role === 'passager') {
    const nbRes = Math.floor(totalPts / 10);
    const bonus = totalPts - nbRes * 10;
    for (let i = 0; i < Math.min(nbRes, 5); i++) {
      entries.push({ user_id: userId, points: 10, action: 'Reservation effectuee', desc: `Reservation confirmee #${String(i + 1).padStart(3, '0')}` });
    }
    if (bonus > 0) {
      entries.push({ user_id: userId, points: bonus, action: 'Bonus fidelite', desc: 'Bonus divers accumulated' });
    }
  } else {
    const nbTrajets = Math.floor(totalPts / 20);
    for (let i = 0; i < Math.min(nbTrajets, 5); i++) {
      entries.push({ user_id: userId, points: 20, action: 'Trajet complete', desc: `Trajet conducteur #${String(i + 1).padStart(3, '0')} finalise` });
    }
    const reste = totalPts - Math.min(nbTrajets, 5) * 20;
    if (reste > 0) {
      entries.push({ user_id: userId, points: reste, action: 'Bonus divers', desc: 'Points bonus accumulated (evaluations, parrainage)' });
    }
  }
  return entries;
}

// ═══════════════════════════════════════════════════════════════
//  FONCTIONS UTILITAIRES
// ═══════════════════════════════════════════════════════════════

async function insertUser(conn, u, role, statut, hash) {
  await conn.execute(
    `INSERT IGNORE INTO users
       (id, nom, prenom, email, mot_de_passe, telephone, numero_cin, date_naissance,
        role, statut, email_verifie, points_fidelite, niveau_fidelite)
     VALUES (?,?,?,?,?,?,?,?,?,?,TRUE,?,?)`,
    [u.id, u.nom, u.prenom, u.email, hash, u.tel, u.cin, u.dob, role, statut, u.pts || 0, u.niv || 'bronze']
  );
}

async function insertConducteur(conn, u, statut, verified) {
  await conn.execute(
    `INSERT IGNORE INTO conducteurs
       (user_id, marque_voiture, modele_voiture, couleur_voiture, numero_plaque,
        annee_voiture, nombre_places_total, statut_verification, note_moyenne,
        nombre_trajets_effectues, documents_valides)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [u.id, u.marque, u.modele, u.couleur, u.plaque, u.annee, u.places,
     statut, u.note || 0.00, u.trajets || 0, verified]
  );
}

// ═══════════════════════════════════════════════════════════════
//  SEED PRINCIPAL
// ═══════════════════════════════════════════════════════════════

async function seed() {
  console.log('\n=== SEED TUNISRIDE ===\n');

  const conn = await pool.getConnection();
  const counts = {};

  try {
    await conn.beginTransaction();

    const hash     = await bcrypt.hash('Test@1234', 12);
    const hashAdmin = await bcrypt.hash('Admin@1234', 12);

    // ─── 1. ADMIN ────────────────────────────────────────────
    console.log('[1/10] Admin...');
    await conn.execute(
      `INSERT INTO users (id, nom, prenom, email, mot_de_passe, role, statut, email_verifie)
       VALUES (?, 'Admin', 'TunisRide', 'admin@tunisride.tn', ?, 'admin', 'actif', TRUE)
       ON DUPLICATE KEY UPDATE mot_de_passe = VALUES(mot_de_passe)`,
      [ADMIN_ID, hashAdmin]
    );

    // ─── 2. PASSAGERS (15) ───────────────────────────────────
    console.log('[2/10] Passagers (15)...');
    for (const p of PASSAGERS) {
      await insertUser(conn, p, 'passager', 'actif', hash);
    }
    counts.passagers = PASSAGERS.length;

    // ─── 3. CONDUCTEURS VÉRIFIÉS (10) ────────────────────────
    console.log('[3/10] Conducteurs verifies (10)...');
    for (const c of CONDUCTEURS_VER) {
      await insertUser(conn, c, 'conducteur', 'actif', hash);
      await insertConducteur(conn, c, 'vérifié', true);
    }
    counts.conducteurs_ver = CONDUCTEURS_VER.length;

    // ─── 4. CONDUCTEURS EN ATTENTE (3) ───────────────────────
    console.log('[4/10] Conducteurs en attente (3)...');
    for (const c of CONDUCTEURS_ATT) {
      await insertUser(conn, c, 'conducteur', 'actif', hash);
      await insertConducteur(conn, c, 'en_attente', false);
    }
    counts.conducteurs_att = CONDUCTEURS_ATT.length;

    // ─── 5. UTILISATEURS LES_DEUX (2) ────────────────────────
    console.log('[5/10] Utilisateurs les_deux (2)...');
    for (const u of LES_DEUX) {
      await insertUser(conn, u, 'les_deux', 'actif', hash);
      await insertConducteur(conn, u, 'vérifié', true);
    }
    counts.les_deux = LES_DEUX.length;

    // ─── 6. UTILISATEURS BLOQUÉS (2) ─────────────────────────
    console.log('[6/10] Utilisateurs bloques (2)...');
    for (const u of BLOQUES) {
      await conn.execute(
        `INSERT IGNORE INTO users
           (id, nom, prenom, email, mot_de_passe, telephone, numero_cin, date_naissance,
            role, statut, email_verifie, points_fidelite, niveau_fidelite)
         VALUES (?,?,?,?,?,?,?,?,'passager','bloqué',TRUE,0,'bronze')`,
        [u.id, u.nom, u.prenom, u.email, hash, u.tel, u.cin, u.dob]
      );
    }
    counts.bloques = BLOQUES.length;

    // ─── 7. TRAJETS (20) ─────────────────────────────────────
    console.log('[7/10] Trajets (20)...');
    for (const t of TRAJETS) {
      await conn.execute(
        `INSERT IGNORE INTO trajets
           (id, conducteur_id, gouvernorat_depart_id, gouvernorat_arrivee_id,
            date_depart, heure_depart, places_disponibles, places_total, prix, statut, description)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        [t.id, COND_IDS[t.cidx], t.dep, t.arr, t.date, t.h, t.dispo, t.total, t.prix, t.statut, t.desc]
      );
    }
    counts.trajets = TRAJETS.length;

    // ─── 8. RÉSERVATIONS (18) ────────────────────────────────
    console.log('[8/10] Reservations (18)...');
    for (const r of RESERVATIONS) {
      await conn.execute(
        `INSERT IGNORE INTO reservations
           (id, trajet_id, passager_id, statut, qr_code, date_reservation)
         VALUES (?,?,?,?,?,NOW())`,
        [r.id, TRAJETS[r.tidx].id, PASSAGERS[r.pidx].id, r.statut, r.qr]
      );
    }
    counts.reservations_conf = RESERVATIONS.filter(r => r.statut !== 'annulé').length;
    counts.reservations_ann  = RESERVATIONS.filter(r => r.statut === 'annulé').length;

    // ─── 9. ÉVALUATIONS (20) ─────────────────────────────────
    console.log('[9/10] Evaluations (20)...');
    for (const e of EVALUATIONS) {
      await conn.execute(
        `INSERT IGNORE INTO evaluations
           (trajet_id, evaluateur_id, evalue_id, note, type, commentaire)
         VALUES (?,?,?,?,?,?)`,
        [TRAJETS[e.tidx].id, e.eid, e.evid, e.note, e.type, e.comment]
      );
    }
    counts.evaluations = EVALUATIONS.length;

    // Mettre à jour note_moyenne des conducteurs depuis les évaluations
    await conn.execute(`
      UPDATE conducteurs c
      JOIN (
        SELECT evalue_id, ROUND(AVG(note), 2) AS avg_note
        FROM evaluations WHERE type = 'conducteur'
        GROUP BY evalue_id
      ) AS avg_data ON c.user_id = avg_data.evalue_id
      SET c.note_moyenne = avg_data.avg_note
    `);

    // ─── 10. SIGNALEMENTS, NOTIFICATIONS, POINTS ─────────────
    console.log('[10/10] Signalements, notifications, points...');

    // Signalements (5)
    for (const s of SIGNALEMENTS) {
      await conn.execute(
        `INSERT IGNORE INTO signalements
           (reporter_id, reported_id, trajet_id, raison, description, statut)
         VALUES (?,?,?,?,?,?)`,
        [s.reporter_id, s.reported_id, s.trajet_id || null, s.raison, s.desc, s.statut]
      );
    }
    counts.signalements = SIGNALEMENTS.length;

    // Mettre à jour nombre_signalements dans users
    await conn.execute(`
      UPDATE users u
      JOIN (
        SELECT reported_id, COUNT(*) AS cnt
        FROM signalements GROUP BY reported_id
      ) s ON u.id = s.reported_id
      SET u.nombre_signalements = s.cnt
    `);

    // Notifications (10 non lues)
    for (const n of NOTIFICATIONS) {
      await conn.execute(
        `INSERT INTO notifications (user_id, titre, message, type, lu) VALUES (?,?,?,?,FALSE)`,
        [n.user_id, n.titre, n.message, n.type]
      );
    }
    counts.notifications = NOTIFICATIONS.length;

    // Points historique — passagers
    for (const p of PASSAGERS.filter(u => u.pts > 0)) {
      for (const h of buildHistorique(p.id, p.pts, 'passager')) {
        await conn.execute(
          `INSERT INTO points_historique (user_id, points, action, description) VALUES (?,?,?,?)`,
          [h.user_id, h.points, h.action, h.desc]
        );
      }
    }
    // Points historique — conducteurs vérifiés
    for (const c of CONDUCTEURS_VER) {
      for (const h of buildHistorique(c.id, c.pts, 'conducteur')) {
        await conn.execute(
          `INSERT INTO points_historique (user_id, points, action, description) VALUES (?,?,?,?)`,
          [h.user_id, h.points, h.action, h.desc]
        );
      }
    }
    // Points historique — les_deux
    for (const u of LES_DEUX) {
      for (const h of buildHistorique(u.id, u.pts, 'conducteur')) {
        await conn.execute(
          `INSERT INTO points_historique (user_id, points, action, description) VALUES (?,?,?,?)`,
          [h.user_id, h.points, h.action, h.desc]
        );
      }
    }

    await conn.commit();

    // ─── RÉSUMÉ FINAL ─────────────────────────────────────────
    printSummary(counts);

  } catch (err) {
    await conn.rollback();
    console.error('\n[ERREUR] Seed echoue :', err.message);
    if (process.env.NODE_ENV !== 'test') console.error(err.stack);
    process.exit(1);
  } finally {
    conn.release();
    process.exit(0);
  }
}

function printSummary(counts) {
  const sep = '─'.repeat(52);

  console.log('\n' + sep);
  console.log(' SEED TERMINE AVEC SUCCES');
  console.log(sep);

  console.log('\n COMPTES CREÉS (mot de passe: Test@1234)\n');

  console.log(' Admin:');
  console.log('   admin@tunisride.tn              Admin@1234');

  console.log('\n Passagers (15):');
  PASSAGERS.forEach(p => {
    const pts = String(p.pts).padStart(4);
    const lvl = p.niv.padEnd(6);
    console.log(`   ${p.email.padEnd(38)} ${pts} pts [${lvl}]`);
  });

  console.log('\n Conducteurs verifies (10):');
  CONDUCTEURS_VER.forEach(c => {
    const car = `${c.marque} ${c.modele}`;
    console.log(`   ${c.email.padEnd(38)} ${car} | ${c.plaque} | note: ${c.note}`);
  });

  console.log('\n Conducteurs en attente (3):');
  CONDUCTEURS_ATT.forEach(c => {
    console.log(`   ${c.email.padEnd(38)} ${c.marque} ${c.modele} [EN ATTENTE]`);
  });

  console.log('\n Utilisateurs les_deux (2):');
  LES_DEUX.forEach(u => {
    console.log(`   ${u.email.padEnd(38)} ${u.marque} ${u.modele} | ${u.pts} pts [${u.niv}]`);
  });

  console.log('\n Utilisateurs bloques (2):');
  BLOQUES.forEach(u => {
    console.log(`   ${u.email.padEnd(38)} [BLOQUE]`);
  });

  console.log('\n' + sep);
  console.log(' STATISTIQUES\n');
  console.log(`   Utilisateurs total     : ${1 + counts.passagers + counts.conducteurs_ver + counts.conducteurs_att + counts.les_deux + counts.bloques}`);
  console.log(`   Trajets                : ${counts.trajets} (6 termines, 2 en cours, 12 planifies)`);
  console.log(`   Reservations           : ${RESERVATIONS.length} (${counts.reservations_conf} actives + ${counts.reservations_ann} annulees)`);
  console.log(`   Evaluations            : ${counts.evaluations}`);
  console.log(`   Signalements           : ${counts.signalements} (3 en attente + 2 traites)`);
  console.log(`   Notifications          : ${counts.notifications} non lues`);

  console.log('\n ROUTES REPRESENTEES\n');
  console.log('   Sfax    -> Tunis  : 5 trajets');
  console.log('   Tunis   -> Sfax   : 4 trajets');
  console.log('   Sousse  -> Tunis  : 3 trajets');
  console.log('   Sfax    -> Sousse : 3 trajets');
  console.log('   Tunis   -> Nabeul : 2 trajets');
  console.log('   Bizerte -> Tunis  : 3 trajets');

  console.log('\n' + sep);
  console.log(' Lancer le serveur : cd backend && npm run dev');
  console.log(' Admin panel       : http://localhost:3000/admin');
  console.log(sep + '\n');
}

seed();
