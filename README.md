# Cloud-Native Customer Onboarding System

A serverless, cloud-native system for managing customer onboarding processes using AWS Step Functions, Lambda, and API Gateway.

## Architecture

The system is built using the following AWS services:
- AWS Step Functions for workflow orchestration
- AWS Lambda for serverless compute
- Amazon API Gateway for RESTful APIs
- Amazon DynamoDB for data storage
- Amazon SQS for message queuing
- Amazon SNS for notifications
- Amazon S3 for document storage
- AWS CloudWatch for monitoring and logging

### High-Level Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Client    │────▶│  API Gateway│────▶│   Lambda    │
└─────────────┘     └─────────────┘     └─────────────┘
                                                    │
                                                    ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  External   │◀───▶│  Step       │◀───▶│  DynamoDB   │
│  Systems    │     │  Functions  │     └─────────────┘
└─────────────┘     └─────────────┘
                          │
                          ▼
                    ┌─────────────┐
                    │  SQS/SNS    │
                    └─────────────┘
```

## Prerequisites

- Node.js 18.x or later
- AWS CLI configured with appropriate credentials
- Terraform 1.0.0 or later
- PowerShell 7.5 or later (for Windows)

## Project Structure

```
.
├── src/
│   ├── lambda/
│   │   ├── api/
│   │   │   ├── start-onboarding/
│   │   │   ├── check-status/
│   │   │   ├── manual-review/
│   │   │   └── webhook/
│   │   ├── notification/
│   │   ├── temenos-integration/
│   │   ├── data-transformation/
│   │   └── initial-validation/
│   └── api/
├── terraform/
│   ├── environments/
│   │   ├── dev.tfvars
│   │   ├── test.tfvars
│   │   ├── qa.tfvars
│   │   └── prod.tfvars
│   ├── api_gateway.tf
│   ├── dynamodb.tf
│   ├── lambda.tf
│   ├── main.tf
│   ├── outputs.tf
│   ├── s3.tf
│   ├── sns.tf
│   ├── sqs.tf
│   ├── stepfunctions.tf
│   └── variables.tf
├── tests/
├── projectDocs/
├── package.json
├── tsconfig.json
└── README.md
```

## Environment Configurations

The system supports multiple environments with different configurations:

### Development
- Lambda timeout: 30 seconds
- Memory: 256MB
- Step Functions timeout: 10 minutes
- DynamoDB: PAY_PER_REQUEST
- SQS retention: 14 days

### Test
- Lambda timeout: 30 seconds
- Memory: 256MB
- Step Functions timeout: 10 minutes
- DynamoDB: PAY_PER_REQUEST
- SQS retention: 14 days

### QA
- Lambda timeout: 60 seconds
- Memory: 512MB
- Step Functions timeout: 15 minutes
- DynamoDB: PAY_PER_REQUEST
- SQS retention: 14 days

### Production
- Lambda timeout: 300 seconds
- Memory: 1024MB
- Step Functions timeout: 30 minutes
- DynamoDB: PAY_PER_REQUEST
- SQS retention: 14 days

## API Endpoints

### 1. Start Onboarding Process
```http
POST /onboarding
Content-Type: application/json

{
  "clientName": "Example Corp",
  "clientType": "CORPORATE",
  "contactEmail": "contact@example.com"
}
```

Response:
```json
{
  "message": "Onboarding process started",
  "executionId": "123e4567-e89b-12d3-a456-426614174000"
}
```

### 2. Check Onboarding Status
```http
GET /onboarding/{executionId}
```

Response:
```json
{
  "executionId": "123e4567-e89b-12d3-a456-426614174000",
  "status": "RUNNING",
  "startDate": "2024-01-01T00:00:00Z",
  "currentState": "VALIDATION",
  "progress": 25,
  "clientName": "Example Corp",
  "clientType": "CORPORATE",
  "contactEmail": "contact@example.com"
}
```

### 3. Manual Review
```http
POST /onboarding/{executionId}/review
Content-Type: application/json

{
  "decision": "APPROVED",
  "reviewer": "john.doe@example.com",
  "comments": "All documents verified"
}
```

Response:
```json
{
  "message": "Review decision recorded",
  "review": {
    "executionId": "123e4567-e89b-12d3-a456-426614174000",
    "decision": "APPROVED",
    "reviewer": "john.doe@example.com",
    "comments": "All documents verified",
    "reviewDate": "2024-01-01T00:00:00Z"
  }
}
```

### 4. Webhook
```http
POST /webhook
Content-Type: application/json
X-Webhook-Signature: <signature>

{
  "executionId": "123e4567-e89b-12d3-a456-426614174000",
  "taskToken": "task-token-from-step-functions",
  "status": "COMPLETED",
  "data": {
    "additionalInfo": "Custom data"
  }
}
```

Response:
```json
{
  "message": "Webhook processed successfully",
  "executionId": "123e4567-e89b-12d3-a456-426614174000"
}
```

## Setup and Deployment

1. Install dependencies:
```powershell
npm install
```

2. Build the Lambda functions:
```powershell
npm run build
```

3. Initialize Terraform:
```powershell
cd terraform
terraform init
```

4. Switch to the desired environment:
```powershell
.\switch-env.ps1 -Environment dev
```

5. Deploy the infrastructure:
```powershell
terraform apply
```

## Development Guidelines

1. **Code Style**
   - Follow TypeScript best practices
   - Use ESLint for code linting
   - Write unit tests for all Lambda functions

2. **Git Workflow**
   - Use feature branches
   - Follow conventional commits
   - Require pull request reviews

3. **Security**
   - Never commit sensitive data
   - Use environment variables for secrets
   - Follow AWS security best practices

4. **Testing**
   - Write unit tests for Lambda functions
   - Test API endpoints using Postman/Insomnia
   - Perform integration testing in test environment

## Monitoring and Logging

- CloudWatch Logs for Lambda functions
- CloudWatch Metrics for API Gateway
- Step Functions execution history
- DynamoDB metrics
- SQS queue metrics

## Error Handling

- Lambda functions include comprehensive error handling
- API Gateway returns appropriate HTTP status codes
- Step Functions include error states and retry logic
- Dead Letter Queues for failed messages

## License

This project is licensed under the MIT License - see the LICENSE file for details.
