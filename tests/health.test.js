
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
    
    test('deve rejeitar criar pagamento sem customer', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({amount: 10,items: [2]})

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('invalid_customer');
    });

    test('deve rejeitar criar pagamento sem customer.name', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ amount: 10, customer: { email: 'joao@example.com' }, items: [2] });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('invalid_customer')
    });

    test('deve rejeitar criar pagamento sem customer.email', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ amount: 10, customer: { name: 'Joao Teste' }, items: [2] });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('invalid_customer')
    });
    
    test('deve rejeitar criar pagamento se items não for uma lista', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ amount: 10, customer: { name: 'Joao Teste', email: 'joao@example.com' }, items: 2 });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('invalid_items')
    });
    test('deve rejeitar criar pagamento se items.quantity = 0', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ amount: 10, customer: { name: 'Joao Teste', email: 'joao@example.com' }, items: [{ quantity: 0, unit_amount: 2 }] });
        
        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('invalid_items')
    });
    test('deve rejeitar criar pagamento se items.unit_amount = 0', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ amount: 10, customer: { name: 'Joao Teste', email: 'joao@example.com'}, items: [{ quantity: 2, unit_amount: 0 }] });
    
        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('invalid_items');
    });
    test('deve rejeitar criar pagamento se amount != da soma dos items', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ amount: 8, customer: { name: 'Joao Teste', email: 'joao@example.com' }, items: [{ quantity: 2, unit_amount: 5 }] });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('invalid_items')
    })
});

describe('Autenticação da API', () => {
    test('deve rejeitar requisição sem API Key', async () => {
        const response = await request(app)
        .get('/v1/payments');
    
        expect(response.status).toBe(401);
        expect(response.body.error.code).toBe('unauthorized');
    });
    test('deve rejeitar requisição com API Key inválida', async () => {
        const response = await request(app)
        .get('/v1/payments')
        .set('Authorization', `Bearer 322`);

        expect(response.status).toBe(401);
        expect(response.body.error.code).toBe('unauthorized');
    });
});
