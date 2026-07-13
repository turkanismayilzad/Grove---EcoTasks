# Terraform — Azure VM provisioning

Provisions the Ubuntu host that `ansible/` deploys the monitoring stack onto:
a resource group, VNet/subnet, NSG (SSH + the monitoring ports listed in
`ansible/README.md`), a static public IP, and a `Standard_B2ms` Ubuntu 22.04
VM.

The VM is created with:

- `admin_username = deploy`, authorized with the public key at
  `ansible/inventory/id_deploy.pub` (override via `-var ssh_public_key=...`
  if you rotate keys).
- SSH key-only login (`disable_password_authentication = true`).
- A local password set on `deploy` via cloud-init, matching
  `var.ssh_become_password` — this is **not** an SSH password, it's what
  Ansible supplies as `ansible_become_password` so `sudo` works. cloud-init
  also strips the passwordless-sudo entry Azure grants the admin user by
  default, so sudo always requires this password.

Output `public_ip` is what `.github/workflows/infra-apply.yml` hands to
`.github/workflows/deploy.yml` (the Ansible workflow) as `server_ip`.

## One-time bootstrap (outside Terraform)

Terraform needs somewhere to store its own state, and an identity to
authenticate as — both have to exist before the first `terraform init`.

Step 2 (the service principal) is always manual — it's the identity CI logs
in as, so it can't create itself. Step 1 (state storage) plus the role
assignment from step 2 are automated in
`.github/workflows/infra-bootstrap.yml`, which `infra-apply.yml` and
`infra-plan.yml` run before every `terraform init` — necessary because this
subscription wipes resource groups daily, so the state storage has to be
recreated on demand. The steps are idempotent, so it's a no-op when the
storage already exists. It can also be dispatched manually, or done by hand:

1. **Resource group + storage account for remote state:**

   ```bash
   az group create -n grove-tfstate-rg -l uaenorth
   az storage account create -n grovetfstate<unique-suffix> \
     -g grove-tfstate-rg -l uaenorth --sku Standard_LRS
   az storage container create -n tfstate \
     --account-name grovetfstate<unique-suffix> --auth-mode login
   ```

2. **Service principal for CI (Contributor on the subscription, plus Storage
   Blob Data Contributor on the state storage account so it can read/write
   state over Azure AD auth instead of a shared key):**

   ```bash
   az ad sp create-for-rbac --name grove-terraform-ci \
     --role Contributor --scopes /subscriptions/<subscription-id> \
     --sdk-auth

   az role assignment create \
     --assignee <sp-app-id> \
     --role "Storage Blob Data Contributor" \
     --scope /subscriptions/<subscription-id>/resourceGroups/grove-tfstate-rg/providers/Microsoft.Storage/storageAccounts/grovetfstate<unique-suffix>
   ```

## Required GitHub Actions secrets

| Secret                     | Purpose                                              |
|-----------------------------|-------------------------------------------------------|
| `ARM_CLIENT_ID`             | Service principal app ID                              |
| `ARM_CLIENT_SECRET`         | Service principal password                            |
| `ARM_SUBSCRIPTION_ID`       | Target Azure subscription                              |
| `ARM_TENANT_ID`              | Azure AD tenant                                        |
| `TF_STATE_RESOURCE_GROUP`   | Resource group holding the state storage account (`grove-tfstate-rg` above) |
| `TF_STATE_STORAGE_ACCOUNT`  | Storage account name (`grovetfstate<unique-suffix>` above) |
| `TF_STATE_CONTAINER`        | Blob container for state (`tfstate` above)             |
| `SSH_BECOME_PASSWORD`       | sudo password set on `deploy` — also read by `deploy.yml` as `ansible_become_password` |

These are separate from (and in addition to) the app/service secrets listed
in `ansible/README.md` (`SONARQUBE_*`, `GRAFANA_*`, `WAZUH_*`,
`SSH_PRIVATE_KEY`, `SSH_USER`). `SSH_HOST` is no longer needed once this
Terraform is in place — `infra-apply.yml` passes the freshly-created IP to
`deploy.yml` directly.

## Running

CI (`.github/workflows/infra-apply.yml`, manual `workflow_dispatch`):
applies (or destroys) the infra, then on `apply` calls `deploy.yml` with the
new IP. `.github/workflows/infra-plan.yml` runs `terraform plan` on PRs that
touch `terraform/**`, for review before merging.

Locally:

```bash
cd terraform
terraform init \
  -backend-config="resource_group_name=grove-tfstate-rg" \
  -backend-config="storage_account_name=grovetfstate<unique-suffix>" \
  -backend-config="container_name=tfstate" \
  -backend-config="key=grove-monitoring.tfstate"

export ARM_USE_AZUREAD=true
export TF_VAR_ssh_become_password='...'   # matches what you'll export as SSH_BECOME_PASSWORD for ansible
terraform apply
```

After `apply`, feed the output straight into the Ansible side:

```bash
export SSH_HOST=$(terraform output -raw public_ip)
```

## Notes

- `allowed_ssh_cidrs` / `allowed_monitoring_cidrs` default to `0.0.0.0/0`
  (open to the internet) — restrict these via `-var` before using this for
  anything beyond a throwaway evaluation host.
- `vm_size` defaults to `Standard_B2ms` (2 vCPU / 8 GiB); the Wazuh indexer
  in particular is memory-hungry, don't size this down much further.
- Destroying (`action: destroy` in `infra-apply.yml`) deletes the VM, disk,
  network, and public IP — the monitoring data under `/opt/monitoring-stack`
  on that disk goes with it, since it's the VM's own OS disk, not a
  separate persistent volume. Snapshot/back up first if that matters.
