# API Gateway
resource "aws_apigatewayv2_api" "onboarding_api" {
  name          = "${local.project_name}-api-${local.environment}"
  protocol_type = "HTTP"
  cors_configuration {
    allow_origins = ["*"]
    allow_methods = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    allow_headers = ["Content-Type", "Authorization"]
    max_age      = 300
  }

  tags = local.tags
}

# API Gateway stage
resource "aws_apigatewayv2_stage" "api_stage" {
  api_id = aws_apigatewayv2_api.onboarding_api.id
  name   = local.environment
  auto_deploy = true

  access_log_settings {
    destination_arn = aws_cloudwatch_log_group.api_logs.arn
    format = jsonencode({
      requestId      = "$context.requestId"
      ip            = "$context.identity.sourceIp"
      requestTime   = "$context.requestTime"
      httpMethod    = "$context.httpMethod"
      routeKey      = "$context.routeKey"
      status        = "$context.status"
      protocol      = "$context.protocol"
      responseTime  = "$context.responseLatency"
      integrationError = "$context.integrationErrorMessage"
    })
  }

  tags = local.tags
}

# CloudWatch Log Group for API Gateway
resource "aws_cloudwatch_log_group" "api_logs" {
  name              = "/aws/apigateway/${local.project_name}-${local.environment}"
  retention_in_days = 30

  tags = local.tags
}

# Lambda functions for API endpoints
resource "aws_lambda_function" "start_onboarding" {
  filename         = "src/lambda/api/start-onboarding/index.zip"
  function_name    = "${local.project_name}-start-onboarding-${local.environment}"
  role            = aws_iam_role.lambda_role.arn
  handler         = "index.handler"
  runtime         = "nodejs18.x"
  timeout         = var.lambda_timeout
  memory_size     = var.lambda_memory_size

  environment {
    variables = {
      STATE_MACHINE_ARN = aws_sfn_state_machine.onboarding_workflow.arn
    }
  }

  tags = local.tags
}

resource "aws_lambda_function" "check_status" {
  filename         = "src/lambda/api/check-status/index.zip"
  function_name    = "${local.project_name}-check-status-${local.environment}"
  role            = aws_iam_role.lambda_role.arn
  handler         = "index.handler"
  runtime         = "nodejs18.x"
  timeout         = var.lambda_timeout
  memory_size     = var.lambda_memory_size

  environment {
    variables = {
      STATE_MACHINE_ARN = aws_sfn_state_machine.onboarding_workflow.arn
    }
  }

  tags = local.tags
}

resource "aws_lambda_function" "manual_review" {
  filename         = "src/lambda/api/manual-review/index.zip"
  function_name    = "${local.project_name}-manual-review-${local.environment}"
  role            = aws_iam_role.lambda_role.arn
  handler         = "index.handler"
  runtime         = "nodejs18.x"
  timeout         = var.lambda_timeout
  memory_size     = var.lambda_memory_size

  environment {
    variables = {
      MANUAL_REVIEW_TABLE = aws_dynamodb_table.manual_review_table.name
    }
  }

  tags = local.tags
}

resource "aws_lambda_function" "webhook" {
  filename         = "src/lambda/api/webhook/index.zip"
  function_name    = "${local.project_name}-webhook-${local.environment}"
  role            = aws_iam_role.lambda_role.arn
  handler         = "index.handler"
  runtime         = "nodejs18.x"
  timeout         = var.lambda_timeout
  memory_size     = var.lambda_memory_size

  environment {
    variables = {
      STATE_MACHINE_ARN = aws_sfn_state_machine.onboarding_workflow.arn
    }
  }

  tags = local.tags
}

# API Gateway integrations
resource "aws_apigatewayv2_integration" "start_onboarding" {
  api_id           = aws_apigatewayv2_api.onboarding_api.id
  integration_type = "AWS_PROXY"

  integration_uri    = aws_lambda_function.start_onboarding.invoke_arn
  integration_method = "POST"
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_integration" "check_status" {
  api_id           = aws_apigatewayv2_api.onboarding_api.id
  integration_type = "AWS_PROXY"

  integration_uri    = aws_lambda_function.check_status.invoke_arn
  integration_method = "POST"
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_integration" "manual_review" {
  api_id           = aws_apigatewayv2_api.onboarding_api.id
  integration_type = "AWS_PROXY"

  integration_uri    = aws_lambda_function.manual_review.invoke_arn
  integration_method = "POST"
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_integration" "webhook" {
  api_id           = aws_apigatewayv2_api.onboarding_api.id
  integration_type = "AWS_PROXY"

  integration_uri    = aws_lambda_function.webhook.invoke_arn
  integration_method = "POST"
  payload_format_version = "2.0"
}

# API Gateway routes
resource "aws_apigatewayv2_route" "start_onboarding" {
  api_id    = aws_apigatewayv2_api.onboarding_api.id
  route_key = "POST /onboarding"
  target    = "integrations/${aws_apigatewayv2_integration.start_onboarding.id}"
}

resource "aws_apigatewayv2_route" "check_status" {
  api_id    = aws_apigatewayv2_api.onboarding_api.id
  route_key = "GET /onboarding/{id}"
  target    = "integrations/${aws_apigatewayv2_integration.check_status.id}"
}

resource "aws_apigatewayv2_route" "manual_review" {
  api_id    = aws_apigatewayv2_api.onboarding_api.id
  route_key = "POST /onboarding/{id}/review"
  target    = "integrations/${aws_apigatewayv2_integration.manual_review.id}"
}

resource "aws_apigatewayv2_route" "webhook" {
  api_id    = aws_apigatewayv2_api.onboarding_api.id
  route_key = "POST /webhook"
  target    = "integrations/${aws_apigatewayv2_integration.webhook.id}"
}

# Lambda permissions
resource "aws_lambda_permission" "start_onboarding" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.start_onboarding.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.onboarding_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "check_status" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.check_status.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.onboarding_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "manual_review" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.manual_review.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.onboarding_api.execution_arn}/*/*"
}

resource "aws_lambda_permission" "webhook" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.webhook.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.onboarding_api.execution_arn}/*/*"
} 