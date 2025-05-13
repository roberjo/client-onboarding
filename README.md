# Cloud-Native Customer Onboarding System

A serverless, cloud-native system for automating customer onboarding processes using AWS Step Functions.

## Project Structure

```
.
├── src/                    # Source code
│   ├── lambda/            # Lambda functions
│   └── api/               # API Gateway endpoints
├── infra/                 # Infrastructure as Code (AWS CDK)
├── tests/                 # Test files
└── projectDocs/           # Project documentation
```

## Prerequisites

- Node.js 16.x or later
- AWS CLI configured with appropriate credentials
- AWS CDK installed globally (`npm install -g aws-cdk`)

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

4. Deploy to AWS:
   ```powershell
   npm run deploy
   ```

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

## License

See the [LICENSE](LICENSE) file for details. 