const request = require('supertest');
const app = require('../app');

// Note: Ces tests nécessitent une base de données MySQL active

describe('Auth API', () => {
  const testUser = {
    nom: 'Test',
    prenom: 'User',
    email: `test_${Date.now()}@tunisride.test`,
    mot_de_passe: 'TestPass123!'
  };

  let accessToken;

  describe('POST /api/auth/register', () => {
    it('devrait exiger une photo de profil', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send(testUser);

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Photo de profil obligatoire');
    });

    it('devrait rejeter un email déjà utilisé', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...testUser, email: 'admin@tunisride.tn' });

      expect(res.status).toBe(409);
    });

    it('devrait rejeter un mot de passe trop court', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...testUser, mot_de_passe: '123' });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('devrait connecter l\'admin', async () => {
      // Forcer statut actif pour test admin
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@tunisride.tn', mot_de_passe: 'Admin@1234' });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('user');
      expect(res.body.user.role).toBe('admin');
      accessToken = res.body.accessToken;
    });

    it('devrait rejeter un mauvais mot de passe', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@tunisride.tn', mot_de_passe: 'wrongpassword' });

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/auth/verify-email', () => {
    it('devrait retourner 400 pour un code invalide', async () => {
      const res = await request(app)
        .post('/api/auth/verify-email')
        .send({ email: 'admin@tunisride.tn', code: '000000' });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/auth/forgot-password', () => {
    it('devrait toujours retourner 200 (sécurité)', async () => {
      const res = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'nonexistent@test.com' });

      expect(res.status).toBe(200);
    });
  });

  describe('Routes protégées', () => {
    it('devrait retourner 401 sans token', async () => {
      const res = await request(app).get('/api/users/profile');
      expect(res.status).toBe(401);
    });
  });
});
