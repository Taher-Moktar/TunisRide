const request = require('supertest');
const app = require('../app');

describe('Réservations API', () => {
  let adminToken;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@tunisride.tn', mot_de_passe: 'Admin@1234' });
    adminToken = res.body.accessToken;
  });

  describe('GET /api/reservations', () => {
    it('devrait retourner 401 sans token', async () => {
      const res = await request(app).get('/api/reservations');
      expect(res.status).toBe(401);
    });

    it('devrait retourner les réservations admin', async () => {
      const res = await request(app)
        .get('/api/reservations')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  describe('POST /api/reservations', () => {
    it('devrait rejeter sans trajet_id', async () => {
      const res = await request(app)
        .post('/api/reservations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({});
      expect(res.status).toBe(400);
    });

    it('devrait rejeter un trajet inexistant', async () => {
      const res = await request(app)
        .post('/api/reservations')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ trajet_id: '00000000-0000-0000-0000-000000000000' });
      expect(res.status).toBe(404);
    });
  });
});
