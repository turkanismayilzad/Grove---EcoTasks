terraform {
  required_version = ">= 1.6.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.110"
    }
    tls = {
      source  = "hashicorp/tls"
      version = "~> 4.0"
    }
  }

  # Values are supplied at `terraform init` time via `-backend-config=...`
  # (see terraform/README.md), not hardcoded here, so the same config works
  # across local runs and CI without editing this file.
  backend "azurerm" {}
}

provider "azurerm" {
  features {}
}
