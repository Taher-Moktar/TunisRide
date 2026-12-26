const multer = require('multer');
const path = require('path');
const { randomUUID: uuidv4 } = require('crypto');
const fs = require('fs');

// Créer les dossiers si inexistants
const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let folder = path.join(__dirname, '..', 'uploads');
    if (file.fieldname === 'photo_profil') folder = path.join(folder, 'profiles');
    else if (file.fieldname === 'photo_cin_recto') folder = path.join(folder, 'divers');
    else if (file.fieldname === 'selfie_cin') folder = path.join(folder, 'divers');
    else if (file.fieldname === 'photo_permis') folder = path.join(folder, 'permis');
    else if (file.fieldname === 'photo_voiture') folder = path.join(folder, 'voitures');
    else folder = path.join(folder, 'divers');
    ensureDir(folder);
    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, uuidv4() + ext);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Format non supporté. Utilisez JPG, PNG ou WEBP.'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
});

module.exports = upload;
