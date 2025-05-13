import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SFNClient, StartExecutionCommand } from '@aws-sdk/client-sfn';
import { v4 as uuidv4 } from 'uuid';

const sfnClient = new SFNClient({});

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'Request body is required' })
      };
    }

    const requestBody = JSON.parse(event.body);
    const requiredFields = ['clientName', 'clientType', 'contactEmail'];
    const missingFields = requiredFields.filter(field => !requestBody[field]);

    if (missingFields.length > 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: 'Missing required fields',
          missingFields
        })
      };
    }

    const executionId = uuidv4();
    const stateMachineArn = process.env.STATE_MACHINE_ARN;

    if (!stateMachineArn) {
      throw new Error('STATE_MACHINE_ARN environment variable is not set');
    }

    const startExecutionCommand = new StartExecutionCommand({
      stateMachineArn,
      name: executionId,
      input: JSON.stringify({
        executionId,
        ...requestBody,
        startTime: new Date().toISOString()
      })
    });

    await sfnClient.send(startExecutionCommand);

    return {
      statusCode: 202,
      body: JSON.stringify({
        message: 'Onboarding process started',
        executionId
      })
    };
  } catch (error) {
    console.error('Error starting onboarding process:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
}; 