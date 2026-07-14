# Terraform — AKS + ACR (app infrastructure)

Provisions everything the Grove **app** (client, server, mongo) actually
runs on: a resource group, an Azure Container Registry, and an AKS cluster
with a system node pool (cluster add-ons only) and an autoscaling user node
pool (your app pods).

This is a **separate Terraform root** from `../` (which only provisions the
monitoring VM). Separate state file, separate lifecycle — you can destroy/
recreate this stack without touching SonarQube/Prometheus/Grafana/Wazuh.

## One-time setup

This reuses the **same** Azure service principal (`ARM_CLIENT_ID` etc.) and
the **same** remote state storage account you already created for the
monitoring stack (see `../README.md`) — nothing new to bootstrap there.

You only need to add **one** new GitHub Actions secret:

| Secret     | Purpose                                                                 |
|------------|--------------------------------------------------------------------------|
| `ACR_NAME` | Globally-unique ACR name, lowercase alphanumeric only, e.g. `growacrmk2026`. Azure will reject this at apply time if it's taken — pick something distinctive. |

`github_org` is derived automatically from the repo in CI
(`github.repository_owner`); you don't need to set it as a secret.

## Running

CI (same pattern as the monitoring stack):
- `.github/workflows/aks-infra-plan.yml` — `terraform plan` on PRs touching `terraform/aks/**`
- `.github/workflows/aks-infra-apply.yml` — manual `workflow_dispatch`, `apply` or `destroy`

Locally:

```bash
cd terraform/aks
terraform init \
  -backend-config="resource_group_name=grove-tfstate-rg" \
  -backend-config="storage_account_name=grovetfstate<unique-suffix>" \
  -backend-config="container_name=tfstate" \
  -backend-config="key=grove-aks.tfstate"

export ARM_USE_AZUREAD=true
export TF_VAR_acr_name="growacr<yourinitials><4digits>"
export TF_VAR_github_org="Jamil-Jafarli"
terraform apply
```

After apply, connect kubectl:

```bash
az aks get-credentials \
  --resource-group "$(terraform output -raw resource_group_name)" \
  --name "$(terraform output -raw cluster_name)"
kubectl get nodes
```

You should see 1 `system` node and 1+ `user` node(s).

## What this creates

- **ACR** (`admin_enabled = false` — nothing authenticates with a static
  username/password, only Azure AD identities below).
- **AKS** with `oidc_issuer_enabled` + `workload_identity_enabled` (lets us
  wire up Key Vault CSI / pod-level Azure auth later without static secrets),
  Azure CNI + Azure Network Policy (needed for Kubernetes `NetworkPolicy`
  objects in the next phase), and `automatic_channel_upgrade = "patch"`.
- **System node pool**: fixed size, tainted so only cluster add-ons schedule
  there (`only_critical_addons_enabled`).
- **User node pool**: autoscaling (`user_min_count`–`user_max_count`), where
  client/server/mongo pods run.
- **AcrPull role** on the AKS kubelet identity → nodes pull images with zero
  stored credentials.
- **A GitHub OIDC identity** (`grove-github-ci`) with `AcrPush` on the
  registry and `Azure Kubernetes Service Cluster Admin Role` on the cluster
  — scoped to exactly those two things, nothing subscription-wide. The
  app CI/CD workflow (next phase) authenticates as this identity using
  `azure/login@v2` with `client-id` + `tenant-id` + `subscription-id` only —
  **no `ARM_CLIENT_SECRET`-style value is ever generated or stored for it.**

## Cost note

AKS control plane is free; you pay for the VMs (2× `Standard_D2s_v3` by
default ≈ 2 nodes) + ACR Basic (a few dollars/month) + the LoadBalancer IP
that Ingress will create in the next phase. Run the `destroy` action when
you're not actively working on this phase to avoid burning through your
subscription credit.

## Notes / things to review before production use

- `aks_authorized_ip_ranges` defaults to empty (API server reachable from
  anywhere your kubeconfig is used from) — restrict this via `-var` once you
  know your fixed IPs.
- `role_based_access_control_enabled = true` gives you Kubernetes RBAC
  inside the cluster (see `k8s/rbac.yaml` in the next phase) layered on top
  of the Azure RBAC role assignments above.
