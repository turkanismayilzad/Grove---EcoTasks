terraform {
  required_version = ">= 1.6.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.110"
    }
  }

  # Same state storage account as terraform/, different blob key —
  # keeps AKS state fully isolated from the VM's state.
  backend "azurerm" {}
}

provider "azurerm" {
  features {}
}
