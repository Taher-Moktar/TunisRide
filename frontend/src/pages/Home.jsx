import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, useScroll, useTransform, useInView } from 'framer-motion';
import {
  Search, ArrowRight, Star, Shield, Clock, Users,
  MapPin, CheckCircle, Car, ChevronRight, Zap, Award
} from 'lucide-react';
import api from '../utils/axios';

// ─── Hook compteur animé ──────────────────────────────────────
function useCountUp(target, duration = 2200) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  const started = useRef(false);

  useEffect(() => {
    if (!inView || started.current || target === 0) return;
    started.current = true;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed  = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased    = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
      else setCount(target);
    };
    requestAnimationFrame(tick);
  }, [inView, target, duration]);

  return [count, ref];
}

// ─── Compteur affiché ─────────────────────────────────────────
function AnimatedStat({ target, suffix = '', label }) {
  const [count, ref] = useCountUp(target);
  return (
    <div ref={ref} className="text-center">
      <div className="text-4xl sm:text-5xl font-black text-[#1A2E4A] dark:text-white tabular-nums">
        {count.toLocaleString('fr-TN')}{suffix}
      </div>
      <div className="text-gray-500 dark:text-gray-400 text-sm font-medium mt-2">{label}</div>
    </div>
  );
}

// ─── Marquee villes ───────────────────────────────────────────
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

// ─── Card "Comment ça marche" avec animation scroll ───────────
function StepCard({ step, title, desc, color, index }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, delay: index * 0.18, ease: 'easeOut' }}
      className="text-center group"
    >
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black text-white mx-auto mb-5 shadow-lg group-hover:scale-110 transition-transform duration-300"
        style={{ background: color }}
      >
        {step}
      </div>
      <h3 className="font-bold text-[#1A2E4A] dark:text-white text-lg mb-2">{title}</h3>
      <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed max-w-xs mx-auto">{desc}</p>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  PAGE HOME
// ═══════════════════════════════════════════════════════════════

export default function Home() {
  const navigate     = useNavigate();
  const { scrollY }  = useScroll();
  const heroY        = useTransform(scrollY, [0, 500], [0, -80]);
  const heroOpacity  = useTransform(scrollY, [0, 300], [1, 0.6]);

  const [gouvernorats, setGouvernorats] = useState([]);
  const [form, setForm] = useState({ depart: '', arrivee: '', date: '' });
  const [publicStats, setPublicStats] = useState(null);
  const [temoignages, setTemoignages] = useState([]);

  useEffect(() => {
    api.get('/api/trajets/gouvernorats').then(r => setGouvernorats(r.data)).catch(() => {});
    api.get('/api/temoignages/publies').then(r => setTemoignages(r.data)).catch(() => {});
    fetchPublicStats();
    // Rafraîchir toutes les 5 minutes
    const interval = setInterval(fetchPublicStats, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchPublicStats = () => {
    api.get('/api/admin/stats/public')
      .then(r => setPublicStats(r.data))
      .catch(() => {});
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (form.depart)  params.set('depart',  form.depart);
    if (form.arrivee) params.set('arrivee', form.arrivee);
    if (form.date)    params.set('date',    form.date);
    navigate(`/trajets?${params.toString()}`);
  };

  const features = [
    { icon: Shield, title: 'Conducteurs vérifiés',      desc: 'Permis, CIN et voiture vérifiés par notre équipe avant toute validation.' },
    { icon: Clock,  title: 'Rappels automatiques',       desc: 'Rappels par email 2h et 30min avant le départ. Ne manquez plus jamais votre trajet.' },
    { icon: Award,  title: 'Programme fidélité',         desc: 'Gagnez des points à chaque trajet. Bronze, Argent ou Or — montez en niveau !' },
    { icon: Zap,    title: 'Alerte SOS',                  desc: 'Bouton SOS intégré pour toute urgence.' }
  ];

  const featureColors = ['#6366f1', '#00B894', '#f59e0b', '#ef4444'];

  return (
    <div className="bg-white dark:bg-gray-900">

      {/* ── HERO avec parallax ─────────────────────────────── */}
      <section className="relative bg-[#1A2E4A] overflow-hidden min-h-[88vh] flex items-center">
        {/* Grille décorative */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'radial-gradient(#00B894 1px, transparent 1px)', backgroundSize: '28px 28px' }} />

        {/* Cercles décoratifs */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#00B894]/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-16 w-80 h-80 bg-[#00B894]/8 rounded-full blur-3xl" />

        <motion.div
          style={{ y: heroY, opacity: heroOpacity }}
          className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20"
        >
          {/* Titre */}
          <div className="text-center mb-12">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            >
              <span className="inline-block bg-[#00B894]/20 text-[#00B894] text-xs font-bold tracking-widest uppercase px-4 py-1.5 rounded-full mb-6">
                Plateforme de covoiturage n°1 en Tunisie
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white mb-6 leading-tight">
                Voyagez entre les
                <span className="text-[#00B894]"> 24 gouvernorats</span>
                <br />en toute sécurité
              </h1>
              <p className="text-lg sm:text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed font-light">
                Conducteurs vérifiés · Alerte SOS · Programme fidélité
              </p>
            </motion.div>
          </div>

          {/* Formulaire de recherche */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.6 }}
            className="max-w-3xl mx-auto"
          >
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 border border-white/10">
              <form onSubmit={handleSearch}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-widest">
                      Départ
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <select
                        value={form.depart}
                        onChange={e => setForm(p => ({ ...p, depart: e.target.value }))}
                        className="w-full pl-9 pr-3 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
                      >
                        <option value="">Choisir...</option>
                        {gouvernorats.map(g => <option key={g.id} value={g.id}>{g.nom}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-widest">
                      Arrivée
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-[#00B894] w-4 h-4" />
                      <select
                        value={form.arrivee}
                        onChange={e => setForm(p => ({ ...p, arrivee: e.target.value }))}
                        className="w-full pl-9 pr-3 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
                      >
                        <option value="">Choisir...</option>
                        {gouvernorats.map(g => <option key={g.id} value={g.id}>{g.nom}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-widest">
                      Date
                    </label>
                    <input
                      type="date"
                      value={form.date}
                      onChange={e => setForm(p => ({ ...p, date: e.target.value }))}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00B894]"
                    />
                  </div>
                </div>

                {/* Bouton recherche avec effet pulse */}
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full relative flex items-center justify-center gap-2.5 py-4 bg-[#00B894] hover:bg-[#009f81] text-white rounded-xl font-bold text-base transition-colors shadow-lg shadow-[#00B894]/30 overflow-hidden"
                >
                  {/* Effet pulse de fond */}
                  <motion.div
                    className="absolute inset-0 bg-white/10 rounded-xl"
                    animate={{ opacity: [0, 0.15, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  />
                  <Search className="w-5 h-5 relative z-10" />
                  <span className="relative z-10">Rechercher un trajet</span>
                </motion.button>
              </form>
            </div>
          </motion.div>

          {/* Indicateurs rapides sous le formulaire */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="flex flex-wrap items-center justify-center gap-6 mt-8"
          >
            {[
              { icon: CheckCircle, text: 'Inscription gratuite' },
              { icon: Shield,      text: 'Conducteurs vérifiés' },
              { icon: Star,        text: 'Évaluations authentiques' }
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-1.5 text-gray-400 text-sm">
                <Icon className="w-4 h-4 text-[#00B894]" />
                {text}
              </div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* ── MARQUEE VILLES ─────────────────────────────────── */}
      <Marquee />

      {/* ── STATS ANIMÉES ──────────────────────────────────── */}
      <section className="py-16 bg-gray-50 dark:bg-gray-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            <AnimatedStat
              target={publicStats?.total_users || 0}
              suffix={publicStats?.total_users > 0 ? '+' : ''}
              label="Utilisateurs actifs"
            />
            <AnimatedStat
              target={publicStats?.total_trajets || 0}
              suffix={publicStats?.total_trajets > 0 ? '+' : ''}
              label="Trajets effectués"
            />
            <AnimatedStat
              target={publicStats?.total_reservations || 0}
              suffix={publicStats?.total_reservations > 0 ? '+' : ''}
              label="Réservations confirmées"
            />
            <AnimatedStat
              target={publicStats?.gouvernorats_couverts || 24}
              suffix=""
              label="Gouvernorats couverts"
            />
          </div>
          {publicStats?.note_moyenne && (
            <div className="flex justify-center mt-6">
              <div className="flex items-center gap-2 bg-white dark:bg-gray-700 rounded-xl px-5 py-3 shadow-sm border border-gray-200 dark:border-gray-600">
                <span className="text-2xl font-black text-[#1A2E4A] dark:text-white">{publicStats.note_moyenne}</span>
                <span className="text-amber-400 text-xl">★</span>
                <span className="text-sm text-gray-500 dark:text-gray-400">Note moyenne des conducteurs</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── FEATURES ───────────────────────────────────────── */}
      <section className="py-20 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <h2 className="text-3xl sm:text-4xl font-black text-[#1A2E4A] dark:text-white mb-4">
              Pourquoi choisir TunisRide ?
            </h2>
            <p className="text-gray-500 dark:text-gray-400 max-w-xl mx-auto">
              La plateforme la plus sécurisée et complète pour le covoiturage en Tunisie
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ delay: i * 0.12, duration: 0.5 }}
                whileHover={{ y: -6, transition: { duration: 0.2 } }}
                className="p-6 rounded-2xl border border-gray-100 dark:border-gray-700 hover:border-transparent hover:shadow-xl transition-all duration-300 group cursor-default"
                style={{ '--hover-color': featureColors[i] }}
              >
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300"
                  style={{ background: featureColors[i] + '18' }}
                >
                  <f.icon className="w-6 h-6" style={{ color: featureColors[i] }} />
                </div>
                <h3 className="font-bold text-[#1A2E4A] dark:text-white mb-2 text-base">{f.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── COMMENT ÇA MARCHE ──────────────────────────────── */}
      <section className="py-20 bg-gray-50 dark:bg-gray-800 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-14"
          >
            <h2 className="text-3xl sm:text-4xl font-black text-[#1A2E4A] dark:text-white mb-4">
              Comment ça marche ?
            </h2>
            <p className="text-gray-500 dark:text-gray-400">Trois étapes simples pour voyager</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 relative">
            {/* Ligne de connexion (desktop) */}
            <div className="absolute top-8 left-1/4 right-1/4 h-px bg-gradient-to-r from-[#00B894]/30 via-[#1A2E4A]/30 to-[#00B894]/30 hidden md:block" />

            {[
              { step: '1', title: 'Créez votre compte',    desc: 'Inscription gratuite en 2 minutes. Vérifiez votre email pour activer votre compte.', color: '#00B894' },
              { step: '2', title: 'Trouvez un trajet',     desc: 'Recherchez parmi des dizaines de trajets. Filtrez par gouvernorat, date et prix.', color: '#1A2E4A' },
              { step: '3', title: 'Voyagez en sécurité',   desc: 'Réservez votre place et voyagez sereinement. Évaluez après.', color: '#00B894' }
            ].map((s, i) => (
              <StepCard key={i} {...s} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIAL / CONFIANCE ────────────────────────── */}
      <section className="py-16 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-2xl sm:text-3xl font-black text-[#1A2E4A] dark:text-white mb-3">
              Ils voyagent avec TunisRide
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(temoignages.length > 0 ? temoignages.slice(0, 3) : [
              { nom: 'Mohamed', prenom: 'B.', note: 5, commentaire: 'Trajet Sfax-Tunis parfait, conducteur très ponctuel. Je recommande vivement !' },
              { nom: 'Amira',   prenom: 'F.', note: 5, commentaire: 'Application simple et sécurisée. Je recommande TunisRide à tous mes amis !' },
              { nom: 'Riadh',   prenom: 'H.', note: 5, commentaire: 'En tant que conducteur, j\'ai rempli toutes mes places. Excellent service !' }
            ]).map((t, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ delay: i * 0.15 }}
                className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700"
              >
                <div className="flex gap-1 mb-3">
                  {Array.from({ length: t.note }).map((_, j) => (
                    <Star key={j} className="w-4 h-4 text-amber-400 fill-amber-400" />
                  ))}
                </div>
                <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed mb-4 italic">"{t.commentaire}"</p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#1A2E4A] flex items-center justify-center overflow-hidden">
                    {t.photo_profil
                      ? <img src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/uploads/profiles/${t.photo_profil}`} alt="" className="w-8 h-8 object-cover" />
                      : <span className="text-white text-xs font-bold">{t.prenom?.[0]}{t.nom?.[0]}</span>
                    }
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#1A2E4A] dark:text-white">{t.prenom} {t.nom}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA FINAL ──────────────────────────────────────── */}
      <section className="py-20 bg-[#1A2E4A] relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'radial-gradient(#00B894 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-1 bg-gradient-to-r from-transparent via-[#00B894] to-transparent" />

        <div className="relative max-w-3xl mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="w-16 h-16 bg-[#00B894]/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Car className="text-[#00B894] w-8 h-8" />
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
              Prêt à voyager ?
            </h2>
            <p className="text-gray-300 mb-10 text-lg">
              Rejoignez plus de 5 000 utilisateurs qui voyagent mieux avec TunisRide.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/register"
                  className="flex items-center justify-center gap-2 px-8 py-4 bg-[#00B894] hover:bg-[#009f81] text-white rounded-xl font-bold text-base transition-colors shadow-lg shadow-[#00B894]/30"
                >
                  S'inscrire gratuitement
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/trajets"
                  className="flex items-center justify-center gap-2 px-8 py-4 border border-white/25 text-white rounded-xl font-bold text-base hover:bg-white/10 transition-colors"
                >
                  Voir les trajets
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
