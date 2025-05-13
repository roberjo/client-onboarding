import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { DynamoDB } from 'aws-sdk';

const dynamoDB = new DynamoDB.DocumentClient();

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const input = JSON.parse(event.body || '{}');
    
    // Transform the data according to business rules
    const transformedData = {
      customerId: input.customerId,
      transformedAt: new Date().toISOString(),
      status: 'TRANSFORMED',
      data: {
        // Add your transformation logic here
        ...input.data,
        // Example transformations
        fullName: `${input.data.firstName} ${input.data.lastName}`,
        address: {
          formatted: `${input.data.address.street}, ${input.data.address.city}, ${input.data.address.state} ${input.data.address.zip}`
        }
      }
    };

    // Store the transformed data
    await dynamoDB.put({
      TableName: process.env.TRANSFORMED_DATA_TABLE || '',
      Item: transformedData
    }).promise();

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Data transformation successful',
        data: transformedData
      })
    };
  } catch (error) {
    console.error('Error in data transformation:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Error during data transformation',
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
}; 