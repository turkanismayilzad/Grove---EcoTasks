output "resource_group_name" {
  value = azurerm_resource_group.aks.name
}

output "acr_login_server" {
  description = "Registry hostname, e.g. growacr1234.azurecr.io — used as the image prefix in CI and k8s manifests."
  value       = azurerm_container_registry.this.login_server
}

output "acr_name" {
  value = azurerm_container_registry.this.name
}

output "cluster_name" {
  value = azurerm_kubernetes_cluster.this.name
}

output "kube_config_host" {
  description = "AKS API server URL."
  value       = azurerm_kubernetes_cluster.this.kube_config[0].host
  sensitive   = true
}

output "oidc_issuer_url" {
  value = azurerm_kubernetes_cluster.this.oidc_issuer_url
}

output "acr_admin_username" {
  description = "ACR admin username. Feed into GitHub secrets / the k8s imagePullSecret."
  value       = azurerm_container_registry.this.admin_username
  sensitive   = true
}

output "acr_admin_password" {
  description = "ACR admin password. Feed into GitHub secrets / the k8s imagePullSecret. Rotate via `az acr credential renew` if ever exposed."
  value       = azurerm_container_registry.this.admin_password
  sensitive   = true
}
