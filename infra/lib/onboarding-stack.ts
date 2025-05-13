import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as stepfunctions from 'aws-cdk-lib/aws-stepfunctions';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export class OnboardingStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // S3 bucket for incoming files
    const inputBucket = new s3.Bucket(this, 'InputBucket', {
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
    });

    // SQS queue for Temenos integration
    const temenosQueue = new sqs.Queue(this, 'TemenosQueue', {
      visibilityTimeout: cdk.Duration.seconds(300),
      retentionPeriod: cdk.Duration.days(14),
    });

    // DynamoDB table for manual review queue
    const manualReviewTable = new dynamodb.Table(this, 'ManualReviewTable', {
      partitionKey: { name: 'RecordId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'CreatedAt', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // Lambda function for initial validation
    const initialValidationFunction = new lambda.Function(this, 'InitialValidationFunction', {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('src/lambda/initial-validation'),
      timeout: cdk.Duration.seconds(30),
      environment: {
        BUCKET_NAME: inputBucket.bucketName,
      },
    });

    // Grant permissions
    inputBucket.grantRead(initialValidationFunction);
    temenosQueue.grantSendMessages(initialValidationFunction);
    manualReviewTable.grantWriteData(initialValidationFunction);

    // Step Functions state machine definition will go here
    // This is a placeholder for the actual state machine definition
    const stateMachine = new stepfunctions.StateMachine(this, 'OnboardingStateMachine', {
      definition: new stepfunctions.Pass(this, 'StartState'),
      timeout: cdk.Duration.minutes(5),
    });

    // Outputs
    new cdk.CfnOutput(this, 'InputBucketName', {
      value: inputBucket.bucketName,
      description: 'Name of the S3 bucket for incoming files',
    });

    new cdk.CfnOutput(this, 'TemenosQueueUrl', {
      value: temenosQueue.queueUrl,
      description: 'URL of the SQS queue for Temenos integration',
    });
  }
} 