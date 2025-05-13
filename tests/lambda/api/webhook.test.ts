import { handler } from '../../../src/lambda/api/webhook';
import { createAPIGatewayEvent, createTestWebhook, generateWebhookSignature } from '../../utils/test-utils';
import { StepFunctions } from 'aws-sdk';

// Mock AWS SDK
jest.mock('aws-sdk', () => ({
  StepFunctions: jest.fn(() => ({
    sendTaskSuccess: jest.fn().mockReturnValue({
      promise: jest.fn().mockResolvedValue({})
    })
  }))
}));

describe('Webhook Lambda', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.WEBHOOK_SECRET = 'test-secret';
  });

  afterEach(() => {
    delete process.env.WEBHOOK_SECRET;
  });

  it('should successfully process webhook', async () => {
    const testWebhook = createTestWebhook();
    const payload = JSON.stringify(testWebhook);
    const signature = generateWebhookSignature(payload, process.env.WEBHOOK_SECRET!);
    const event = createAPIGatewayEvent(testWebhook, {}, {
      'x-webhook-signature': signature
    });

    const response = await handler(event);

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Webhook processed successfully'
    });
  });

  it('should return 400 for missing signature', async () => {
    const testWebhook = createTestWebhook();
    const event = createAPIGatewayEvent(testWebhook);

    const response = await handler(event);

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Missing webhook signature'
    });
  });

  it('should return 401 for invalid signature', async () => {
    const testWebhook = createTestWebhook();
    const event = createAPIGatewayEvent(testWebhook, {}, {
      'x-webhook-signature': 'invalid-signature'
    });

    const response = await handler(event);

    expect(response.statusCode).toBe(401);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Invalid webhook signature'
    });
  });

  it('should return 400 for missing executionId', async () => {
    const testWebhook = { ...createTestWebhook(), executionId: undefined };
    const payload = JSON.stringify(testWebhook);
    const signature = generateWebhookSignature(payload, process.env.WEBHOOK_SECRET!);
    const event = createAPIGatewayEvent(testWebhook, {}, {
      'x-webhook-signature': signature
    });

    const response = await handler(event);

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Missing required fields'
    });
  });

  it('should return 400 for missing taskToken', async () => {
    const testWebhook = { ...createTestWebhook(), taskToken: undefined };
    const payload = JSON.stringify(testWebhook);
    const signature = generateWebhookSignature(payload, process.env.WEBHOOK_SECRET!);
    const event = createAPIGatewayEvent(testWebhook, {}, {
      'x-webhook-signature': signature
    });

    const response = await handler(event);

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body)).toEqual({
      message: 'Missing required fields'
    });
  });

  it('should return 500 for Step Functions error', async () => {
    const testWebhook = createTestWebhook();
    const payload = JSON.stringify(testWebhook);
    const signature = generateWebhookSignature(payload, process.env.WEBHOOK_SECRET!);
    const event = createAPIGatewayEvent(testWebhook, {}, {
      'x-webhook-signature': signature
    });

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