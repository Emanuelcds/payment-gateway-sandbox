const request = require('supertest');
const app = require('../server');
const API_KEY = process.env.API_KEY;

describe('GET /health', () => {
    test('deve retornar status 200', async () => {
        const response = await request(app).get('/health');
        expect(response.status).toBe(200);
    });
}); 

describe('POST /v1/payments', () => {
    test('deve rejeitar amount igual a zero', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ amount: 0 });
        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('invalid_amount');
    });
});

describe('Autenticação da API', () => {
    test('deve reseitar requisição sem API Key', async () => {
        const response = await request(app)
        .get('/v1/payments');
    
        expect(response.status).toBe(401);
        expect(response.body.error.code).toBe('unauthorized');
    })
});