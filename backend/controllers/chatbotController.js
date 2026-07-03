// Chatbot TunisRide — système de réponses par mots clés, 100% gratuit

const RESPONSES = {
  reservation: {
    fr: "Pour réserver un trajet sur TunisRide, allez sur la page Trajets, choisissez votre départ et destination, sélectionnez un trajet disponible et cliquez sur Réserver.",
    ar: "لحجز رحلة على TunisRide، اذهب إلى صفحة الرحلات، اختر نقطة الانطلاق والوجهة، ثم انقر على حجز.",
    en: "To book a ride on TunisRide, go to the Trips page, choose your departure and destination, select an available trip and click Reserve."
  },
  creer_trajet: {
    fr: "Pour créer un trajet, connectez-vous en tant que conducteur, allez dans Mes Trajets et cliquez sur Créer un trajet. Remplissez les informations du trajet.",
    ar: "لإنشاء رحلة، سجل الدخول كسائق، اذهب إلى رحلاتي وانقر على إنشاء رحلة.",
    en: "To create a trip, log in as a driver, go to My Trips and click Create a Trip."
  },
  annuler: {
    fr: "Pour annuler une réservation, allez dans Mes Réservations, trouvez la réservation concernée et cliquez sur Annuler.",
    ar: "لإلغاء حجز، اذهب إلى حجوزاتي، ابحث عن الحجز المعني وانقر على إلغاء.",
    en: "To cancel a reservation, go to My Reservations, find the reservation and click Cancel."
  },
  prix: {
    fr: "Les prix sur TunisRide varient entre 10 et 35 TND selon la distance entre les gouvernorats. Notre IA suggère le prix optimal pour chaque trajet.",
    ar: "تتراوح الأسعار على TunisRide بين 10 و35 دينار حسب المسافة بين الولايات.",
    en: "Prices on TunisRide range from 10 to 35 TND depending on the distance between governorates."
  },
  sos: {
    fr: "En cas d'urgence, appuyez sur le bouton SOS rouge visible sur toutes les pages. Un email urgent sera envoyé à l'administrateur immédiatement.",
    ar: "في حالة الطوارئ، اضغط على زر SOS الأحمر. سيتم إرسال بريد إلكتروني عاجل للمسؤول فوراً.",
    en: "In case of emergency, press the red SOS button visible on all pages."
  },
  fidelite: {
    fr: "Le système de fidélité TunisRide : Bronze 0-100 points, Argent 101-300 points, Or 301+ points. Gagnez des points à chaque trajet !",
    ar: "نظام الولاء: برونز 0-100 نقطة، فضي 101-300 نقطة، ذهبي 301+ نقطة.",
    en: "TunisRide loyalty system: Bronze 0-100 points, Silver 101-300 points, Gold 301+ points."
  },
  documents: {
    fr: "Pour devenir conducteur, vous devez soumettre votre CIN, permis de conduire et photo de voiture. L'admin vérifie et valide vos documents.",
    ar: "لتصبح سائقاً، يجب تقديم بطاقة الهوية، رخصة القيادة وصورة السيارة.",
    en: "To become a driver, you must submit your ID, driving license and car photo."
  },
  compte: {
    fr: "Gérez votre profil depuis la page Mon Profil. Vous pouvez modifier vos informations, changer votre photo et consulter votre historique.",
    ar: "أدر ملفك الشخصي من صفحة ملفي. يمكنك تعديل معلوماتك وتغيير صورتك.",
    en: "Manage your profile from the My Profile page."
  },
  conducteur: {
    fr: "Les conducteurs TunisRide sont vérifiés par notre équipe. Vous pouvez voir leur note, leurs avis et leur historique avant de réserver.",
    ar: "سائقو TunisRide موثقون من فريقنا. يمكنك رؤية تقييماتهم قبل الحجز.",
    en: "TunisRide drivers are verified by our team. You can see their ratings before booking."
  },
  contact: {
    fr: "Pour contacter le support TunisRide, envoyez un email à support@tunisride.tn",
    ar: "للتواصل مع دعم TunisRide، أرسل بريداً إلكترونياً إلى support@tunisride.tn",
    en: "To contact TunisRide support, send an email to support@tunisride.tn"
  },
  gouvernorats: {
    fr: "TunisRide couvre les 24 gouvernorats de Tunisie : Tunis, Ariana, Ben Arous, Manouba, Nabeul, Zaghouan, Bizerte, Béja, Jendouba, Le Kef, Siliana, Sousse, Monastir, Mahdia, Sfax, Kairouan, Kasserine, Sidi Bouzid, Gabès, Medenine, Tataouine, Gafsa, Tozeur et Kébili.",
    ar: "TunisRide تغطي 24 ولاية تونسية: تونس، أريانة، بن عروس، منوبة، نابل، زغوان، بنزرت، باجة، جندوبة، الكاف، سليانة، سوسة، المنستير، المهدية، صفاقس، القيروان، القصرين، سيدي بوزيد، قابس، مدنين، تطاوين، قفصة، توزر وقبلي.",
    en: "TunisRide covers all 24 governorates of Tunisia: Tunis, Ariana, Ben Arous, Manouba, Nabeul, Zaghouan, Bizerte, Béja, Jendouba, Le Kef, Siliana, Sousse, Monastir, Mahdia, Sfax, Kairouan, Kasserine, Sidi Bouzid, Gabès, Medenine, Tataouine, Gafsa, Tozeur and Kébili."
  },
  qr_code: {
    fr: "Après votre réservation, un QR Code est généré et envoyé par email. Le conducteur le scanne au moment du départ pour valider votre présence.",
    ar: "بعد حجزك، يتم إنشاء رمز QR وإرساله عبر البريد الإلكتروني. يقوم السائق بمسحه عند الانطلاق للتحقق من وجودك.",
    en: "After your reservation, a QR Code is generated and sent by email. The driver scans it at departure to validate your presence."
  },
  notation: {
    fr: "Après chaque trajet, vous pouvez noter le conducteur et laisser un commentaire. Les conducteurs sont notés de 1 à 5 étoiles.",
    ar: "بعد كل رحلة، يمكنك تقييم السائق وترك تعليق. يتم تقييم السائقين من 1 إلى 5 نجوم.",
    en: "After each trip, you can rate the driver and leave a comment. Drivers are rated from 1 to 5 stars."
  },
  mot_de_passe: {
    fr: "Pour réinitialiser votre mot de passe, cliquez sur Mot de passe oublié sur la page de connexion. Un lien de réinitialisation sera envoyé à votre email.",
    ar: "لإعادة تعيين كلمة المرور، انقر على نسيت كلمة المرور في صفحة تسجيل الدخول.",
    en: "To reset your password, click Forgot Password on the login page. A reset link will be sent to your email."
  },
  signalement: {
    fr: "Pour signaler un conducteur ou passager, visitez son profil public et utilisez le bouton Signaler. Notre équipe traite tous les signalements.",
    ar: "للإبلاغ عن سائق أو راكب، قم بزيارة ملفه الشخصي وانقر على زر الإبلاغ.",
    en: "To report a driver or passenger, visit their public profile and use the Report button."
  },
  default: {
    fr: "Je suis l'assistant TunisRide. Je peux vous aider avec les réservations, les trajets, votre compte et la sécurité. Comment puis-je vous aider ?",
    ar: "أنا مساعد TunisRide. يمكنني مساعدتك في الحجوزات والرحلات وحسابك. كيف يمكنني مساعدتك؟",
    en: "I am the TunisRide assistant. I can help you with reservations, trips, your account and security. How can I help you?"
  }
};

// Mots clés par sujet — ordre : du plus spécifique au plus général
const KEYWORDS = {
  annuler:      ['annul', 'cancel', 'إلغاء', 'الغاء'],
  prix:         ['prix', 'tarif', 'coût', 'cout', 'combien', 'price', 'cost', 'سعر', 'تكلف', 'بكم'],
  reservation:  ['réserv', 'reserver', 'réservation', 'book', 'booking', 'حجز', 'احجز'],
  creer_trajet: ['créer', 'creer', 'nouveau trajet', 'proposer', 'create', 'trip', 'إنشاء', 'انشاء'],
  sos:          ['sos', 'urgence', 'danger', 'emergency', 'طوارئ', 'خطر', 'مساعدة عاجلة'],
  fidelite:     ['fidél', 'fidel', 'points', 'bronze', 'argent', 'niveau or', 'gold', 'loyalty', 'reward', 'نقاط', 'ولاء'],
  documents:    ['document', 'permis', 'cin', 'carte', 'license', 'licence', 'vérif', 'verif', 'وثيقة', 'رخصة', 'هوية'],
  compte:       ['profil', 'compte', 'account', 'profile', 'photo', 'modifier', 'information', 'حساب', 'ملف'],
  conducteur:   ['conducteur', 'chauffeur', 'driver', 'سائق', 'شوفير'],
  contact:      ['contact', 'support', 'aide', 'help', 'email', 'مساعدة', 'تواصل', 'دعم'],
  gouvernorats: ['gouvernorat', 'wilaya', 'ولاية', 'région', 'region', 'ville', 'couvert', 'zone', 'sfax', 'tunis', 'sousse', 'nabeul', 'bizerte', 'monastir', 'mahdia', 'kairouan', 'gabès', 'gabes', 'gafsa', 'tozeur', 'kébili', 'kebili'],
  qr_code:      ['qr', 'qrcode', 'code', 'scan', 'scanner', 'valider', 'رمز'],
  notation:     ['not', 'étoile', 'etoile', 'avis', 'évaluation', 'evaluation', 'star', 'rating', 'تقييم', 'نجوم'],
  mot_de_passe: ['mot de passe', 'password', 'mdp', 'oublié', 'oublie', 'réinitialiser', 'reset', 'كلمة مرور', 'نسيت'],
  signalement:  ['signal', 'report', 'plainte', 'إبلاغ', 'بلاغ']
};

function detectLang(msg) {
  if (/[\u0600-\u06FF]/.test(msg)) return 'ar';
  const lower = msg.toLowerCase();
  const enWords = ['how', 'what', 'where', 'when', 'why', 'can', 'book', 'trip', 'help', 'create', 'cancel', 'price', 'driver', 'account'];
  if (enWords.some(w => lower.includes(w))) return 'en';
  return 'fr';
}

function detectTopic(msg) {
  const lower = msg.toLowerCase();
  for (const [topic, words] of Object.entries(KEYWORDS)) {
    if (words.some(w => lower.includes(w))) return topic;
  }
  return 'default';
}

async function sendMessage(req, res) {
  try {
    const { message } = req.body;
    if (!message?.trim()) {
      return res.status(400).json({ error: 'Message requis.' });
    }

    const lang  = detectLang(message);
    const topic = detectTopic(message);
    const reply = RESPONSES[topic][lang] || RESPONSES[topic].fr;

    // Légère latence simulée pour effet "en train d'écrire"
    await new Promise(r => setTimeout(r, 400));

    res.json({ reply });
  } catch (err) {
    console.error('[Chatbot] Erreur:', err.message);
    res.status(200).json({
      reply: 'Je rencontre un problème technique. Veuillez contacter support@tunisride.tn'
    });
  }
}

module.exports = { sendMessage };
