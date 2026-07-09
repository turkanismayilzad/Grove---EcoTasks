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
