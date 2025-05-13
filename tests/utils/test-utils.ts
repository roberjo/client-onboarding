import { APIGatewayProxyEvent } from 'aws-lambda';
import { v4 as uuidv4 } from 'uuid';

export const createAPIGatewayEvent = (
  body: any = null,
  pathParameters: Record<string, string> = {},
  headers: Record<string, string> = {}
): APIGatewayProxyEvent => ({
  body: body ? JSON.stringify(body) : null,
  pathParameters,
  headers: {
    'Content-Type': 'application/json',
    ...headers
  },
  multiValueHeaders: {},
  httpMethod: 'POST',
  isBase64Encoded: false,
  path: '/',
  queryStringParameters: null,
  multiValueQueryStringParameters: null,
  stageVariables: null,
  requestContext: {
    accountId: '123456789012',
    apiId: 'test-api-id',
    authorizer: null,
    protocol: 'HTTP/1.1',
    httpMethod: 'POST',
    identity: {
      accessKey: null,
      accountId: null,
      apiKey: null,
      apiKeyId: null,
      caller: null,
      clientCert: null,
      cognitoAuthenticationProvider: null,
      cognitoAuthenticationType: null,
      cognitoIdentityId: null,
      cognitoIdentityPoolId: null,
      principalOrgId: null,
      sourceIp: '127.0.0.1',
      user: null,
      userAgent: null,
      userArn: null
    },
    path: '/',
    stage: 'test',
    requestId: uuidv4(),
    requestTimeEpoch: Date.now(),
    resourceId: 'test-resource-id',
    resourcePath: '/',
    extendedRequestId: null
  },
  resource: ''
});

export const createTestClient = () => ({
  clientName: 'Test Corp',
  clientType: 'CORPORATE',
  contactEmail: 'test@example.com'
});

export const createTestReview = () => ({
  decision: 'APPROVED',
  reviewer: 'reviewer@example.com',
  comments: 'Test review comments'
});

export const createTestWebhook = () => ({
  executionId: uuidv4(),
  taskToken: 'test-task-token',
  status: 'COMPLETED',
  data: {
    additionalInfo: 'Test data'
  }
});

export const generateWebhookSignature = (payload: string, secret: string): string => {
  const crypto = require('crypto');
  const hmac = crypto.createHmac('sha256', secret);
  return hmac.update(payload).digest('hex');
}; 