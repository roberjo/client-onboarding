import { handler, transformToTemenosFormat } from '../../../src/lambda/data-transformation';
import { createAPIGatewayEvent } from '../../utils/test-utils';
import { DynamoDB } from 'aws-sdk';

// Mock AWS SDK
jest.mock('aws-sdk', () => ({
  DynamoDB: {
    DocumentClient: jest.fn(() => ({
      update: jest.fn().mockReturnValue({
        promise: jest.fn().mockResolvedValue({})
      })
    }))
  }
}));

describe('Data Transformation Lambda', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('transformToTemenosFormat', () => {
    it('should transform individual client data correctly', () => {
      const clientData = {
        clientId: 'test-id',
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

      const result = transformToTemenosFormat(clientData);

      expect(result).toEqual({
        customerId: 'CUST-test-id',
        customerType: 'INDIVIDUAL',
        name: 'John Doe',
        email: 'john@example.com',
        dateOfBirth: '1990-01-01',
        address: {
          line1: '123 Main St',
          city: 'New York',
          state: 'NY',
          country: 'USA',
          postalCode: '10001'
        },
        metadata: {
          source: 'ONBOARDING_SYSTEM',
          originalId: 'test-id',
          createdAt: expect.any(String)
        }
      });
    });

    it('should transform corporate client data correctly', () => {
      const clientData = {
        clientId: 'test-id',
        clientName: 'Acme Corp',
        clientType: 'CORPORATE',
        contactEmail: 'contact@acme.com',
        taxId: '123456789',
        registrationNumber: 'REG123456'
      };

      const result = transformToTemenosFormat(clientData);

      expect(result).toEqual({
        customerId: 'CUST-test-id',
        customerType: 'CORPORATE',
        name: 'Acme Corp',
        email: 'contact@acme.com',
        taxIdentificationNumber: '123456789',
        registrationNumber: 'REG123456',
        metadata: {
          source: 'ONBOARDING_SYSTEM',
          originalId: 'test-id',
          createdAt: expect.any(String)
        }
      });
    });

    it('should handle missing optional fields', () => {
      const clientData = {
        clientId: 'test-id',
        clientName: 'John Doe',
        clientType: 'INDIVIDUAL',
        contactEmail: 'john@example.com'
      };

      const result = transformToTemenosFormat(clientData);

      expect(result).toEqual({
        customerId: 'CUST-test-id',
        customerType: 'INDIVIDUAL',
        name: 'John Doe',
        email: 'john@example.com',
        metadata: {
          source: 'ONBOARDING_SYSTEM',
          originalId: 'test-id',
          createdAt: expect.any(String)
        }
      });
    });
  });

  describe('handler', () => {
    it('should successfully transform and store data', async () => {
      const clientData = {
        clientId: 'test-id',
        clientName: 'John Doe',
        clientType: 'INDIVIDUAL',
        contactEmail: 'john@example.com',
        dateOfBirth: '1990-01-01'
      };

      const event = createAPIGatewayEvent(clientData);
      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Data transformed successfully');
      expect(body.data).toEqual(expect.objectContaining({
        customerId: 'CUST-test-id',
        customerType: 'INDIVIDUAL',
        name: 'John Doe',
        email: 'john@example.com'
      }));
    });

    it('should return 400 for missing request body', async () => {
      const event = createAPIGatewayEvent(null);
      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body)).toEqual({
        message: 'Request body is required'
      });
    });

    it('should return 500 for DynamoDB error', async () => {
      const clientData = {
        clientId: 'test-id',
        clientName: 'John Doe',
        clientType: 'INDIVIDUAL',
        contactEmail: 'john@example.com',
        dateOfBirth: '1990-01-01'
      };

      // Mock DynamoDB error
      const mockDynamoDB = new DynamoDB.DocumentClient();
      (mockDynamoDB.update as jest.Mock).mockReturnValue({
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