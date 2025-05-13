import { handler, sendEmail, sendSMS } from '../../../src/lambda/notification';
import { DynamoDB, SES, SNS } from 'aws-sdk';
import { createAPIGatewayEvent } from '../../utils/test-utils';

// Mock AWS SDK
jest.mock('aws-sdk', () => ({
  DynamoDB: {
    DocumentClient: jest.fn(() => ({
      update: jest.fn().mockReturnThis(),
      promise: jest.fn()
    }))
  },
  SES: jest.fn(() => ({
    sendEmail: jest.fn().mockReturnThis(),
    promise: jest.fn()
  })),
  SNS: jest.fn(() => ({
    publish: jest.fn().mockReturnThis(),
    promise: jest.fn()
  }))
}));

describe('Notification Lambda', () => {
  const mockDynamoDB = new DynamoDB.DocumentClient();
  const mockSES = new SES();
  const mockSNS = new SNS();
  const mockUpdate = mockDynamoDB.update as jest.Mock;
  const mockSendEmail = mockSES.sendEmail as jest.Mock;
  const mockPublish = mockSNS.publish as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.EMAIL_FROM = 'noreply@banking.com';
    process.env.CLIENTS_TABLE = 'clients-table';
  });

  describe('sendEmail', () => {
    const mockEmailData = {
      clientId: 'test-client-id',
      type: 'EMAIL' as const,
      template: 'WELCOME',
      recipient: 'test@example.com',
      data: {
        name: 'John Doe',
        clientId: 'test-client-id'
      }
    };

    it('should successfully send email', async () => {
      mockSendEmail.promise.mockResolvedValueOnce({});

      await sendEmail(mockEmailData);

      expect(mockSendEmail).toHaveBeenCalledWith({
        Source: 'noreply@banking.com',
        Destination: {
          ToAddresses: ['test@example.com']
        },
        Message: {
          Subject: {
            Data: expect.stringContaining('Welcome to Our Banking Services')
          },
          Body: {
            Text: {
              Data: expect.stringContaining('Dear John Doe')
            }
          }
        }
      });
    });

    it('should throw error for invalid template', async () => {
      const invalidData = {
        ...mockEmailData,
        template: 'INVALID_TEMPLATE'
      };

      await expect(sendEmail(invalidData)).rejects.toThrow('Email template \'INVALID_TEMPLATE\' not found');
    });
  });

  describe('sendSMS', () => {
    const mockSMSData = {
      clientId: 'test-client-id',
      type: 'SMS' as const,
      template: 'WELCOME',
      recipient: '+1234567890',
      data: {
        clientId: 'test-client-id'
      }
    };

    it('should successfully send SMS', async () => {
      mockPublish.promise.mockResolvedValueOnce({});

      await sendSMS(mockSMSData);

      expect(mockPublish).toHaveBeenCalledWith({
        Message: expect.stringContaining('Welcome to our banking services'),
        PhoneNumber: '+1234567890',
        MessageAttributes: {
          'AWS.SNS.SMS.SenderID': {
            DataType: 'String',
            StringValue: 'BANKING'
          },
          'AWS.SNS.SMS.SMSType': {
            DataType: 'String',
            StringValue: 'Transactional'
          }
        }
      });
    });

    it('should throw error for invalid template', async () => {
      const invalidData = {
        ...mockSMSData,
        template: 'INVALID_TEMPLATE'
      };

      await expect(sendSMS(invalidData)).rejects.toThrow('SMS template \'INVALID_TEMPLATE\' not found');
    });
  });

  describe('handler', () => {
    const mockNotificationData = {
      clientId: 'test-client-id',
      type: 'EMAIL' as const,
      template: 'WELCOME',
      recipient: 'test@example.com',
      data: {
        name: 'John Doe',
        clientId: 'test-client-id'
      }
    };

    it('should successfully process email notification', async () => {
      mockSendEmail.promise.mockResolvedValueOnce({});
      mockUpdate.promise.mockResolvedValueOnce({});

      const event = createAPIGatewayEvent({
        body: JSON.stringify(mockNotificationData)
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      expect(JSON.parse(response.body)).toEqual({
        message: 'EMAIL notification sent successfully'
      });
      expect(mockUpdate).toHaveBeenCalledWith({
        TableName: 'clients-table',
        Key: { clientId: 'test-client-id' },
        UpdateExpression: 'SET lastNotification = :notification, updatedAt = :timestamp',
        ExpressionAttributeValues: expect.any(Object)
      });
    });

    it('should successfully process SMS notification', async () => {
      const smsData = {
        ...mockNotificationData,
        type: 'SMS' as const,
        recipient: '+1234567890'
      };
      mockPublish.promise.mockResolvedValueOnce({});
      mockUpdate.promise.mockResolvedValueOnce({});

      const event = createAPIGatewayEvent({
        body: JSON.stringify(smsData)
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(200);
      expect(JSON.parse(response.body)).toEqual({
        message: 'SMS notification sent successfully'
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

    it('should handle missing required fields', async () => {
      const invalidData = {
        clientId: 'test-client-id'
      };

      const event = createAPIGatewayEvent({
        body: JSON.stringify(invalidData)
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body)).toEqual({
        message: 'Missing required fields',
        required: ['clientId', 'type', 'template', 'recipient']
      });
    });

    it('should handle invalid notification type', async () => {
      const invalidData = {
        ...mockNotificationData,
        type: 'INVALID' as any
      };

      const event = createAPIGatewayEvent({
        body: JSON.stringify(invalidData)
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(400);
      expect(JSON.parse(response.body)).toEqual({
        message: 'Invalid notification type',
        validTypes: ['EMAIL', 'SMS']
      });
    });

    it('should handle email sending error', async () => {
      const error = new Error('SES error');
      mockSendEmail.promise.mockRejectedValueOnce(error);
      mockUpdate.promise.mockResolvedValueOnce({});

      const event = createAPIGatewayEvent({
        body: JSON.stringify(mockNotificationData)
      });

      const response = await handler(event);

      expect(response.statusCode).toBe(500);
      expect(JSON.parse(response.body)).toEqual({
        message: 'Error sending notification',
        error: 'SES error'
      });
      expect(mockUpdate).toHaveBeenCalledWith({
        TableName: 'clients-table',
        Key: { clientId: 'test-client-id' },
        UpdateExpression: 'SET notificationError = :error, updatedAt = :timestamp',
        ExpressionAttributeValues: expect.any(Object)
      });
    });
  });
}); 