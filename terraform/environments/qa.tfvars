environment = "qa"
aws_region = "us-east-1"

# Resource naming
project_name = "client-onboarding"

# Lambda configurations
lambda_timeout = 60
lambda_memory_size = 512

# Step Functions configurations
stepfunctions_timeout = 15

# DynamoDB configurations
dynamodb_billing_mode = "PAY_PER_REQUEST"

# SQS configurations
sqs_visibility_timeout = 300
sqs_message_retention = 1209600  # 14 days

# S3 configurations
s3_versioning = true
s3_encryption = "AES256"

# Tags
tags = {
  Environment = "qa"
  Project     = "client-onboarding"
  ManagedBy   = "terraform"
} 