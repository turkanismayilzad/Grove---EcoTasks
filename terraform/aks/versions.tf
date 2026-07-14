terraform {
  required_version = ">= 1.6.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.110"
    }
    azuread = {
      source  = "hashicorp/azuread"
      version = "~> 2.53"
    }
  }

  # Same pattern as terraform/ (monitoring root): backend values are supplied
  # at `terraform init` time via -backend-config=..., not hardcoded, so the
  # same config works locally and in CI. Use a DIFFERENT state key
  # ("grove-aks.tfstate") so this stack's state never collides with the
  # monitoring VM's state ("grove-monitoring.tfstate").
  backend "azurerm" {}
}

provider "azurerm" {
  features {}
}

provider "azuread" {}
