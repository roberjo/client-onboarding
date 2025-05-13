import { handler } from '../../../src/lambda/api/manual-review';
import { createAPIGatewayEvent, createTestReview } from '../../utils/test-utils';
import { DynamoDB, StepFunctions } from 'aws-sdk';

// Mock AWS SDK
jest.mock('aws-sdk', () => ({
  DynamoDB: {
    DocumentClient: jest.fn(() => ({
      get: jest.fn().mockReturnValue({
        promise: jest.fn().mockResolvedValue({
          Item: {
            clientId: 'test-client-id',
            status: 'PENDING_REVIEW',
            currentStep: 'MANUAL_REVIEW',
            taskToken: 'test-task-token',
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z'
          }
        })
      }),
      update: jest.fn().mockReturnValue({
        promise: jest.fn().mockResolvedValue({})
      })
    }))
  },
  StepFunctions: jest.fn(() => ({
    sendTaskSuccess: jest.fn().mockReturnValue({
      promise: jest.fn().mockResolvedValue({})
    })
  }))
}));

describe('Manual Review Lambda', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should successfully process manual review', async () => {
    const testReview = createTestReview();
    const event = createAPIGatewayEvent(testReview, { clientId: 'test-client-id' });

    const response = await handler(event);

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Review processed successfully',
      status: 'APPROVED'
    });
  });

  it('should return 400 for missing clientId', async () => {
    const testReview = createTestReview();
    const event = createAPIGatewayEvent(testReview);

    const response = await handler(event);

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Client ID is required'
    });
  });

  it('should return 400 for invalid review decision', async () => {
    const event = createAPIGatewayEvent({
      decision: 'INVALID_DECISION',
      reviewer: 'reviewer@example.com',
      comments: 'Test comments'
    }, { clientId: 'test-client-id' });

    const response = await handler(event);

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Invalid review decision'
    });
  });

  it('should return 404 for non-existent client', async () => {
    const testReview = createTestReview();
    const event = createAPIGatewayEvent(testReview, { clientId: 'non-existent-id' });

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

  it('should return 400 for client not in review state', async () => {
    const testReview = createTestReview();
    const event = createAPIGatewayEvent(testReview, { clientId: 'test-client-id' });

    // Mock DynamoDB to return client in wrong state
    const mockDynamoDB = new DynamoDB.DocumentClient();
    (mockDynamoDB.get as jest.Mock).mockReturnValue({
      promise: jest.fn().mockResolvedValue({
        Item: {
          clientId: 'test-client-id',
          status: 'IN_PROGRESS',
          currentStep: 'VALIDATION',
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z'
        }
      })
    });

    const response = await handler(event);

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Client is not in review state'
    });
  });

  it('should return 500 for DynamoDB error', async () => {
    const testReview = createTestReview();
    const event = createAPIGatewayEvent(testReview, { clientId: 'test-client-id' });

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
    const testReview = createTestReview();
    const event = createAPIGatewayEvent(testReview, { clientId: 'test-client-id' });

    // Mock Step Functions error
    const mockStepFunctions = new StepFunctions();
    (mockStepFunctions.sendTaskSuccess as jest.Mock).mockReturnValue({
      promise: jest.fn().mockRejectedValue(new Error('Step Functions error'))
    });

    const response = await handler(event);

    expect(response.statusCode).toBe(500);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Internal server error'
    });
  });
}); 