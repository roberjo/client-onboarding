# Cloud-Native Customer Onboarding System

A serverless, cloud-native system for automating customer onboarding processes using AWS Step Functions.

## Project Structure

```
.
├── src/                    # Source code
│   ├── lambda/            # Lambda functions
│   └── api/               # API Gateway endpoints
├── terraform/             # Infrastructure as Code (Terraform)
│   ├── environments/      # Environment-specific configurations
│   │   ├── dev.tfvars    # Development environment
│   │   ├── test.tfvars   # Test environment
│   │   ├── qa.tfvars     # QA environment
│   │   └── prod.tfvars   # Production environment
│   ├── main.tf           # Main Terraform configuration
│   ├── variables.tf      # Variable definitions
│   ├── outputs.tf        # Output values
│   ├── s3.tf            # S3 bucket configuration
│   ├── dynamodb.tf      # DynamoDB tables configuration
│   ├── sqs.tf           # SQS queue configuration
│   ├── sns.tf           # SNS topic configuration
│   ├── lambda.tf        # Lambda functions configuration
│   ├── stepfunctions.tf # Step Functions configuration
│   └── switch-env.ps1   # Environment switching script
├── tests/                 # Test files
└── projectDocs/           # Project documentation
```

## Prerequisites

- Node.js 16.x or later
- AWS CLI configured with appropriate credentials
- Terraform CLI installed
- Terraform Cloud account

## Setup

1. Install dependencies:
   ```powershell
   npm install
   ```

2. Build the project:
   ```powershell
   npm run build
   ```

3. Run tests:
   ```powershell
   npm test
   ```

4. Deploy to AWS using Terraform:

   a. Navigate to the terraform directory:
   ```powershell
   cd terraform
   ```

   b. Initialize Terraform:
   ```powershell
   terraform init
   ```

   c. Switch to the desired environment:
   ```powershell
   .\switch-env.ps1 -Environment dev    # For development
   .\switch-env.ps1 -Environment test   # For testing
   .\switch-env.ps1 -Environment qa     # For QA
   .\switch-env.ps1 -Environment prod   # For production
   ```

   d. Apply the changes:
   ```powershell
   terraform apply -var-file="environments/<environment>.tfvars"
   ```

## Environment Configurations

The project supports multiple environments with different configurations:

- **Development (dev)**
  - Minimal resource allocation
  - Shorter timeouts
  - Development-specific settings

- **Test**
  - Medium resource allocation
  - Moderate timeouts
  - Testing-specific settings

- **QA**
  - Higher resource allocation
  - Extended timeouts
  - QA-specific settings

- **Production (prod)**
  - Maximum resource allocation
  - Production-grade timeouts
  - Production-specific settings

Each environment has its own configuration file in the `terraform/environments` directory.

## Architecture

The system uses AWS Step Functions to orchestrate the customer onboarding workflow, including:

- File validation and processing
- Data transformation
- Temenos integration
- BankPRO customer management
- Manual review process
- Notification system

For detailed architecture documentation, see the files in the `projectDocs` directory.

## Development

- Use TypeScript for all new code
- Follow the established project structure
- Write tests for new features
- Update documentation as needed
- Use Terraform for all infrastructure changes
- Test changes in development environment before promoting to production

## License

See the [LICENSE](LICENSE) file for details. 