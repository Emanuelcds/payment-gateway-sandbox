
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
    });
    test('deve aceitar criar pagamento válido', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ amount: 10, customer: { name: 'Joao Teste', email: 'joao@example.com' }, items: [{ quantity: 2, unit_amount: 5 }] });

        expect(response.status).toBe(201);
        expect(response.body.status).toBe('requires_payment_method');
    });
    test('o ID deve começar com pay...', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ amount: 10, customer: { name: 'Joao Teste', email: 'joao@example.com' }, items: [{ quantity: 2, unit_amount: 5 }] });

        const paymentId = response.body.id; 
        
        expect(response.status).toBe(201);
        expect(paymentId.startsWith('pay_')).toBe(true);
    })
});

describe('GET /v1/payments/:id', () => {
    test('consultar pagamento pelo id', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ amount:10, customer: { name: 'Joao Teste', email: 'joao@example.com' }, items: [{ quantity: 2, unit_amount: 5 }] });

        const paymentId = response.body.id;

        const consulta = await request(app)
        .get(`/v1/payments/${paymentId}`)
        .set('Authorization', `Bearer ${API_KEY}`);

        expect(consulta.status).toBe(200);
        expect(consulta.body.id).toBe(paymentId);
    });
    test('consultar pagamento inexistente', async () => {
        const response = await request(app)
        .get(`/v1/payments/pay_id_inexistente`)
        .set('Authorization', `Bearer ${API_KEY}`);

        expect(response.status).toBe(404);
        expect(response.body.error.code).toBe('not_found');
    });
});

describe('GET /v1/payments', () => {
    test('listar pagamentos', async () => {
        const response = await request(app)
        .get('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`);
    
        expect(response.status).toBe(200)
    });
    test('pagamento recém-criado deve aparecer na listagem', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ amount:10, customer: { name: 'Joao Teste', email: 'joao@example.com' }, items: [{ quantity: 2, unit_amount: 5 }] });

        const paymentId = response.body.id;

        const consulta = await request(app)
        .get('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`);

        expect(consulta.body.data.some(item => item.id === paymentId)).toBe(true);
    });
});

describe('Ciclo de vida do pagamento', () => {
    test('Confirmar pagamento com cartão aprovado', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ amount:10, customer: { name: 'Joao Teste', email: 'joao@example.com' }, items: [{ quantity: 2, unit_amount: 5 }] });
        
        expect(response.status).toBe(201);

        const paymentId = response.body.id

        const pagamento = await request(app)
        .post(`/v1/payments/${paymentId}/confirm`)
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ "card": { "number": "4242424242424242", "exp_month": 12, "exp_year": 2030, "cvc": "123" } });

        expect(pagamento.status).toBe(200);
        expect(pagamento.body.status).toBe('succeeded');
    });
    test('Recusar pagamento com cartão inválido', async () => {
        const response = await request(app)
        .post('/v1/payments')
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ amount:10, customer: { name: 'Joao Teste', email: 'joao@example.com' }, items: [{ quantity: 2, unit_amount: 5 }] });
        
        expect(response.status).toBe(201);

        const paymentId = response.body.id

        const pagamento = await request(app)
        .post(`/v1/payments/${paymentId}/confirm`)
        .set('Authorization', `Bearer ${API_KEY}`)
        .send({ "card": { "number": "4000000000000002", "exp_month": 12, "exp_year": 2030, "cvc": "123" } });

        expect(pagamento.status).toBe(200);
        expect(pagamento.body.status).toBe('failed');
    });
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
