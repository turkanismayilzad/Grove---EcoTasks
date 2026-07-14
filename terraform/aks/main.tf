data "azurerm_client_config" "current" {}

resource "azurerm_resource_group" "aks" {
  name     = var.resource_group_name
  location = var.location
}

# ---------------------------------------------------------------------------
# ACR — where the client/server images built in CI get pushed and where AKS
# pulls them from. Admin user is disabled on purpose: nothing authenticates
# with a static username/password, only Azure AD identities (below).
# ---------------------------------------------------------------------------
resource "azurerm_container_registry" "this" {
  name                = var.acr_name
  resource_group_name = azurerm_resource_group.aks.name
  location            = azurerm_resource_group.aks.location
  sku                 = "Basic"
  admin_enabled       = false
}

# ---------------------------------------------------------------------------
# AKS cluster
#   - default_node_pool = SYSTEM pool: only_critical_addons_enabled means
#     Kubernetes taints it so only cluster add-ons (CoreDNS, metrics-server,
#     etc.) schedule here — your app pods never land on it. Fixed size, not
#     autoscaled: it doesn't need to be.
#   - azurerm_kubernetes_cluster_node_pool "user" below = where client,
#     server, and mongo pods actually run. Autoscaling min/max as configured.
# ---------------------------------------------------------------------------
resource "azurerm_kubernetes_cluster" "this" {
  name                = var.cluster_name
  location            = azurerm_resource_group.aks.location
  resource_group_name = azurerm_resource_group.aks.name
  dns_prefix          = var.dns_prefix
  kubernetes_version  = var.kubernetes_version

  default_node_pool {
    name                         = "system"
    vm_size                      = var.system_vm_size
    node_count                   = var.system_node_count
    only_critical_addons_enabled = true
    os_disk_size_gb              = 64
  }

  # Cluster identity: AKS manages its own control-plane resources (LBs,
  # disks, etc.) with this, instead of a static service principal secret.
  identity {
    type = "SystemAssigned"
  }

  network_profile {
    network_plugin    = "azure"
    network_policy    = "azure" # enables Kubernetes NetworkPolicy objects
    load_balancer_sku = "standard"
  }

  # Kubernetes RBAC on (least privilege inside the cluster, see k8s/rbac
  # manifests in the next phase). Local admin kubeconfig stays enabled so
  # the CI identity below can deploy via the classic "Cluster Admin Role"
  # assignment without needing full Azure AD/Entra group setup.
  role_based_access_control_enabled = true

  # Lets Kubernetes ServiceAccounts and GitHub Actions both use short-lived
  # OIDC tokens instead of static secrets (workload identity / federated
  # credentials) — the same no-static-secret principle as the CI identity.
  oidc_issuer_enabled       = true
  workload_identity_enabled = true

  dynamic "api_server_access_profile" {
    for_each = length(var.aks_authorized_ip_ranges) > 0 ? [1] : []
    content {
      authorized_ip_ranges = var.aks_authorized_ip_ranges
    }
  }

  automatic_channel_upgrade = "patch"

  tags = {
    project = "grove"
    layer   = "app-infra"
  }
}

resource "azurerm_kubernetes_cluster_node_pool" "user" {
  name                  = "user"
  kubernetes_cluster_id = azurerm_kubernetes_cluster.this.id
  vm_size               = var.user_vm_size
  mode                  = "User"

  enable_auto_scaling = true
  min_count           = var.user_min_count
  max_count           = var.user_max_count
  os_disk_size_gb     = 64

  tags = {
    project = "grove"
    layer   = "app-workloads"
  }
}

# ---------------------------------------------------------------------------
# Let AKS nodes pull images from ACR without any username/password: the
# cluster's kubelet managed identity gets the AcrPull role directly on the
# registry.
# ---------------------------------------------------------------------------
resource "azurerm_role_assignment" "aks_acr_pull" {
  scope                = azurerm_container_registry.this.id
  role_definition_name = "AcrPull"
  principal_id         = azurerm_kubernetes_cluster.this.kubelet_identity[0].object_id
}

# ---------------------------------------------------------------------------
# GitHub Actions OIDC identity: CI authenticates to Azure with a short-lived
# token minted per workflow run (no ARM_CLIENT_SECRET stored anywhere).
# Scoped to push images to THIS registry and deploy to THIS cluster only.
# ---------------------------------------------------------------------------
resource "azurerm_user_assigned_identity" "github_ci" {
  name                = "grove-github-ci"
  resource_group_name = azurerm_resource_group.aks.name
  location            = azurerm_resource_group.aks.location
}

resource "azurerm_federated_identity_credential" "github_main" {
  name                = "github-main-branch"
  resource_group_name = azurerm_resource_group.aks.name
  parent_id           = azurerm_user_assigned_identity.github_ci.id
  audience            = ["api://AzureADTokenExchange"]
  issuer              = "https://token.actions.githubusercontent.com"
  subject             = "repo:${var.github_org}/${var.github_repo}:ref:refs/heads/main"
}

resource "azurerm_federated_identity_credential" "github_pr" {
  name                = "github-pull-requests"
  resource_group_name = azurerm_resource_group.aks.name
  parent_id           = azurerm_user_assigned_identity.github_ci.id
  audience            = ["api://AzureADTokenExchange"]
  issuer              = "https://token.actions.githubusercontent.com"
  subject             = "repo:${var.github_org}/${var.github_repo}:pull_request"
}

resource "azurerm_role_assignment" "github_ci_acr_push" {
  scope                = azurerm_container_registry.this.id
  role_definition_name = "AcrPush"
  principal_id         = azurerm_user_assigned_identity.github_ci.principal_id
}

resource "azurerm_role_assignment" "github_ci_aks_admin" {
  scope                = azurerm_kubernetes_cluster.this.id
  role_definition_name = "Azure Kubernetes Service Cluster Admin Role"
  principal_id         = azurerm_user_assigned_identity.github_ci.principal_id
}
