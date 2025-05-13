import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SFNClient, SendTaskSuccessCommand } from '@aws-sdk/client-sfn';
import crypto from 'crypto';

const sfnClient = new SFNClient({});

// Verify webhook signature
const verifySignature = (payload: string, signature: string, secret: string): boolean => {
  const hmac = crypto.createHmac('sha256', secret);
  const calculatedSignature = hmac.update(payload).digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(calculatedSignature)
  );
};

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'Request body is required' })
      };
    }

    // Verify webhook signature if provided
    const signature = event.headers['x-webhook-signature'];
    const webhookSecret = process.env.WEBHOOK_SECRET;

    if (webhookSecret && signature) {
      if (!verifySignature(event.body, signature, webhookSecret)) {
        return {
          statusCode: 401,
          body: JSON.stringify({ message: 'Invalid webhook signature' })
        };
      }
    }

    const requestBody = JSON.parse(event.body);
    const { executionId, taskToken, status, data } = requestBody;

    if (!executionId || !taskToken || !status) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: 'Missing required fields',
          required: ['executionId', 'taskToken', 'status']
        })
      };
    }

    const stateMachineArn = process.env.STATE_MACHINE_ARN;

    if (!stateMachineArn) {
      throw new Error('STATE_MACHINE_ARN environment variable is not set');
    }

    // Send task success to Step Functions
    const sendTaskSuccessCommand = new SendTaskSuccessCommand({
      taskToken,
      output: JSON.stringify({
        status,
        data: data ?? {},
        receivedAt: new Date().toISOString()
      })
    });

    await sfnClient.send(sendTaskSuccessCommand);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Webhook processed successfully',
        executionId
      })
    };
  } catch (error) {
    console.error('Error processing webhook:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
}; 