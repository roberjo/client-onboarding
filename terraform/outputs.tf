output "input_bucket_name" {
  description = "Name of the S3 bucket for incoming files"
  value       = aws_s3_bucket.input_bucket.id
}

output "temenos_queue_url" {
  description = "URL of the SQS queue for Temenos integration"
  value       = aws_sqs_queue.temenos_queue.url
}

output "state_machine_arn" {
  description = "ARN of the Step Functions state machine"
  value       = aws_sfn_state_machine.onboarding_workflow.arn
}

output "notification_topic_arn" {
  description = "ARN of the SNS topic for notifications"
  value       = aws_sns_topic.notification_topic.arn
}

output "manual_review_table_name" {
  description = "Name of the DynamoDB table for manual review"
  value       = aws_dynamodb_table.manual_review_table.name
}

output "transformed_data_table_name" {
  description = "Name of the DynamoDB table for transformed data"
  value       = aws_dynamodb_table.transformed_data_table.name
} 