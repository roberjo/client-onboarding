import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { SFNClient, DescribeExecutionCommand } from '@aws-sdk/client-sfn';

const sfnClient = new SFNClient({});

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const executionId = event.pathParameters?.id;

    if (!executionId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'Execution ID is required' })
      };
    }

    const stateMachineArn = process.env.STATE_MACHINE_ARN;

    if (!stateMachineArn) {
      throw new Error('STATE_MACHINE_ARN environment variable is not set');
    }

    const describeExecutionCommand = new DescribeExecutionCommand({
      executionArn: `${stateMachineArn}:${executionId}`
    });

    const execution = await sfnClient.send(describeExecutionCommand);

    // Parse the execution output to get the current state and progress
    const executionOutput = execution.output ? JSON.parse(execution.output) : {};
    const executionInput = execution.input ? JSON.parse(execution.input) : {};

    return {
      statusCode: 200,
      body: JSON.stringify({
        executionId,
        status: execution.status,
        startDate: execution.startDate,
        stopDate: execution.stopDate,
        currentState: executionOutput.currentState,
        progress: executionOutput.progress,
        clientName: executionInput.clientName,
        clientType: executionInput.clientType,
        contactEmail: executionInput.contactEmail
      })
    };
  } catch (error) {
    console.error('Error checking onboarding status:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
}; 