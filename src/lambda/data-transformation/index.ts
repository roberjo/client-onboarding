import { DynamoDB } from 'aws-sdk';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

const dynamoDB = new DynamoDB.DocumentClient();

interface ClientData {
  clientId: string;
  clientName: string;
  clientType: 'INDIVIDUAL' | 'CORPORATE';
  contactEmail: string;
  taxId?: string;
  registrationNumber?: string;
  dateOfBirth?: string;
  address?: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
}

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

export const transformToTemenosFormat = (clientData: ClientData): TemenosCustomerData => {
  const timestamp = new Date().toISOString();

  const transformedData: TemenosCustomerData = {
    customerId: `CUST-${clientData.clientId}`,
    customerType: clientData.clientType,
    name: clientData.clientName,
    email: clientData.contactEmail,
    metadata: {
      source: 'ONBOARDING_SYSTEM',
      originalId: clientData.clientId,
      createdAt: timestamp
    }
  };

  // Add optional fields if they exist
  if (clientData.taxId) {
    transformedData.taxIdentificationNumber = clientData.taxId;
  }

  if (clientData.registrationNumber) {
    transformedData.registrationNumber = clientData.registrationNumber;
  }

  if (clientData.dateOfBirth) {
    transformedData.dateOfBirth = clientData.dateOfBirth;
  }

  if (clientData.address) {
    transformedData.address = {
      line1: clientData.address.street,
      city: clientData.address.city,
      state: clientData.address.state,
      country: clientData.address.country,
      postalCode: clientData.address.postalCode
    };
  }

  return transformedData;
};

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'Request body is required' })
      };
    }

    const clientData: ClientData = JSON.parse(event.body);

    // Transform data to Temenos format
    const temenosData = transformToTemenosFormat(clientData);

    // Update client record with transformed data
    await dynamoDB.update({
      TableName: process.env.CLIENTS_TABLE!,
      Key: { clientId: clientData.clientId },
      UpdateExpression: 'SET transformedData = :data, updatedAt = :timestamp',
      ExpressionAttributeValues: {
        ':data': temenosData,
        ':timestamp': new Date().toISOString()
      }
    }).promise();

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Data transformed successfully',
        data: temenosData
      })
    };
  } catch (error) {
    console.error('Error in data transformation:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Internal server error'
      })
    };
  }
}; 