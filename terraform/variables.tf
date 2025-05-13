variable "aws_region" {
  description = "AWS region to deploy resources"
  type        = string
}

variable "environment" {
  description = "Environment name (e.g., dev, test, qa, prod)"
  type        = string
}

variable "project_name" {
  description = "Project name used for resource naming"
  type        = string
}

variable "lambda_timeout" {
  description = "Timeout for Lambda functions in seconds"
  type        = number
}

variable "lambda_memory_size" {
  description = "Memory size for Lambda functions in MB"
  type        = number
}

variable "stepfunctions_timeout" {
  description = "Timeout for Step Functions state machine in minutes"
  type        = number
}

variable "dynamodb_billing_mode" {
  description = "DynamoDB billing mode (PAY_PER_REQUEST or PROVISIONED)"
  type        = string
}

variable "sqs_visibility_timeout" {
  description = "SQS queue visibility timeout in seconds"
  type        = number
}

variable "sqs_message_retention" {
  description = "SQS queue message retention period in seconds"
  type        = number
}

variable "s3_versioning" {
  description = "Enable versioning for S3 buckets"
  type        = bool
}

variable "s3_encryption" {
  description = "S3 bucket encryption algorithm (AES256 or aws:kms)"
  type        = string
}

variable "tags" {
  description = "Tags to apply to all resources"
  type        = map(string)
} 