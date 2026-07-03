const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

// Seuils de validation
const CONFIG = {
  MIN_WIDTH: 100,
  MIN_HEIGHT: 100,
  MIN_SIZE_BYTES: 5 * 1024,        // 5 KB
  MAX_SIZE_BYTES: 5 * 1024 * 1024, // 5 MB
  MIN_BRIGHTNESS: 30,              // 0–255
  MAX_BRIGHTNESS: 250,             // image sur-exposée
  BLUR_THRESHOLD: 100,             // variance laplacien
  SELFIE_MIN_WIDTH: 300,
  SELFIE_MIN_HEIGHT: 300,
  PERMIS_MIN_WIDTH: 400,
  PERMIS_MIN_HEIGHT: 250
};

/**
 * Calcule la variance du laplacien (détection flou)
 * via l'écart-type de la channel rouge convoluée
 */
async function computeBlurScore(filePath) {
  try {
    // Convolution laplacien : accentue les bords — faible variance = flou
    const { data, info } = await sharp(filePath)
      .greyscale()
      .resize({ width: 256, fit: 'inside' })
      .convolve({ width: 3, height: 3, kernel: [0, -1, 0, -1, 4, -1, 0, -1, 0] })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const pixels = new Uint8Array(data);
    const n = pixels.length;
    const mean = pixels.reduce((s, p) => s + p, 0) / n;
    const variance = pixels.reduce((s, p) => s + Math.pow(p - mean, 2), 0) / n;
    return variance;
  } catch {
    return null;
  }
}

/**
 * Validation générique d'une image (CIN, permis, selfie, profil)
 * @param {string} filePath  chemin absolu du fichier
 * @param {'cin'|'permis'|'selfie'|'generic'} type
 */
async function validateImage(filePath, type = 'generic') {
  const errors = [];

  // ─── Existence & taille fichier ───────────────────────────────
  try {
    const stat = fs.statSync(filePath);
    if (stat.size < CONFIG.MIN_SIZE_BYTES) {
      errors.push(`Fichier trop petit (${Math.round(stat.size / 1024)} Ko). Minimum : 5 Ko. Vérifiez la qualité.`);
    }
    if (stat.size > CONFIG.MAX_SIZE_BYTES) {
      errors.push(`Fichier trop lourd (${Math.round(stat.size / 1024 / 1024)} Mo). Maximum : 5 Mo.`);
    }
  } catch {
    errors.push('Fichier image introuvable ou inaccessible.');
    return { valid: false, errors };
  }

  // ─── Métadonnées sharp ─────────────────────────────────────────
  let metadata;
  try {
    metadata = await sharp(filePath).metadata();
  } catch {
    errors.push('Fichier image invalide ou corrompu.');
    return { valid: false, errors };
  }

  if (!metadata.width || !metadata.height) {
    errors.push('Impossible de lire les dimensions de l\'image.');
    return { valid: false, errors };
  }

  // ─── Résolution minimale selon le type ────────────────────────
  const minW = type === 'selfie' ? CONFIG.SELFIE_MIN_WIDTH
             : type === 'permis' ? CONFIG.PERMIS_MIN_WIDTH
             : CONFIG.MIN_WIDTH;
  const minH = type === 'selfie' ? CONFIG.SELFIE_MIN_HEIGHT
             : type === 'permis' ? CONFIG.PERMIS_MIN_HEIGHT
             : CONFIG.MIN_HEIGHT;

  if (metadata.width < minW || metadata.height < minH) {
    errors.push(`Résolution insuffisante (${metadata.width}×${metadata.height}px). Minimum : ${minW}×${minH}px.`);
  }

  // ─── Orientation permis (paysage obligatoire) ──────────────────
  if (type === 'permis' && metadata.height > metadata.width) {
    errors.push('Veuillez photographier le permis en mode paysage (horizontal).');
  }

  // ─── Luminosité ────────────────────────────────────────────────
  try {
    const stats = await sharp(filePath)
      .resize({ width: 256, fit: 'inside' })
      .stats();
    const channels = stats.channels.slice(0, 3); // RGB only
    const avgBrightness = channels.reduce((s, c) => s + c.mean, 0) / channels.length;

    if (avgBrightness < CONFIG.MIN_BRIGHTNESS) {
      errors.push('Image trop sombre. Veuillez reprendre la photo en bonne lumière (près d\'une fenêtre ou avec le flash).');
    }
    if (avgBrightness > CONFIG.MAX_BRIGHTNESS) {
      errors.push('Image sur-exposée (trop claire). Évitez de pointer vers une source lumineuse directe.');
    }
  } catch {
    // ignore — sharp peut échouer sur certains formats
  }

  // ─── Détection flou ────────────────────────────────────────────
  const blurScore = await computeBlurScore(filePath);
  if (blurScore !== null && blurScore < CONFIG.BLUR_THRESHOLD) {
    errors.push('Image floue. Stabilisez votre appareil et assurez-vous que le texte est lisible.');
  }

  return { valid: errors.length === 0, errors };
}

module.exports = { validateImage };
