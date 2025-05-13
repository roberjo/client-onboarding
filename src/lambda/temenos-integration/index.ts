import { DynamoDB } from 'aws-sdk';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import axios from 'axios';

const dynamoDB = new DynamoDB.DocumentClient();

interface TemenosCustomerData {
  customerId: string;
  customerType: 'INDIVIDUAL' | 'CORPORATE';
  name: string;
  email: string;
  taxIdentificationNumber?: string;
  registrationNumber?: string;
  dateOfBirth?: string;
  address?: {
    line1: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  metadata: {
    source: string;
    originalId: string;
    createdAt: string;
  };
}

interface TemenosResponse {
  success: boolean;
  customerId: string;
  message: string;
  timestamp: string;
}

export const sendToTemenos = async (data: TemenosCustomerData): Promise<TemenosResponse> => {
  const temenosApiUrl = process.env.TEMENOS_API_URL!;
  const temenosApiKey = process.env.TEMENOS_API_KEY!;

  try {
    const response = await axios.post(
      `${temenosApiUrl}/customers`,
      data,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': temenosApiKey
        }
      }
    );

    return {
      success: true,
      customerId: response.data.customerId,
      message: 'Customer created successfully in Temenos',
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(`Temenos API error: ${error.response?.data?.message || error.message}`);
    }
    throw error;
  }
};

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'Request body is required' })
      };
    }

    const clientData = JSON.parse(event.body);
    const temenosData: TemenosCustomerData = clientData.transformedData;

    if (!temenosData) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'Transformed data is required' })
      };
    }

    // Send data to Temenos
    const temenosResponse = await sendToTemenos(temenosData);

    // Update client record with Temenos response
    await dynamoDB.update({
      TableName: process.env.CLIENTS_TABLE!,
      Key: { clientId: temenosData.metadata.originalId },
      UpdateExpression: 'SET temenosResponse = :response, updatedAt = :timestamp',
      ExpressionAttributeValues: {
        ':response': temenosResponse,
        ':timestamp': new Date().toISOString()
      }
    }).promise();

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Data sent to Temenos successfully',
        response: temenosResponse
      })
    };
  } catch (error) {
    console.error('Error in Temenos integration:', error);

    // Update client record with error
    if (event.body) {
      const clientData = JSON.parse(event.body);
      const temenosData: TemenosCustomerData = clientData.transformedData;

      if (temenosData) {
        await dynamoDB.update({
          TableName: process.env.CLIENTS_TABLE!,
          Key: { clientId: temenosData.metadata.originalId },
          UpdateExpression: 'SET temenosError = :error, updatedAt = :timestamp',
          ExpressionAttributeValues: {
            ':error': error instanceof Error ? error.message : 'Unknown error',
            ':timestamp': new Date().toISOString()
          }
        }).promise();
      }
    }

    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Error sending data to Temenos',
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    };
  }
}; 