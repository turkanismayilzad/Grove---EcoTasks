# Monitoring & Security Stack — Ansible

Deploys **SonarQube**, **Prometheus**, **Grafana**, and **Wazuh** as Docker
containers on a target host, orchestrated via Ansible and driven from
GitHub Actions. All credentials come from GitHub Actions secrets — none are
committed to this repository.

Provisioning (creating the VM itself) is handled by `../terraform` (Azure).
See "Server IP and SSH key" below for how the two are wired together.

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
  wazuh/                     # Wazuh indexer, manager, dashboard + self-monitoring agent
```

CI workflows live at the **repo root** (`../.github/workflows/`), not under
`ansible/` — GitHub Actions only discovers workflow files (and
`workflow_call` targets) under the top-level `.github/workflows/` directory:

```
../.github/workflows/deploy.yml       # this role's CI pipeline (reusable)
../.github/workflows/infra-plan.yml   # terraform plan on PRs touching terraform/
../.github/workflows/infra-apply.yml  # terraform apply/destroy, then calls deploy.yml
```

## Server IP and SSH key

1. **SSH key**: generated once, out of band, and already committed at
   `inventory/id_deploy.pub` (public half only):
   ```bash
   ssh-keygen -t ed25519 -f id_deploy -C deploy@monitoring-stack -N ""
   ```
   The **private** half is the `SSH_PRIVATE_KEY` GitHub secret (not
   committed). The **public** half is passed to Terraform (`../terraform`),
   which injects it into the VM's `admin_ssh_key` at creation time — so
   provisioning and this workflow always agree on which key is authorized.
2. **Server IP**: `../terraform` provisions the VM and outputs its public
   IP. `infra-apply.yml` reads that output and calls this workflow
   (`deploy.yml`) via `workflow_call`, passing it as the `server_ip` input:

   ```yaml
   jobs:
     provision:
       # terraform apply, expose the IP as a job output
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
   the static `SSH_HOST` secret (useful for a host provisioned outside
   Terraform, or a manual `workflow_dispatch` run).
3. **sudo password**: Terraform's cloud-init sets a password on the `deploy`
   user (matching `SSH_BECOME_PASSWORD`) and removes the passwordless-sudo
   default Azure grants the admin user, so `sudo` always prompts. This
   workflow supplies that password to Ansible as `ansible_become_password`.
   See `../terraform/README.md` for how the VM and this value are created.

## Required GitHub Actions secrets

Set these under **Settings → Secrets and variables → Actions** (repo or
`production` environment secrets):

| Secret                     | Purpose                                   |
|-----------------------------|--------------------------------------------|
| `SSH_HOST`                 | Fallback target server IP/hostname, used only if `server_ip` isn't passed into the workflow (e.g. a manual run without Terraform) |
| `SSH_USER`                 | SSH user Ansible connects as              |
| `SSH_PRIVATE_KEY`          | Private key for that user — its public half must already be authorized on the target host |
| `SSH_BECOME_PASSWORD`      | sudo password for `SSH_USER` on the target host (set on the VM by Terraform's cloud-init); used as `ansible_become_password` |
| `SONARQUBE_DB_PASSWORD`    | Postgres password backing SonarQube       |
| `SONARQUBE_ADMIN_PASSWORD` | SonarQube admin password (post-install)   |
| `GRAFANA_ADMIN_USER`       | Grafana admin username (optional, defaults to `admin`) |
| `GRAFANA_ADMIN_PASSWORD`   | Grafana admin password                    |
| `WAZUH_API_USER`           | Wazuh manager API username (optional, defaults to `wazuh-wui`) |
| `WAZUH_API_PASSWORD`       | Wazuh manager API password — must satisfy Wazuh's own policy (8-64 chars, at least one uppercase, one lowercase, one digit, one special character) or the manager's `2-manager` init step fails with `WazuhError: Error 5007 - Insecure user password provided` and the container never comes up cleanly |
| `WAZUH_INDEXER_PASSWORD`   | Wazuh indexer (`admin`) password          |
| `WAZUH_DASHBOARD_PASSWORD` | Wazuh dashboard (`kibanaserver`) password |
| `WAZUH_SLACK_WEBHOOK_URL`  | Optional. Slack Incoming Webhook URL for SOC alerting — leave unset to skip the integration entirely. See "Slack alerting" below for how to get one. |

## Slack alerting for the SOC analyst

Wazuh alerts at or above `wazuh_slack_alert_level` (default `10` — covers
things like repeated auth failures, file-integrity violations, rootkit/
malware detections; see `group_vars/all.yml`) are forwarded to Slack via a
custom integrator script (`roles/wazuh/templates/custom-slack.py.j2`) that
posts a Block Kit message: a severity emoji + color bar
(🔴 critical / 🟠 high / 🟡 medium / 🔵 low), the rule description, and
fields for agent, location, rule ID, group, level, and time.

This needs one thing only you can create (Slack doesn't expose webhook
creation via API/IaC):

1. In the target Slack workspace: **Apps → Incoming Webhooks → Add to
   Slack**, pick the channel (e.g. `#soc-alerts`), copy the generated
   webhook URL.
2. Set it as the `WAZUH_SLACK_WEBHOOK_URL` GitHub secret.

Leave the secret unset and the whole integration — script deployment,
`ossec.conf` changes, manager restart — is skipped by the `when:` guards in
`roles/wazuh/tasks/main.yml`; nothing else in the stack depends on it.

### Log source: the self-monitoring Wazuh agent

A manager with the Slack integration configured but **no agent** has
nothing to alert on — nothing forwards this host's own logs to it. This
role installs a Wazuh agent as the **native OS package** (Wazuh's
documented, supported deployment method — there's no official
`wazuh-agent` Docker image tagged to match `wazuh_version`, only
manager/indexer/dashboard are published that way) that watches this VM's
own `/var/log/auth.log` via its default Linux `ossec.conf` — no custom
agent config needed.

It connects to the manager at `127.0.0.1` (the manager's ports 1514/1515
are already host-mapped) and auto-enrolls against `authd` on first start,
since installing with `WAZUH_MANAGER=127.0.0.1` seeds `ossec.conf`'s
`<address>` and no client key exists yet. This manager's `authd` has no
registration password configured (open enrollment on `127.0.0.1` only,
in practice — a hardening item worth revisiting if this ever moves past
coursework: set `WAZUH_REGISTRATION_PASSWORD`/`authd.pass` and restrict
`allowed_monitoring_cidrs`).

**Scope**: this only monitors the monitoring VM itself. The app runs on
AKS, which needs a different approach (pod/node-level agent or an
AKS-native tool) — separate, later work.

**To test after a deploy**: from any machine, attempt a handful of failed
SSH logins against the monitored host with a bogus user —
`for i in $(seq 1 8); do ssh -o BatchMode=yes -o ConnectTimeout=5 baduser@<host> ; done`
— Wazuh's default sshd rules correlate repeated failures from the same
source into a level-10+ "multiple authentication failures" alert, which
should reach Slack within a few seconds. If nothing arrives:
- On the host: `sudo /var/ossec/bin/agent_control -l` (or the Wazuh
  dashboard's Agents page) to confirm the agent shows **Active**, not
  `Never connected` or `Disconnected`.
- `docker exec wazuh.manager tail -f /var/ossec/logs/integrations.log` for
  Slack delivery errors specifically (this only fills in once a
  level-qualifying alert has actually fired).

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
