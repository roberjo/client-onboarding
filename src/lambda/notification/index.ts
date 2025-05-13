import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SNS } from 'aws-sdk';

const sns = new SNS();

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const input = JSON.parse(event.body || '{}');
    
    // Prepare notification message
    const notificationMessage = {
      customerId: input.customerId,
      status: input.status,
      timestamp: new Date().toISOString(),
      message: `Customer onboarding ${input.status.toLowerCase()}: ${input.customerId}`,
      details: input.details || {}
    };

    // Send notification
    await sns.publish({
      TopicArn: process.env.NOTIFICATION_TOPIC_ARN || '',
      Message: JSON.stringify(notificationMessage),
      MessageAttributes: {
        'NotificationType': {
          DataType: 'String',
          StringValue: 'OnboardingStatus'
        }
      }
    }).promise();

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Notification sent successfully',
        data: notificationMessage
      })
    };
  } catch (error) {
    console.error('Error sending notification:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Error sending notification',
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
}; 