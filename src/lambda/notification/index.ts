import { DynamoDB } from 'aws-sdk';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SES } from 'aws-sdk';
import { SNS } from 'aws-sdk';

const dynamoDB = new DynamoDB.DocumentClient();
const ses = new SES();
const sns = new SNS();

interface NotificationData {
  clientId: string;
  type: 'EMAIL' | 'SMS';
  template: string;
  recipient: string;
  subject?: string;
  data: Record<string, string>;
}

interface EmailTemplate {
  subject: string;
  body: string;
}

const emailTemplates: Record<string, EmailTemplate> = {
  WELCOME: {
    subject: 'Welcome to Our Banking Services',
    body: `Dear {{name}},

Welcome to our banking services! We're excited to have you on board.

Your account has been successfully created with ID: {{clientId}}

If you have any questions, please don't hesitate to contact our support team.

Best regards,
The Banking Team`
  },
  ONBOARDING_COMPLETE: {
    subject: 'Your Account Setup is Complete',
    body: `Dear {{name}},

Great news! Your account setup has been completed successfully.

Your account details:
- Account ID: {{clientId}}
- Account Type: {{accountType}}

You can now access all our banking services through our online portal or mobile app.

Best regards,
The Banking Team`
  },
  MANUAL_REVIEW: {
    subject: 'Additional Information Required',
    body: `Dear {{name}},

We need some additional information to complete your account setup.

Please log in to your account and provide the following:
{{additionalInfo}}

If you have any questions, please contact our support team.

Best regards,
The Banking Team`
  }
};

const smsTemplates: Record<string, string> = {
  WELCOME: 'Welcome to our banking services! Your account has been created successfully. Account ID: {{clientId}}',
  ONBOARDING_COMPLETE: 'Your account setup is complete! You can now access all our banking services.',
  MANUAL_REVIEW: 'Additional information required for your account setup. Please check your email for details.'
};

export const sendEmail = async (data: NotificationData): Promise<void> => {
  const template = emailTemplates[data.template];
  if (!template) {
    throw new Error(`Email template '${data.template}' not found`);
  }

  let body = template.body;
  let subject = template.subject;

  // Replace placeholders with actual data
  Object.entries(data.data).forEach(([key, value]) => {
    const regex = new RegExp(`{{${key}}}`, 'g');
    body = body.replace(regex, value);
    subject = subject.replace(regex, value);
  });

  const params = {
    Source: process.env.EMAIL_FROM!,
    Destination: {
      ToAddresses: [data.recipient]
    },
    Message: {
      Subject: {
        Data: subject
      },
      Body: {
        Text: {
          Data: body
        }
      }
    }
  };

  await ses.sendEmail(params).promise();
};

export const sendSMS = async (data: NotificationData): Promise<void> => {
  const template = smsTemplates[data.template];
  if (!template) {
    throw new Error(`SMS template '${data.template}' not found`);
  }

  let message = template;

  // Replace placeholders with actual data
  Object.entries(data.data).forEach(([key, value]) => {
    const regex = new RegExp(`{{${key}}}`, 'g');
    message = message.replace(regex, value);
  });

  const params = {
    Message: message,
    PhoneNumber: data.recipient,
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
  };

  await sns.publish(params).promise();
};

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'Request body is required' })
      };
    }

    const notificationData: NotificationData = JSON.parse(event.body);

    // Validate required fields
    if (!notificationData.clientId || !notificationData.type || !notificationData.template || !notificationData.recipient) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: 'Missing required fields',
          required: ['clientId', 'type', 'template', 'recipient']
        })
      };
    }

    // Send notification based on type
    if (notificationData.type === 'EMAIL') {
      await sendEmail(notificationData);
    } else if (notificationData.type === 'SMS') {
      await sendSMS(notificationData);
    } else {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: 'Invalid notification type',
          validTypes: ['EMAIL', 'SMS']
        })
      };
    }

    // Update client record with notification status
    await dynamoDB.update({
      TableName: process.env.CLIENTS_TABLE!,
      Key: { clientId: notificationData.clientId },
      UpdateExpression: 'SET lastNotification = :notification, updatedAt = :timestamp',
      ExpressionAttributeValues: {
        ':notification': {
          type: notificationData.type,
          template: notificationData.template,
          sentAt: new Date().toISOString()
        },
        ':timestamp': new Date().toISOString()
      }
    }).promise();

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: `${notificationData.type} notification sent successfully`
      })
    };
  } catch (error) {
    console.error('Error sending notification:', error);

    // Update client record with error
    if (event.body) {
      const notificationData: NotificationData = JSON.parse(event.body);
      await dynamoDB.update({
        TableName: process.env.CLIENTS_TABLE!,
        Key: { clientId: notificationData.clientId },
        UpdateExpression: 'SET notificationError = :error, updatedAt = :timestamp',
        ExpressionAttributeValues: {
          ':error': error instanceof Error ? error.message : 'Unknown error',
          ':timestamp': new Date().toISOString()
        }
      }).promise();
    }

    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Error sending notification',
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
}; 