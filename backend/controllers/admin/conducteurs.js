// Admin - Validation des conducteurs et de leurs documents
const pool = require('../../config/database');
const { getIO } = require('../../config/socket');

async function getConducteursPending(req, res, next) {
  try {
    const [conducteurs] = await pool.execute(
      `SELECT c.*, u.nom, u.prenom, u.email, u.telephone, u.photo_profil, u.photo_cin
       FROM conducteurs c
       JOIN users u ON c.user_id = u.id
       WHERE c.statut_verification = 'en_attente'
       ORDER BY c.created_at ASC`
    );
    res.json(conducteurs);
  } catch (err) {
    next(err);
  }
}

// GET détails conducteur complet
async function getConducteurDetails(req, res, next) {
  try {
    const { id } = req.params; // conducteur.id
    const [rows] = await pool.execute(
      `SELECT c.*, u.nom, u.prenom, u.email, u.telephone, u.photo_profil, u.photo_cin,
       u.numero_cin, u.date_naissance, u.statut as user_statut,
       u.points_fidelite, u.niveau_fidelite, u.nombre_signalements,
       u.derniere_connexion, u.created_at as user_created_at, u.id as user_id
       FROM conducteurs c JOIN users u ON c.user_id = u.id
       WHERE c.id = ?`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Conducteur introuvable.' });

    const cond = rows[0];
    console.log('Conducteur data:', JSON.stringify(cond));

    const [trajets] = await pool.execute(
      `SELECT t.id, t.date_depart, t.heure_depart, t.statut, t.prix, t.places_total, t.places_disponibles,
       gd.nom as depart, ga.nom as arrivee,
       (SELECT COUNT(*) FROM reservations r WHERE r.trajet_id = t.id AND r.statut = 'confirmé') as nb_passagers
       FROM trajets t
       JOIN gouvernorats gd ON t.gouvernorat_depart_id = gd.id
       JOIN gouvernorats ga ON t.gouvernorat_arrivee_id = ga.id
       WHERE t.conducteur_id = ?
       ORDER BY t.date_depart DESC LIMIT 20`,
      [cond.user_id]
    );

    const [evaluations] = await pool.execute(
      `SELECT e.note, e.commentaire, e.created_at, u.prenom, u.nom
       FROM evaluations e JOIN users u ON e.evaluateur_id = u.id
       WHERE e.evalue_id = ? AND e.type = 'conducteur'
       ORDER BY e.created_at DESC LIMIT 10`,
      [cond.user_id]
    );

    res.json({ ...cond, trajets, evaluations });
  } catch (err) {
    next(err);
  }
}

async function validerConducteur(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    await conn.beginTransaction();

    const [rows] = await conn.execute('SELECT user_id FROM conducteurs WHERE id = ?', [id]);
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'Conducteur introuvable.' });
    }

    await conn.execute(
      'UPDATE conducteurs SET statut_verification = "vérifié", documents_valides = TRUE WHERE id = ?',
      [id]
    );
    await conn.execute(
      'UPDATE users SET role = CASE WHEN role = "passager" THEN "conducteur" WHEN role = "passager" THEN "conducteur" ELSE "les_deux" END WHERE id = ?',
      [rows[0].user_id]
    );

    // Notification
    await conn.execute(
      'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
      [rows[0].user_id, 'Compte conducteur validé', 'Vos documents ont été validés. Vous pouvez maintenant créer des trajets.', 'validation']
    );

    await conn.commit();

    // Notifier le conducteur en temps réel pour forcer le refresh du token
    try {
      getIO().to(`user_${rows[0].user_id}`).emit('role_updated', { newRole: 'les_deux' });
    } catch (_) {}

    res.json({ message: 'Conducteur validé.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function refuserConducteur(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { raison } = req.body;

    const [rows] = await conn.execute('SELECT user_id FROM conducteurs WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Conducteur introuvable.' });

    await conn.execute(
      'UPDATE conducteurs SET statut_verification = "refusé" WHERE id = ?',
      [id]
    );

    await conn.execute(
      'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
      [rows[0].user_id, 'Demande conducteur refusée', raison || 'Vos documents n\'ont pas été acceptés. Veuillez les soumettre à nouveau.', 'validation']
    );

    res.json({ message: 'Demande refusée.' });
  } catch (err) {
    next(err);
  } finally {
    conn.release();
  }
}

// Valider/invalider un document individuel
async function validerDocument(req, res, next) {
  try {
    const { id } = req.params;
    const { document, valide, raison } = req.body;

    const validDocs = ['cin', 'permis', 'voiture', 'selfie'];
    if (!validDocs.includes(document)) {
      return res.status(400).json({ message: 'Document invalide.' });
    }

    const field = `${document}_valide`;
    await pool.execute(
      `UPDATE conducteurs SET ${field} = ? WHERE id = ?`,
      [valide ? 1 : 0, id]
    );

    // Si refusé, enregistrer la raison
    if (!valide && raison) {
      await pool.execute(
        'UPDATE conducteurs SET refus_raison = ? WHERE id = ?',
        [raison, id]
      );
    }

    // Vérifier si tous les docs sont validés -> activer le conducteur
    const [rows] = await pool.execute(
      'SELECT cin_valide, permis_valide, voiture_valide, selfie_valide, user_id FROM conducteurs WHERE id = ?',
      [id]
    );
    if (rows.length > 0) {
      const c = rows[0];
      const allValid = c.cin_valide && c.permis_valide && c.voiture_valide && c.selfie_valide;
      if (allValid) {
        await pool.execute(
          'UPDATE conducteurs SET statut_verification = "vérifié", documents_valides = TRUE WHERE id = ?',
          [id]
        );
        await pool.execute(
          'UPDATE users SET role = CASE WHEN role = "passager" THEN "conducteur" ELSE "les_deux" END WHERE id = ?',
          [c.user_id]
        );
        await pool.execute(
          'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
          [c.user_id, 'Compte conducteur validé !', 'Tous vos documents ont été validés. Vous pouvez maintenant créer des trajets.', 'validation']
        );
      } else if (!valide) {
        // Au moins un doc refusé
        await pool.execute(
          'UPDATE conducteurs SET statut_verification = "refusé", documents_valides = FALSE WHERE id = ?',
          [id]
        );
        const docLabels = { cin: 'CIN', permis: 'Permis de conduire', voiture: 'Photo voiture', selfie: 'Selfie' };
        await pool.execute(
          'INSERT INTO notifications (user_id, titre, message, type) VALUES (?, ?, ?, ?)',
          [c.user_id, `Document refusé : ${docLabels[document]}`,
           `Votre ${docLabels[document]} a été refusé.${raison ? ' Raison : ' + raison : ' Veuillez le soumettre à nouveau.'}`,
           'validation']
        );
      }
    }

    res.json({ message: `Document ${document} ${valide ? 'validé' : 'refusé'}.` });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getConducteursPending,
  getConducteurDetails,
  validerConducteur,
  refuserConducteur,
  validerDocument
};
