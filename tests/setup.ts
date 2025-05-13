import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { SFNClient } from '@aws-sdk/client-sfn';
import { SQSClient } from '@aws-sdk/client-sqs';
import { SNSClient } from '@aws-sdk/client-sns';
import { SESClient } from '@aws-sdk/client-ses';

// Mock AWS SDK clients
export const dynamoDBMock = mockClient(DynamoDBClient);
export const sfnMock = mockClient(SFNClient);
export const sqsMock = mockClient(SQSClient);
export const snsMock = mockClient(SNSClient);
export const sesMock = mockClient(SESClient);

// Required environment variables
const requiredEnvVars = [
  'STATE_MACHINE_ARN',
  'MANUAL_REVIEW_TABLE',
  'WEBHOOK_SECRET'
];

// Validate environment variables
requiredEnvVars.forEach(envVar => {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
});

// Reset all mocks before each test
beforeEach(() => {
  dynamoDBMock.reset();
  sfnMock.reset();
  sqsMock.reset();
  snsMock.reset();
  sesMock.reset();
});

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks();
});

// Mock environment variables
process.env.STATE_MACHINE_ARN = 'arn:aws:states:us-east-1:123456789012:stateMachine:test-workflow';
process.env.MANUAL_REVIEW_TABLE = 'test-manual-review-table';
process.env.WEBHOOK_SECRET = 'test-webhook-secret';

// Mock console methods to keep test output clean
global.console = {
  ...console,
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
}; 