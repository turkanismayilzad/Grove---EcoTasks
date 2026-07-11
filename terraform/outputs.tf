output "public_ip" {
  description = "Public IP of the Ubuntu monitoring host. Fed into the Ansible deploy workflow as server_ip."
  value       = azurerm_public_ip.this.ip_address
}

output "vm_name" {
  description = "Name of the provisioned VM."
  value       = azurerm_linux_virtual_machine.this.name
}

output "resource_group_name" {
  description = "Resource group holding all provisioned resources."
  value       = azurerm_resource_group.this.name
}

output "ssh_private_key" {
  description = <<-EOT
    Private half of the Terraform-generated deploy keypair, in OpenSSH format.
    Consumed by the Ansible deploy workflow (which fetches it via
    `terraform output -raw ssh_private_key`) to SSH into the VM. Never printed
    in plaintext logs — Terraform masks sensitive outputs.
  EOT
  value       = tls_private_key.deploy.private_key_openssh
  sensitive   = true
}
