import { handler } from '../../../src/lambda/api/check-status';
import { createAPIGatewayEvent } from '../../utils/test-utils';
import { DynamoDB, StepFunctions } from 'aws-sdk';

// Mock AWS SDK
jest.mock('aws-sdk', () => ({
  DynamoDB: {
    DocumentClient: jest.fn(() => ({
      get: jest.fn().mockReturnValue({
        promise: jest.fn().mockResolvedValue({
          Item: {
            clientId: 'test-client-id',
            status: 'IN_PROGRESS',
            currentStep: 'VALIDATION',
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z'
          }
        })
      })
    }))
  },
  StepFunctions: jest.fn(() => ({
    describeExecution: jest.fn().mockReturnValue({
      promise: jest.fn().mockResolvedValue({
        status: 'RUNNING',
        output: JSON.stringify({
          currentStep: 'VALIDATION',
          status: 'IN_PROGRESS'
        })
      })
    })
  }))
}));

describe('Check Status Lambda', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should successfully return onboarding status', async () => {
    const event = createAPIGatewayEvent(null, { clientId: 'test-client-id' });

    const response = await handler(event);

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body)).toEqual({
      clientId: 'test-client-id',
      status: 'IN_PROGRESS',
      currentStep: 'VALIDATION',
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
      executionStatus: 'RUNNING'
    });
  });

  it('should return 400 for missing clientId', async () => {
    const event = createAPIGatewayEvent();

    const response = await handler(event);

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Client ID is required'
    });
  });

  it('should return 404 for non-existent client', async () => {
    const event = createAPIGatewayEvent(null, { clientId: 'non-existent-id' });

    // Mock DynamoDB to return no item
    const mockDynamoDB = new DynamoDB.DocumentClient();
    (mockDynamoDB.get as jest.Mock).mockReturnValue({
      promise: jest.fn().mockResolvedValue({ Item: null })
    });

    const response = await handler(event);

    expect(response.statusCode).toBe(404);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Client not found'
    });
  });

  it('should return 500 for DynamoDB error', async () => {
    const event = createAPIGatewayEvent(null, { clientId: 'test-client-id' });

    // Mock DynamoDB error
    const mockDynamoDB = new DynamoDB.DocumentClient();
    (mockDynamoDB.get as jest.Mock).mockReturnValue({
      promise: jest.fn().mockRejectedValue(new Error('DynamoDB error'))
    });

    const response = await handler(event);

    expect(response.statusCode).toBe(500);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Internal server error'
    });
  });

  it('should return 500 for Step Functions error', async () => {
    const event = createAPIGatewayEvent(null, { clientId: 'test-client-id' });

    // Mock Step Functions error
    const mockStepFunctions = new StepFunctions();
    (mockStepFunctions.describeExecution as jest.Mock).mockReturnValue({
      promise: jest.fn().mockRejectedValue(new Error('Step Functions error'))
    });

    const response = await handler(event);

    expect(response.statusCode).toBe(500);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Internal server error'
    });
  });
}); 