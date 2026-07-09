# Monitoring & Security Stack — Ansible

Deploys **SonarQube**, **Prometheus**, **Grafana**, and **Wazuh** as Docker
containers on a target host, orchestrated via Ansible and driven from
GitHub Actions. All credentials come from GitHub Actions secrets — none are
committed to this repository.

Provisioning (creating the VM itself) is **not** handled here — a Terraform
pipeline for that is coming later. See "Server IP and SSH key" below for how
this repo is structured to plug into it without rework.

## Layout

```
ansible.cfg
site.yml                     # top-level playbook
requirements.yml             # required Ansible collections
inventory/hosts.ini          # placeholder inventory (overwritten in CI)
group_vars/all.yml           # non-secret config + lookup('env', ...) for secrets
roles/
  common/                    # Docker install, sysctl, shared network
  sonarqube/                 # SonarQube + Postgres
  prometheus/                # Prometheus
  grafana/                   # Grafana, pre-wired to the Prometheus datasource
  wazuh/                     # Wazuh indexer, manager, dashboard (single-node)
.github/workflows/deploy.yml # CI pipeline
```

## Server IP and SSH key

There's no provisioning automation yet, so today:

1. **SSH key**: generate a keypair once, out of band —
   ```bash
   ssh-keygen -t ed25519 -f id_deploy -C deploy@monitoring-stack -N ""
   ```
   Store the **private** half as the `SSH_PRIVATE_KEY` GitHub secret. The
   **public** half needs to be manually placed in
   `~/<SSH_USER>/.ssh/authorized_keys` on the target machine (or however it
   was created — cloud-init, image bake, manual `ssh-copy-id`, etc.) before
   this workflow can connect to it.
2. **Server IP**: set the `SSH_HOST` GitHub secret to the machine's
   IP/hostname.

### Hooking up Terraform later

The workflow (`.github/workflows/deploy.yml`) is deliberately written as a
[`workflow_call`](https://docs.github.com/en/actions/using-workflows/reusing-workflows)-capable
reusable workflow with an optional `server_ip` input. When the Terraform
pipeline exists, it can call this workflow directly and hand it the IP from
its `terraform output`, no changes needed here:

```yaml
jobs:
  provision:
    # ... terraform apply, expose the IP as a job output ...
    outputs:
      server_ip: ${{ steps.tf_output.outputs.ip }}

  deploy:
    needs: provision
    uses: ./.github/workflows/deploy.yml
    with:
      server_ip: ${{ needs.provision.outputs.server_ip }}
    secrets: inherit
```

If `server_ip` is passed in, it wins; otherwise the workflow falls back to
the static `SSH_HOST` secret. Same idea applies to the SSH key: once
Terraform provisions the VM, it should inject the *public* key at creation
time (e.g. `admin_ssh_key` on Azure, `key_name` + user-data on AWS, etc.) —
`SSH_PRIVATE_KEY` in this repo stays exactly as-is either way, since it's
generated independently of provisioning.

## Required GitHub Actions secrets

Set these under **Settings → Secrets and variables → Actions** (repo or
`production` environment secrets):

| Secret                     | Purpose                                   |
|-----------------------------|--------------------------------------------|
| `SSH_HOST`                 | Target server IP/hostname (ignored if `server_ip` is passed into the workflow instead) |
| `SSH_USER`                 | SSH user Ansible connects as              |
| `SSH_PRIVATE_KEY`          | Private key for that user — its public half must already be authorized on the target host |
| `SONARQUBE_DB_PASSWORD`    | Postgres password backing SonarQube       |
| `SONARQUBE_ADMIN_PASSWORD` | SonarQube admin password (post-install)   |
| `GRAFANA_ADMIN_USER`       | Grafana admin username (optional, defaults to `admin`) |
| `GRAFANA_ADMIN_PASSWORD`   | Grafana admin password                    |
| `WAZUH_API_USER`           | Wazuh manager API username (optional, defaults to `wazuh-wui`) |
| `WAZUH_API_PASSWORD`       | Wazuh manager API password                |
| `WAZUH_INDEXER_PASSWORD`   | Wazuh indexer (`admin`) password          |
| `WAZUH_DASHBOARD_PASSWORD` | Wazuh dashboard (`kibanaserver`) password |

The workflow exports the app/service secrets as environment variables before
invoking `ansible-playbook`; `group_vars/all.yml` reads them with
`lookup('env', 'VAR_NAME')`. A `common` role assertion fails the run fast if
any required secret is missing/empty.

## Running locally (outside CI)

Export the same environment variables yourself, point `inventory/hosts.ini`
at your host, then:

```bash
ansible-galaxy collection install -r requirements.yml
ansible-playbook site.yml
```

## Data persistence

All stateful data (SonarQube's Postgres DB, SonarQube extensions/logs,
Prometheus TSDB, Grafana DB/dashboards, and the full Wazuh
indexer/manager/dashboard state) is **bind-mounted from the host** under
`{{ data_root }}` (`/opt/monitoring-stack/data` by default), not stored in
anonymous or named Docker volumes. Concretely:

- `data_root/sonarqube/{db,sonarqube,extensions,logs}`
- `data_root/prometheus`
- `data_root/grafana`
- `data_root/wazuh/{manager/*,indexer,dashboard/*}`

This means recreating containers, re-running the playbook, upgrading image
versions, or even `docker compose down -v` (which only touches named
volumes) leaves this data untouched — the directories exist independently of
any container/volume lifecycle. The service roles create these directories
with the UID each container runs as (e.g. `472` for Grafana, `999`/`1000`
for Postgres/SonarQube, `65534` for Prometheus, `1000` for the Wazuh
indexer/dashboard) so containers can write to them after being recreated
from scratch.

To actually lose data you'd have to delete `data_root` itself — back it up
(e.g. via periodic `rsync`/snapshot of `/opt/monitoring-stack/data`) if you
want off-host durability. Once Terraform owns the VM, keep `data_root` on
a disk that survives VM replacement (a separate attached data disk, not the
OS disk) if that matters to you.

## Notes / things to review before production use

- The target host needs Ubuntu/Debian with apt (the `common` role uses
  `apt`/`apt_key`/`apt_repository`); adjust if deploying to another distro.
- Wazuh is deployed as a **single-node** stack (indexer, manager, dashboard
  all on one host) using the official `wazuh-certs-generator` image to
  generate TLS certs on first run — fine for evaluation/small deployments,
  not a substitute for a properly sized multi-node cluster in production.
- Ports opened: SonarQube 9000, Prometheus 9090, Grafana 3000, Wazuh 1514,
  1515, 514/udp, 55000, 9200, 443. Lock these down with a firewall/security
  group as needed — this playbook does not manage firewall rules (that's a
  natural fit for the future Terraform layer, e.g. an NSG/security group).
- Consider fronting SonarQube/Grafana/Prometheus with a reverse proxy + TLS
  (not included here) before exposing them publicly.
- SonarQube requires `vm.max_map_count >= 262144`, which the `common` role
  sets via `ansible.posix.sysctl`.
