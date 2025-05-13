import { DynamoDB } from 'aws-sdk';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { v4 as uuidv4 } from 'uuid';

const dynamoDB = new DynamoDB.DocumentClient();

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

interface ClientData {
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

interface ClientRecord extends ClientData {
  clientId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const validateClientData = (data: ClientData): ValidationResult => {
  const errors: string[] = [];

  // Required fields validation
  if (!data.clientName) errors.push('Client name is required');
  if (!data.clientType) errors.push('Client type is required');
  if (!data.contactEmail) errors.push('Contact email is required');

  // Email format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (data.contactEmail && !emailRegex.test(data.contactEmail)) {
    errors.push('Invalid email format');
  }

  // Client type specific validation
  if (data.clientType === 'CORPORATE') {
    if (!data.registrationNumber) {
      errors.push('Registration number is required for corporate clients');
    }
    if (!data.taxId) {
      errors.push('Tax ID is required for corporate clients');
    }
  } else if (data.clientType === 'INDIVIDUAL') {
    if (!data.dateOfBirth) {
      errors.push('Date of birth is required for individual clients');
    }
    // Validate date format (YYYY-MM-DD)
    if (data.dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(data.dateOfBirth)) {
      errors.push('Invalid date of birth format. Use YYYY-MM-DD');
    }
  }

  // Address validation if provided
  if (data.address) {
    if (!data.address.street) errors.push('Street address is required');
    if (!data.address.city) errors.push('City is required');
    if (!data.address.state) errors.push('State is required');
    if (!data.address.country) errors.push('Country is required');
    if (!data.address.postalCode) errors.push('Postal code is required');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export const checkDuplicateClient = async (data: ClientData): Promise<boolean> => {
  const params = {
    TableName: process.env.CLIENTS_TABLE!,
    IndexName: 'EmailIndex',
    KeyConditionExpression: 'contactEmail = :email',
    ExpressionAttributeValues: {
      ':email': data.contactEmail
    }
  };

  const result = await dynamoDB.query(params).promise();
  return result.Items && result.Items.length > 0;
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

    // Validate client data
    const validationResult = validateClientData(clientData);
    if (!validationResult.isValid) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: 'Validation failed',
          errors: validationResult.errors
        })
      };
    }

    // Check for duplicate client
    const isDuplicate = await checkDuplicateClient(clientData);
    if (isDuplicate) {
      return {
        statusCode: 409,
        body: JSON.stringify({
          message: 'Client with this email already exists'
        })
      };
    }

    // Store validated client data
    const timestamp = new Date().toISOString();
    const clientRecord: ClientRecord = {
      ...clientData,
      clientId: uuidv4(),
      status: 'VALIDATED',
      createdAt: timestamp,
      updatedAt: timestamp
    };

    await dynamoDB.put({
      TableName: process.env.CLIENTS_TABLE!,
      Item: clientRecord
    }).promise();

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Client data validated successfully',
        clientId: clientRecord.clientId
      })
    };
  } catch (error) {
    console.error('Error in initial validation:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Internal server error'
      })
    };
  }
}; 