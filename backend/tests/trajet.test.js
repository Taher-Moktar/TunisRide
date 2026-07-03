const request = require('supertest');
const app = require('../app');

describe('Trajets API', () => {
  let adminToken;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@tunisride.tn', mot_de_passe: 'Admin@1234' });
    adminToken = res.body.accessToken;
  });

  describe('GET /api/trajets/gouvernorats', () => {
    it('devrait retourner les 24 gouvernorats', async () => {
      const res = await request(app).get('/api/trajets/gouvernorats');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(24);
    });
  });

  describe('GET /api/trajets/arrets', () => {
    it('devrait retourner les arrêts', async () => {
      const res = await request(app).get('/api/trajets/arrets');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('devrait filtrer par gouvernorat', async () => {
      const res = await request(app).get('/api/trajets/arrets?gouvernorat_id=1');
      expect(res.status).toBe(200);
      res.body.forEach(a => expect(a.gouvernorat_id).toBe(1));
    });
  });

  describe('GET /api/trajets', () => {
    it('devrait retourner la liste des trajets', async () => {
      const res = await request(app).get('/api/trajets');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  describe('POST /api/trajets', () => {
    it('devrait rejeter sans token', async () => {
      const res = await request(app).post('/api/trajets').send({});
      expect(res.status).toBe(401);
    });
  });
});
