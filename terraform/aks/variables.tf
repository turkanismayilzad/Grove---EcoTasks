variable "location" {
  description = "Azure region for the app infrastructure. Same default as the monitoring stack for low latency between them."
  type        = string
  default     = "uaenorth"
}

variable "resource_group_name" {
  description = "Resource group holding ACR + AKS + their networking."
  type        = string
  default     = "grove-aks-rg"
}

variable "cluster_name" {
  description = "AKS cluster name."
  type        = string
  default     = "grove-aks"
}

variable "dns_prefix" {
  description = "DNS prefix for the AKS API server FQDN."
  type        = string
  default     = "grove-aks"
}

variable "acr_name" {
  description = <<-EOT
    Azure Container Registry name. Must be globally unique across ALL of
    Azure and contain only lowercase alphanumerics (no hyphens). Set this
    explicitly, e.g. "growacr<yourinitials><4digits>".
  EOT
  type        = string
}

variable "kubernetes_version" {
  description = "AKS Kubernetes version. Leave null to let Azure pick the current default."
  type        = string
  default     = null
}

# --- System node pool (cluster add-ons only, e.g. CoreDNS, metrics-server) ---
variable "system_node_count" {
  description = "Fixed node count for the system pool (kept small and stable)."
  type        = number
  default     = 1
}

variable "system_vm_size" {
  description = "VM size for the system pool."
  type        = string
  default     = "Standard_D2s_v3" # 2 vCPU / 8 GiB
}

# --- User node pool (your app workloads: client, server, mongo) ---
variable "user_vm_size" {
  description = "VM size for the user (app) pool."
  type        = string
  default     = "Standard_D2s_v3" # 2 vCPU / 8 GiB
}

variable "user_min_count" {
  description = "Minimum nodes in the autoscaling user pool."
  type        = number
  default     = 1
}

variable "user_max_count" {
  description = "Maximum nodes in the autoscaling user pool."
  type        = number
  default     = 3
}

variable "aks_authorized_ip_ranges" {
  description = <<-EOT
    CIDR ranges allowed to reach the AKS API server (kubectl). Empty list =
    unrestricted (fine for coursework; in production, restrict to your
    IP/office/VPN and the GitHub Actions runner ranges).
  EOT
  type        = list(string)
  default     = []
}

# --- GitHub OIDC (federated identity, no long-lived Azure secret for CI) ---
variable "github_org" {
  description = "GitHub org/user that owns the repo, for the OIDC federated credential subject."
  type        = string
}

variable "github_repo" {
  description = "GitHub repo name (without org), for the OIDC federated credential subject."
  type        = string
  default     = "Grove---EcoTasks"
}
