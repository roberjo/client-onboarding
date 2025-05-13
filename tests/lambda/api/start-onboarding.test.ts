import { handler } from '../../../src/lambda/api/start-onboarding';
import { createAPIGatewayEvent, createTestClient } from '../../utils/test-utils';
import { DynamoDB, StepFunctions } from 'aws-sdk';

// Mock AWS SDK
jest.mock('aws-sdk', () => ({
  DynamoDB: {
    DocumentClient: jest.fn(() => ({
      put: jest.fn().mockReturnValue({
        promise: jest.fn().mockResolvedValue({})
      })
    }))
  },
  StepFunctions: jest.fn(() => ({
    startExecution: jest.fn().mockReturnValue({
      promise: jest.fn().mockResolvedValue({
        executionArn: 'test-execution-arn'
      })
    })
  }))
}));

describe('Start Onboarding Lambda', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should successfully start onboarding process', async () => {
    const testClient = createTestClient();
    const event = createAPIGatewayEvent(testClient);

    const response = await handler(event);

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Onboarding process started successfully',
      executionArn: 'test-execution-arn'
    });
  });

  it('should return 400 for invalid request body', async () => {
    const event = createAPIGatewayEvent({ invalid: 'data' });

    const response = await handler(event);

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Invalid request body'
    });
  });

  it('should return 500 for DynamoDB error', async () => {
    const testClient = createTestClient();
    const event = createAPIGatewayEvent(testClient);

    // Mock DynamoDB error
    const mockDynamoDB = new DynamoDB.DocumentClient();
    (mockDynamoDB.put as jest.Mock).mockReturnValue({
      promise: jest.fn().mockRejectedValue(new Error('DynamoDB error'))
    });

    const response = await handler(event);

    expect(response.statusCode).toBe(500);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Internal server error'
    });
  });

  it('should return 500 for Step Functions error', async () => {
    const testClient = createTestClient();
    const event = createAPIGatewayEvent(testClient);

    // Mock Step Functions error
    const mockStepFunctions = new StepFunctions();
    (mockStepFunctions.startExecution as jest.Mock).mockReturnValue({
      promise: jest.fn().mockRejectedValue(new Error('Step Functions error'))
    });

    const response = await handler(event);

    expect(response.statusCode).toBe(500);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Internal server error'
    });
  });
}); 