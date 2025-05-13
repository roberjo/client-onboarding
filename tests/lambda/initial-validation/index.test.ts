import { handler, validateClientData } from '../../../src/lambda/initial-validation';
import { createAPIGatewayEvent } from '../../utils/test-utils';
import { DynamoDB } from 'aws-sdk';

// Mock AWS SDK
jest.mock('aws-sdk', () => ({
  DynamoDB: {
    DocumentClient: jest.fn(() => ({
      put: jest.fn().mockReturnValue({
        promise: jest.fn().mockResolvedValue({})
      }),
      query: jest.fn().mockReturnValue({
        promise: jest.fn().mockResolvedValue({ Items: [] })
      })
    }))
  }
}));

describe('Initial Validation Lambda', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('validateClientData', () => {
    it('should validate individual client data correctly', () => {
      const clientData = {
        clientName: 'John Doe',
        clientType: 'INDIVIDUAL',
        contactEmail: 'john@example.com',
        dateOfBirth: '1990-01-01',
        address: {
          street: '123 Main St',
          city: 'New York',
          state: 'NY',
          country: 'USA',
          postalCode: '10001'
        }
      };

      const result = validateClientData(clientData);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should validate corporate client data correctly', () => {
      const clientData = {
        clientName: 'Acme Corp',
        clientType: 'CORPORATE',
        contactEmail: 'contact@acme.com',
        taxId: '123456789',
        registrationNumber: 'REG123456'
      };

      const result = validateClientData(clientData);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return errors for missing required fields', () => {
      const clientData = {
        clientName: '',
        clientType: 'INDIVIDUAL',
        contactEmail: ''
      };

      const result = validateClientData(clientData);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Client name is required');
      expect(result.errors).toContain('Contact email is required');
    });

    it('should validate email format', () => {
      const clientData = {
        clientName: 'John Doe',
        clientType: 'INDIVIDUAL',
        contactEmail: 'invalid-email'
      };

      const result = validateClientData(clientData);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invalid email format');
    });

    it('should validate date of birth format', () => {
      const clientData = {
        clientName: 'John Doe',
        clientType: 'INDIVIDUAL',
        contactEmail: 'john@example.com',
        dateOfBirth: '01-01-1990' // Invalid format
      };

      const result = validateClientData(clientData);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Invalid date of birth format. Use YYYY-MM-DD');
    });
  });

  describe('handler', () => {
    it('should successfully validate and store client data', async () => {
      const clientData = {
        clientName: 'John Doe',
        clientType: 'INDIVIDUAL',
        contactEmail: 'john@example.com',
        dateOfBirth: '1990-01-01'
      };

      const event = createAPIGatewayEvent(clientData);
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Client data validated successfully');
      expect(body.clientId).toBeDefined();
    });

    it('should return 400 for invalid request body', async () => {
      const event = createAPIGatewayEvent({ invalid: 'data' });
      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body)).toEqual({
        message: 'Validation failed',
        errors: expect.any(Array)
      });
    });

    it('should return 409 for duplicate client', async () => {
      const clientData = {
        clientName: 'John Doe',
        clientType: 'INDIVIDUAL',
        contactEmail: 'john@example.com',
        dateOfBirth: '1990-01-01'
      };

      // Mock DynamoDB to return existing client
      const mockDynamoDB = new DynamoDB.DocumentClient();
      (mockDynamoDB.query as jest.Mock).mockReturnValue({
        promise: jest.fn().mockResolvedValue({
          Items: [{ clientId: 'existing-id' }]
        })
      });

      const event = createAPIGatewayEvent(clientData);
      const response = await handler(event);

      expect(response.statusCode).toBe(409);
      expect(JSON.parse(response.body)).toEqual({
        message: 'Client with this email already exists'
      });
    });

    it('should return 500 for DynamoDB error', async () => {
      const clientData = {
        clientName: 'John Doe',
        clientType: 'INDIVIDUAL',
        contactEmail: 'john@example.com',
        dateOfBirth: '1990-01-01'
      };

      // Mock DynamoDB error
      const mockDynamoDB = new DynamoDB.DocumentClient();
      (mockDynamoDB.put as jest.Mock).mockReturnValue({
        promise: jest.fn().mockRejectedValue(new Error('DynamoDB error'))
      });

      const event = createAPIGatewayEvent(clientData);
      const response = await handler(event);

      expect(response.statusCode).toBe(500);
      expect(JSON.parse(response.body)).toEqual({
        message: 'Internal server error'
      });
    });
  });
}); 