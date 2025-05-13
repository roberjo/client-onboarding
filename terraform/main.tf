terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  backend "remote" {
    organization = "your-organization-name"

    workspaces {
      name = "client-onboarding"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

# Local variables
locals {
  project_name = var.project_name
  environment  = var.environment
  tags         = var.tags
} 