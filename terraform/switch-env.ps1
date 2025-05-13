param(
    [Parameter(Mandatory=$true)]
    [ValidateSet('dev', 'test', 'qa', 'prod')]
    [string]$Environment
)

# Set the workspace name based on environment
$workspace = "client-onboarding-$Environment"

# Initialize Terraform if not already initialized
if (-not (Test-Path ".terraform")) {
    Write-Host "Initializing Terraform..."
    terraform init
}

# Select the workspace
Write-Host "Selecting workspace: $workspace"
terraform workspace select $workspace

# Plan the changes
Write-Host "Planning changes for $Environment environment..."
terraform plan -var-file="environments/$Environment.tfvars"

Write-Host "To apply the changes, run: terraform apply -var-file='environments/$Environment.tfvars'" 