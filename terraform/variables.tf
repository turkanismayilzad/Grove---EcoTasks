variable "location" {
  description = "Azure region to provision the VM in."
  type        = string
  default     = "uaenorth"
}

variable "resource_group_name" {
  description = "Name of the resource group that will hold all resources for the monitoring host."
  type        = string
  default     = "grove-monitoring-rg"
}

variable "vm_name" {
  description = "Name of the Ubuntu VM."
  type        = string
  default     = "grove-monitoring-vm"
}

variable "vm_size" {
  description = "Azure VM size. The monitoring stack (SonarQube + Prometheus + Grafana + Wazuh) needs real RAM/CPU."
  type        = string
  default     = "Standard_D2s_v3" # 2 vCPU / 8 GiB
}

variable "os_disk_size_gb" {
  description = "OS disk size in GB."
  type        = number
  default     = 64
}

variable "admin_username" {
  description = "Linux admin username created on the VM. Must match ansible_user (`deploy`) used by the Ansible playbook."
  type        = string
  default     = "deploy"
}

variable "ssh_public_key" {
  description = <<-EOT
    Optional override for the public half of the deploy keypair authorized for
    SSH login as var.admin_username. Leave null (the default) to have Terraform
    generate and manage the keypair itself (see tls_private_key.deploy in
    main.tf). Only set this if you want to bring your own key.
  EOT
  type        = string
  default     = null
}

variable "ssh_become_password" {
  description = <<-EOT
    Password set for var.admin_username on the VM via cloud-init, used by
    Ansible as ansible_become_password (sudo). Populated in CI from the
    SSH_BECOME_PASSWORD GitHub secret via TF_VAR_ssh_become_password. Never
    commit a real value.
  EOT
  type        = string
  sensitive   = true
}

variable "allowed_ssh_cidrs" {
  description = "CIDR blocks allowed to reach the VM on port 22. Restrict this to your office/VPN range in production."
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "allowed_monitoring_cidrs" {
  description = <<-EOT
    CIDR blocks allowed to reach the monitoring/security service ports
    (SonarQube 9000, Prometheus 9090, Grafana 3000, Wazuh 1514/1515/514/55000/9200/443).
    Restrict this before exposing real data publicly.
  EOT
  type        = list(string)
  default     = ["0.0.0.0/0"]
}
