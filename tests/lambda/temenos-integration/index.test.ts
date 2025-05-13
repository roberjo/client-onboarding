import { handler, sendToTemenos } from '../../../src/lambda/temenos-integration';
import { DynamoDB } from 'aws-sdk';
import axios from 'axios';
import { createAPIGatewayEvent } from '../../utils/test-utils';

// Mock AWS SDK
jest.mock('aws-sdk', () => ({
  DynamoDB: {
    DocumentClient: jest.fn(() => ({
      update: jest.fn().mockReturnThis(),
      promise: jest.fn()
    }))
  }
}));

// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('Temenos Integration Lambda', () => {
  const mockDynamoDB = new DynamoDB.DocumentClient();
  const mockUpdate = mockDynamoDB.update as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.TEMENOS_API_URL = 'https://api.temenos.com';
    process.env.TEMENOS_API_KEY = 'test-api-key';
    process.env.CLIENTS_TABLE = 'clients-table';
  });

  describe('sendToTemenos', () => {
    const mockTemenosData = {
      customerId: 'test-customer-id',
      customerType: 'INDIVIDUAL' as const,
      name: 'John Doe',
      email: 'john.doe@example.com',
      metadata: {
        source: 'onboarding-system',
        originalId: 'test-original-id',
        createdAt: new Date().toISOString()
      }
    };

    it('should successfully send data to Temenos', async () => {
      const mockResponse = {
        data: {
          customerId: 'tem-cust-123',
          status: 'CREATED'
        }
      };
      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const result = await sendToTemenos(mockTemenosData);

      expect(result).toEqual({
        success: true,
        customerId: 'tem-cust-123',
        message: 'Customer created successfully in Temenos',
        timestamp: expect.any(String)
      });
      expect(mockedAxios.post).toHaveBeenCalledWith(
        'https://api.temenos.com/customers',
        mockTemenosData,
        {
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': 'test-api-key'
          }
        }
      );
    });

    it('should handle Temenos API errors', async () => {
      const mockError = {
        response: {
          data: {
            message: 'Invalid customer data'
          }
        }
      };
      mockedAxios.post.mockRejectedValueOnce(mockError);

      await expect(sendToTemenos(mockTemenosData)).rejects.toThrow('Temenos API error: Invalid customer data');
    });
  });

  describe('handler', () => {
    const mockTransformedData = {
      customerId: 'test-customer-id',
      customerType: 'INDIVIDUAL' as const,
      name: 'John Doe',
      email: 'john.doe@example.com',
      metadata: {
        source: 'onboarding-system',
        originalId: 'test-original-id',
        createdAt: new Date().toISOString()
      }
    };

    it('should successfully process and send data to Temenos', async () => {
      const mockTemenosResponse = {
        success: true,
        customerId: 'tem-cust-123',
        message: 'Customer created successfully in Temenos',
        timestamp: new Date().toISOString()
      };
      mockedAxios.post.mockResolvedValueOnce({ data: { customerId: 'tem-cust-123' } });
      mockUpdate.promise.mockResolvedValueOnce({});

      const event = createAPIGatewayEvent({
        body: JSON.stringify({ transformedData: mockTransformedData })
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      expect(JSON.parse(response.body)).toEqual({
        message: 'Data sent to Temenos successfully',
        response: expect.objectContaining({
          success: true,
          customerId: 'tem-cust-123'
        })
      });
      expect(mockUpdate).toHaveBeenCalledWith({
        TableName: 'clients-table',
        Key: { clientId: 'test-original-id' },
        UpdateExpression: 'SET temenosResponse = :response, updatedAt = :timestamp',
        ExpressionAttributeValues: expect.any(Object)
      });
    });

    it('should handle missing request body', async () => {
      const event = createAPIGatewayEvent({});

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body)).toEqual({
        message: 'Request body is required'
      });
    });

    it('should handle missing transformed data', async () => {
      const event = createAPIGatewayEvent({
        body: JSON.stringify({})
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body)).toEqual({
        message: 'Transformed data is required'
      });
    });

    it('should handle Temenos API errors and update client record', async () => {
      const mockError = new Error('Temenos API error');
      mockedAxios.post.mockRejectedValueOnce(mockError);
      mockUpdate.promise.mockResolvedValueOnce({});

      const event = createAPIGatewayEvent({
        body: JSON.stringify({ transformedData: mockTransformedData })
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(500);
      expect(JSON.parse(response.body)).toEqual({
        message: 'Error sending data to Temenos',
        error: 'Temenos API error'
      });
      expect(mockUpdate).toHaveBeenCalledWith({
        TableName: 'clients-table',
        Key: { clientId: 'test-original-id' },
        UpdateExpression: 'SET temenosError = :error, updatedAt = :timestamp',
        ExpressionAttributeValues: expect.any(Object)
      });
    });
  });
}); 