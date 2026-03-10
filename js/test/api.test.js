const request = require('supertest');
const app = require('../server');

describe('Custom-C-Print REST API', () => {
  describe('GET /', () => {
    it('should return API documentation', async () => {
      const res = await request(app).get('/');
      expect(res.statusCode).toBe(200);
      expect(res.body.name).toBe('Custom-C-Print REST API');
      expect(res.body.endpoints).toBeDefined();
    });
  });

  describe('GET /health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/health');
      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('healthy');
      expect(res.body.service).toBe('Custom-C-Print REST API');
    });
  });

  describe('GET /specifiers', () => {
    it('should return built-in specifiers', async () => {
      const res = await request(app).get('/specifiers');
      expect(res.statusCode).toBe(200);
      expect(res.body.builtInSpecifiers).toBeDefined();
      expect(res.body.builtInSpecifiers['%s']).toBe('string');
      expect(res.body.builtInSpecifiers['%i']).toBe('int');
    });
  });

  describe('POST /print', () => {
    it('should format string with basic specifiers', async () => {
      const res = await request(app)
        .post('/print')
        .send({
          template: 'Hello %s, you are %i years old!',
          args: ['Alice', 25]
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.result).toBe('Hello Alice, you are 25 years old!');
      expect(res.body.template).toBe('Hello %s, you are %i years old!');
      expect(res.body.args).toEqual(['Alice', 25]);
    });

    it('should handle multiple format specifiers', async () => {
      const res = await request(app)
        .post('/print')
        .send({
          template: 'Name: %s, Age: %i, Height: %f, Grade: %c',
          args: ['John', 30, 5.9, 65]
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.result).toBe('Name: John, Age: 30, Height: 5.9, Grade: A');
    });

    it('should handle literal % characters', async () => {
      const res = await request(app)
        .post('/print')
        .send({
          template: 'Discount: %i%% off',
          args: [20]
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.result).toBe('Discount: 20% off');
    });

    it('should return error for missing template', async () => {
      const res = await request(app)
        .post('/print')
        .send({
          args: ['test']
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe('Missing required field: template');
    });

    it('should return error for mismatched arguments', async () => {
      const res = await request(app)
        .post('/print')
        .send({
          template: 'Hello %s %s',
          args: ['Alice']
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe('Not enough arguments for format specifiers');
    });

    it('should return error for unknown specifier', async () => {
      const res = await request(app)
        .post('/print')
        .send({
          template: 'Hello %z',
          args: ['test']
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe('Unknown format specifier: %z');
    });
  });

  describe('POST /register and custom formats', () => {
    it('should register a custom format handler', async () => {
      const res = await request(app)
        .post('/register')
        .send({
          specifier: 'v',
          handler: 'return "[" + JSON.parse(arg).join(", ") + "]";'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toBe('Custom format handler registered for %v');
      expect(res.body.registered).toBe(true);
    });

    it('should use registered custom format handler', async () => {
      // First register the handler
      await request(app)
        .post('/register')
        .send({
          specifier: 'v',
          handler: 'return "[" + JSON.parse(arg).join(", ") + "]";'
        });

      // Then use it
      const res = await request(app)
        .post('/print')
        .send({
          template: 'Vector: %v',
          args: ['[1, 2, 3]']
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.result).toBe('Vector: [1, 2, 3]');
    });

    it('should return error for invalid specifier', async () => {
      const res = await request(app)
        .post('/register')
        .send({
          specifier: 'abc',
          handler: 'return arg;'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe('Specifier must be a single character');
    });

    it('should return error for missing handler', async () => {
      const res = await request(app)
        .post('/register')
        .send({
          specifier: 'v'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe('Handler must be a JavaScript function as string');
    });
  });

  describe('GET /formats', () => {
    it('should return registered custom formats', async () => {
      // Register a format first
      await request(app)
        .post('/register')
        .send({
          specifier: 't',
          handler: 'return new Date(arg).toISOString();'
        });

      const res = await request(app).get('/formats');
      expect(res.statusCode).toBe(200);
      expect(res.body.customFormatHandlers).toBeDefined();
      expect(res.body.count).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Error handling', () => {
    it('should return 404 for unknown endpoints', async () => {
      const res = await request(app).get('/unknown');
      expect(res.statusCode).toBe(404);
      expect(res.body.error).toBe('Not found');
    });
  });
});