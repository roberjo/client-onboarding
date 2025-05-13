import { S3Event } from 'aws-lambda';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
import { DynamoDBClient, PutItemCommand } from '@aws-sdk/client-dynamodb';

const s3Client = new S3Client({});
const sqsClient = new SQSClient({});
const dynamoClient = new DynamoDBClient({});

export const handler = async (event: S3Event): Promise<any> => {
  try {
    const bucket = event.Records[0].s3.bucket.name;
    const key = decodeURIComponent(event.Records[0].s3.object.key.replace(/\+/g, ' '));

    // Get the file from S3
    const getObjectCommand = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    const response = await s3Client.send(getObjectCommand);
    const fileContent = await response.Body?.transformToString();

    if (!fileContent) {
      throw new Error('Empty file content');
    }

    // Parse and validate the content
    const validationResult = await validateContent(fileContent);

    if (!validationResult.isValid) {
      // Store in manual review queue
      await storeInManualReview({
        recordId: key,
        issues: validationResult.issues,
        content: fileContent,
      });
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: 'Validation failed',
          issues: validationResult.issues,
        }),
      };
    }

    // Send to Temenos queue
    await sendToTemenosQueue(validationResult.transformedData);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'File processed successfully',
        data: validationResult.transformedData,
      }),
    };
  } catch (error) {
    console.error('Error processing file:', error);
    throw error;
  }
};

async function validateContent(content: string): Promise<{
  isValid: boolean;
  issues?: string[];
  transformedData?: any;
}> {
  // TODO: Implement actual validation logic
  // This is a placeholder implementation
  try {
    const data = JSON.parse(content);
    
    // Basic validation
    const issues: string[] = [];
    if (!data.customerId) issues.push('Missing customerId');
    if (!data.name) issues.push('Missing name');
    if (!data.email) issues.push('Missing email');

    if (issues.length > 0) {
      return {
        isValid: false,
        issues,
      };
    }

    // Transform data for Temenos
    const transformedData = {
      customerId: data.customerId,
      name: data.name,
      email: data.email,
      // Add more transformations as needed
    };

    return {
      isValid: true,
      transformedData,
    };
  } catch (error) {
    return {
      isValid: false,
      issues: ['Invalid JSON format'],
    };
  }
}

async function storeInManualReview(data: {
  recordId: string;
  issues: string[];
  content: string;
}): Promise<void> {
  const command = new PutItemCommand({
    TableName: process.env.MANUAL_REVIEW_TABLE_NAME,
    Item: {
      RecordId: { S: data.recordId },
      CreatedAt: { S: new Date().toISOString() },
      Status: { S: 'PENDING_REVIEW' },
      Issues: { S: JSON.stringify(data.issues) },
      Content: { S: data.content },
    },
  });

  await dynamoClient.send(command);
}

async function sendToTemenosQueue(data: any): Promise<void> {
  const command = new SendMessageCommand({
    QueueUrl: process.env.TEMENOS_QUEUE_URL,
    MessageBody: JSON.stringify(data),
  });

  await sqsClient.send(command);
} 