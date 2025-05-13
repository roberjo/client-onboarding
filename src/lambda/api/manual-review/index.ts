import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb';

const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const executionId = event.pathParameters?.id;

    if (!executionId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'Execution ID is required' })
      };
    }

    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'Request body is required' })
      };
    }

    const requestBody = JSON.parse(event.body);
    const { decision, reviewer, comments } = requestBody;

    if (!decision || !reviewer) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: 'Missing required fields',
          required: ['decision', 'reviewer']
        })
      };
    }

    if (!['APPROVED', 'REJECTED', 'NEEDS_MORE_INFO'].includes(decision)) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: 'Invalid decision value',
          allowedValues: ['APPROVED', 'REJECTED', 'NEEDS_MORE_INFO']
        })
      };
    }

    const tableName = process.env.MANUAL_REVIEW_TABLE;

    if (!tableName) {
      throw new Error('MANUAL_REVIEW_TABLE environment variable is not set');
    }

    // Store the review decision
    const putCommand = new PutCommand({
      TableName: tableName,
      Item: {
        executionId,
        decision,
        reviewer,
        comments: comments ?? '',
        reviewDate: new Date().toISOString()
      }
    });

    await docClient.send(putCommand);

    // Get the current review status
    const getCommand = new GetCommand({
      TableName: tableName,
      Key: { executionId }
    });

    const review = await docClient.send(getCommand);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Review decision recorded',
        review: review.Item
      })
    };
  } catch (error) {
    console.error('Error processing manual review:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
}; 