import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SQS } from 'aws-sdk';

const sqs = new SQS();

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const input = JSON.parse(event.body || '{}');
    
    // Prepare message for Temenos
    const temenosMessage = {
      customerId: input.customerId,
      timestamp: new Date().toISOString(),
      action: 'CREATE_CUSTOMER',
      data: input.data
    };

    // Send message to Temenos queue
    await sqs.sendMessage({
      QueueUrl: process.env.TEMENOS_QUEUE_URL || '',
      MessageBody: JSON.stringify(temenosMessage),
      MessageAttributes: {
        'MessageType': {
          DataType: 'String',
          StringValue: 'TemenosIntegration'
        }
      }
    }).promise();

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Temenos integration message sent successfully',
        data: temenosMessage
      })
    };
  } catch (error) {
    console.error('Error in Temenos integration:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Error during Temenos integration',
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
}; 