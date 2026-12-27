/*
 * TypeScript view of the types in the DaygleVE-schema Rust crate.
 * Maintained by hand: when a Rust type changes, update this file to match and
 * run `scripts/check-bindings.py`. CI fails if the two differ.
 *
 * The frontend imports these types (via the `@daygleve/schema` package) and must never
 * redefine request/response shapes locally.
 */

// ---------------------------------------------------------------------------
// common
// ---------------------------------------------------------------------------

/** RFC 3339 / ISO-8601 timestamp, e.g. `2026-09-01T12:00:00Z`. */
export type Timestamp = string;

/** Opaque UUID-v4 identifier for a platform resource. */
export type ResourceId = string;

/** Stable, machine-readable error categories. */
export type ErrorCode =
  | "validation"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "hypervisor_error"
  | "rate_limited"
  | "two_factor_required"
  | "internal";

/** A single field-level validation problem inside an `ApiError`. */
export interface FieldError {
  field: string;
  message: string;
}

/** Standard error envelope returned by every non-2xx API response. */
export interface ApiError {
  code: ErrorCode;
  message: string;
  details?: FieldError[];
  request_id?: string;
}

/** Query parameters accepted by every list endpoint. */
export interface PageQuery {
  page?: number;
  per_page?: number;
}

/** Envelope wrapping a page of results from a list endpoint. */
export interface Page<T> {
  items: T[];
  page: number;
  per_page: number;
  total: number;
}

/** Health/readiness payload returned by `GET /api/v1/health`. */
export interface HealthStatus {
  healthy: boolean;
  version: string;
  api_version: string;
  uptime_seconds: number;
}

// ---------------------------------------------------------------------------
// auth
// ---------------------------------------------------------------------------

export type Role = "admin" | "operator" | "viewer";

export type Permission =
  | "vm_read"
  | "vm_write"
  | "vm_power"
  | "lxc_read"
  | "lxc_write"
  | "lxc_power"
  | "storage_read"
  | "storage_write"
  | "network_read"
  | "network_write"
  | "gpu_read"
  | "gpu_write"
  | "metrics_read"
  | "operations_read"
  | "operations_write"
  | "backup_read"
  | "backup_write"
  | "pool_read"
  | "pool_write"
  | "notification_read"
  | "notification_write"
  | "tls_read"
  | "tls_write"
  | "audit_read"
  | "user_admin";

export interface LoginRequest {
  username: string;
  password: string;
  totp_code?: string;
}

export interface User {
  id: ResourceId;
  username: string;
  roles: Role[];
  created_at: Timestamp;
  last_login_at?: Timestamp;
}

export interface LoginResponse {
  token: string;
  expires_at: Timestamp;
  user: User;
}

export interface CurrentUser {
  user: User;
  permissions: Permission[];
  must_change_password: boolean;
  two_factor_enabled?: boolean;
  grants?: PathGrant[];
}

/** One path-scoped access-control entry. */
export interface AclEntry {
  id: ResourceId;
  path: string;
  subject: ResourceId;
  role: Role;
  propagate: boolean;
  subject_username?: string;
  created_at: Timestamp;
}

/** Body for `POST /api/v1/acl` — grant a role on a path to a user. */
export interface CreateAclEntryRequest {
  path: string;
  subject: ResourceId;
  role: Role;
  propagate?: boolean;
}

/** One effective grant on a path for the current caller. */
export interface PathGrant {
  path: string;
  role: Role;
  propagate: boolean;
}

/** Body for `POST /api/v1/users` - create a user account. */
export interface CreateUserRequest {
  username: string;
  password: string;
  roles: Role[];
}

/**
 * Body for `PATCH /api/v1/users/{id}` - update a user's roles and/or reset
 * their password (admin action). Only present fields are applied.
 */
export interface UpdateUserRequest {
  roles?: Role[];
  password?: string;
}

/**
 * Body for `POST /api/v1/auth/change-password` - the caller changes their own
 * password.
 */
export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}

// ---------------------------------------------------------------------------
// two_factor
// ---------------------------------------------------------------------------

/**
 * Response to `POST /api/v1/auth/2fa/setup`. Carries the freshly-generated
 * shared secret needed to configure an authenticator app. The second factor is
 * not active until confirmed.
 */
export interface TwoFactorSetupResponse {
  secret: string;
  otpauth_uri: string;
}

/**
 * Body for `POST /api/v1/auth/2fa/confirm` - finish enrollment by proving the
 * authenticator is configured correctly.
 */
export interface ConfirmTwoFactorRequest {
  code: string;
}

/**
 * Response to `POST /api/v1/auth/2fa/confirm`. Carries one-time recovery codes,
 * shown only here.
 */
export interface TwoFactorEnabledResponse {
  recovery_codes: string[];
}

/** Body for `POST /api/v1/auth/2fa/disable` - turn off the second factor. */
export interface DisableTwoFactorRequest {
  code: string;
}

// ---------------------------------------------------------------------------
// acme
// ---------------------------------------------------------------------------

/** The ACME directory URL for Let's Encrypt's production environment. */
export const LETS_ENCRYPT_PRODUCTION = "https://acme-v02.api.letsencrypt.org/directory";

/** The ACME directory URL for Let's Encrypt's staging environment. */
export const LETS_ENCRYPT_STAGING = "https://acme-staging-v02.api.letsencrypt.org/directory";

export type AcmeState = "disabled" | "pending" | "active" | "error";

export interface AcmeConfig {
  enabled: boolean;
  directory_url: string;
  contact_email: string;
  domains: string[];
  terms_agreed: boolean;
  renewal_days: number;
}

export interface UpdateAcmeConfigRequest {
  enabled: boolean;
  directory_url: string;
  contact_email: string;
  domains: string[];
  terms_agreed: boolean;
  renewal_days?: number;
}

export interface AcmeStatus {
  config: AcmeConfig;
  state: AcmeState;
  certificate_domains?: string[];
  issued_at?: Timestamp;
  expires_at?: Timestamp;
  last_renewal_at?: Timestamp;
  last_error?: string;
  account_registered: boolean;
}

// ---------------------------------------------------------------------------
// api_token
// ---------------------------------------------------------------------------

export interface ApiToken {
  id: ResourceId;
  name: string;
  prefix: string;
  permissions: Permission[];
  owner: string;
  created_at: Timestamp;
  expires_at?: Timestamp;
  last_used_at?: Timestamp;
}

export interface CreateApiTokenRequest {
  name: string;
  permissions?: Permission[];
  expires_in_days?: number;
}

export interface CreateApiTokenResponse {
  token: string;
  api_token: ApiToken;
}

// ---------------------------------------------------------------------------
// audit
// ---------------------------------------------------------------------------

export type AuditOutcome = "success" | "failure";

export interface AuditEvent {
  id: ResourceId;
  at: Timestamp;
  actor_id?: ResourceId;
  actor: string;
  action: string;
  resource_type?: string;
  resource_id?: string;
  outcome: AuditOutcome;
  message?: string;
  source_ip?: string;
}

// ---------------------------------------------------------------------------
// operations
// ---------------------------------------------------------------------------

export type OperationStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "needs_review"
  | "cancelled";

export type ReconciliationMode = "dry_run" | "repair";

export interface ReconcileRequest {
  mode: ReconciliationMode;
  approval_id?: ResourceId;
  quarantine_unmanaged?: boolean;
}

export type ReconciliationFindingKind = "missing_from_host" | "unmanaged_host" | "state_drift";

export interface ReconciliationFinding {
  resource_type: string;
  resource_id: string;
  host_id?: string;
  kind: ReconciliationFindingKind;
  message: string;
  repairable: boolean;
  destructive: boolean;
}

export type QuarantineStatus = "pending" | "adopted" | "released";

export type QuarantineDecision = "adopt" | "release";

export interface QuarantineDecisionRequest {
  decision: QuarantineDecision;
  message?: string;
}

export interface ReconciliationQuarantineRecord {
  id: ResourceId;
  resource_type: string;
  host_id: string;
  message: string;
  status: QuarantineStatus;
  created_at: Timestamp;
  decided_at?: Timestamp;
  decided_by?: ResourceId;
  decision_message?: string;
}

export interface OperationRecord {
  id: ResourceId;
  kind: string;
  status: OperationStatus;
  /**
   * The authenticated user who triggered this operation, by user id.
   * `None` for system-initiated operations (e.g. the startup reconciliation
   * scan) or records persisted before attribution existed.
   */
  actor?: ResourceId;
  reconciliation_mode?: ReconciliationMode;
  progress_pct?: number;
  resource_type?: string;
  resource_id?: ResourceId;
  result_id?: ResourceId;
  created_at: Timestamp;
  started_at?: Timestamp;
  finished_at?: Timestamp;
  message?: string;
  error?: string;
  drift?: string;
  findings?: ReconciliationFinding[];
}

// ---------------------------------------------------------------------------
// firewall
// ---------------------------------------------------------------------------

/** Default verdict for inbound host traffic that matches no rule. */
export type FirewallPolicy = "accept" | "drop";

/** Verdict applied when a host-firewall rule matches. */
export type FirewallAction = "accept" | "drop" | "reject";

/** Transport a host-firewall rule matches. `any` ignores ports. */
export type FirewallProtocol = "tcp" | "udp" | "icmp" | "any";

/** One inbound host-firewall rule. */
export interface HostFirewallRule {
  action: FirewallAction;
  protocol: FirewallProtocol;
  source_cidr?: string;
  dest_port?: number;
  description?: string;
}

/** Host (node) firewall configuration. */
export interface HostFirewall {
  enabled: boolean;
  default_input_policy?: FirewallPolicy;
  rules?: HostFirewallRule[];
}

/** Body for `PUT /api/v1/network/firewall` — replace the host firewall config. */
export interface UpdateHostFirewallRequest {
  enabled: boolean;
  default_input_policy?: FirewallPolicy;
  rules?: HostFirewallRule[];
}

// ---------------------------------------------------------------------------
// backup
// ---------------------------------------------------------------------------

export type BackupSourceType = "vm" | "container" | "dataset";

export interface BackupPlan {
  id: ResourceId;
  name: string;
  source_type: BackupSourceType;
  source_id: string;
  destination: string;
  interval_secs?: number;
  retention_count: number;
  /** Snapshot tag used as the incremental base for `zfs send -i`. `None`
   * sends full streams. Each artifact is an independent delta against the
   * same fixed base, so artifacts stay individually restorable. */
  from_snapshot?: string;
  verify: boolean;
  enabled: boolean;
  created_at: Timestamp;
  updated_at?: Timestamp;
  last_run_at?: Timestamp;
  next_run_at?: Timestamp;
}

export interface CreateBackupPlanRequest {
  name: string;
  source_type: BackupSourceType;
  source_id: string;
  destination?: string;
  interval_secs?: number;
  retention_count?: number;
  /** Snapshot tag for incremental `zfs send -i` runs; omit for full sends.
   * The base must already exist on every source dataset when a run starts. */
  from_snapshot?: string;
  verify?: boolean;
  enabled?: boolean;
}

export interface UpdateBackupPlanRequest {
  interval_secs?: number;
  retention_count?: number;
  /** Switch the plan between full and incremental sends, or change the
   * incremental base tag. The base must exist on every source dataset at
   * the next run. */
  from_snapshot?: string;
  verify?: boolean;
  enabled?: boolean;
}

export interface BackupFile {
  dataset: string;
  snapshot: string;
  /** For incremental streams, the `dataset@tag` base the delta was sent
   * against. Restoring this file requires the target to already contain
   * that snapshot (or an earlier backup to be received first). */
  incremental_from?: string;
  path: string;
  size_bytes: number;
  sha256: string;
}

export interface BackupArtifact {
  id: ResourceId;
  plan_id: ResourceId;
  source_type: BackupSourceType;
  source_id: string;
  created_at: Timestamp;
  files: BackupFile[];
  total_size_bytes: number;
  verified: boolean;
}

export interface RestoreBackupRequest {
  target_id?: string;
  force: boolean;
  /** Restore an incremental stream by first receiving the base stream from
   * the artifact that produced it, then this delta. Omit for full streams. */
  base_artifact_id?: ResourceId;
}

// ---------------------------------------------------------------------------
// gpu
// ---------------------------------------------------------------------------

export interface GpuDevice {
  pci_address: string;
  vendor: string;
  model: string;
  pci_id: string;
  iommu_group: number;
  available: boolean;
  assigned_to?: string;
}

export interface GpuAssignment {
  pci_address: string;
  primary: boolean;
}

export interface BindGpuRequest {
  force: boolean;
}

// ---------------------------------------------------------------------------
// pci
// ---------------------------------------------------------------------------

export interface PciDevice {
  pci_address: string;
  pci_id: string;
  vendor: string;
  class: string;
  iommu_group: number;
  available: boolean;
}

export interface PciAssignment {
  pci_address: string;
}

// ---------------------------------------------------------------------------
// pool
// ---------------------------------------------------------------------------

export interface ResourcePool {
  id: ResourceId;
  name: string;
  comment?: string;
  created_at: Timestamp;
  updated_at?: Timestamp;
}

export interface ResourcePoolSummary {
  id: ResourceId;
  name: string;
  comment?: string;
  member_count: number;
  created_at: Timestamp;
}

export type PoolMemberKind = "vm" | "lxc";

export interface PoolMember {
  kind: PoolMemberKind;
  id: ResourceId;
  name: string;
}

export interface ResourcePoolDetail {
  pool: ResourcePool;
  members: PoolMember[];
}

export interface CreateResourcePoolRequest {
  name: string;
  comment?: string;
}

export interface UpdateResourcePoolRequest {
  comment?: string;
}

// ---------------------------------------------------------------------------
// schedule
// ---------------------------------------------------------------------------

export type ScheduleTarget = "vm" | "lxc";

export type PowerScheduleAction = "start" | "shutdown" | "reboot";

export interface PowerSchedule {
  id: ResourceId;
  target_kind: ScheduleTarget;
  target_id: ResourceId;
  action: PowerScheduleAction;
  cron: string;
  enabled: boolean;
  description?: string;
  last_run_at?: Timestamp;
  last_result?: string;
  next_run_at?: Timestamp;
  created_at: Timestamp;
  updated_at?: Timestamp;
}

export interface CreatePowerScheduleRequest {
  target_kind: ScheduleTarget;
  target_id: ResourceId;
  action: PowerScheduleAction;
  cron: string;
  enabled?: boolean;
  description?: string;
}

export interface UpdatePowerScheduleRequest {
  action?: PowerScheduleAction;
  cron?: string;
  enabled?: boolean;
  description?: string;
}

// ---------------------------------------------------------------------------
// snapshot_schedule
// ---------------------------------------------------------------------------

export interface SnapshotSchedule {
  id: ResourceId;
  target_kind: ScheduleTarget;
  target_id: ResourceId;
  cron: string;
  keep: number;
  enabled: boolean;
  description?: string;
  last_run_at?: Timestamp;
  last_result?: string;
  next_run_at?: Timestamp;
  created_at: Timestamp;
  updated_at?: Timestamp;
}

export interface CreateSnapshotScheduleRequest {
  target_kind: ScheduleTarget;
  target_id: ResourceId;
  cron: string;
  keep: number;
  enabled?: boolean;
  description?: string;
}

export interface UpdateSnapshotScheduleRequest {
  cron?: string;
  keep?: number;
  enabled?: boolean;
  description?: string;
}

// ---------------------------------------------------------------------------
// usb
// ---------------------------------------------------------------------------

export interface UsbDevice {
  vendor_id: string;
  product_id: string;
  description: string;
}

export interface UsbAssignment {
  vendor_id: string;
  product_id: string;
}

// ---------------------------------------------------------------------------
// vm
// ---------------------------------------------------------------------------

export type VmState =
  | "running"
  | "stopped"
  | "paused"
  | "transitioning"
  | "error";

export type VmPowerAction =
  | "start"
  | "shutdown"
  | "stop"
  | "reboot"
  | "reset"
  | "pause"
  | "resume";

export type Firmware = "bios" | "uefi";

export type DisplayProtocol = "vnc" | "spice";

export type DiskBus = "virtio" | "scsi" | "sata";

export type NicModel = "virtio" | "e1000" | "rtl8139";

/**
 * An installer/live ISO available on the host that can be attached to a VM as
 * virtual install media. Enumerated by `GET /api/v1/vms/iso-images` from the
 * node's ISO library; a VM's `cdrom` field holds the chosen image's `path`.
 */
export interface IsoImage {
  name: string;
  path: string;
  size_bytes: number;
  storage: string;
}

export interface VmDisk {
  dataset: string;
  size_gib: number;
  bus: DiskBus;
}

export interface VmNic {
  bridge: string;
  vlan?: number;
  mac?: string;
  model: NicModel;
}

export interface VmSummary {
  id: ResourceId;
  name: string;
  state: VmState;
  vcpus: number;
  memory_mib: number;
  template: boolean;
  autostart: boolean;
  tags?: string[];
  pool?: string;
  created_at: Timestamp;
}

export interface Vm {
  id: ResourceId;
  name: string;
  state: VmState;
  vcpus: number;
  memory_mib: number;
  firmware: Firmware;
  display: DisplayProtocol;
  disks: VmDisk[];
  nics: VmNic[];
  gpus?: GpuAssignment[];
  usb_devices?: UsbAssignment[];
  pci_devices?: PciAssignment[];
  cdrom?: string;
  /** Path to a cloud-init NoCloud seed ISO attached as a second CD-ROM, if any. */
  cloud_init_iso?: string;
  description?: string;
  /** Whether the QEMU guest agent channel is enabled for this VM. */
  guest_agent: boolean;
  /** Host-side firewall configuration. Absent when disabled with no rules. */
  firewall?: VmFirewall;
  template: boolean;
  autostart: boolean;
  startup_order?: number;
  tags?: string[];
  pool?: string;
  created_at: Timestamp;
  updated_at?: Timestamp;
}

export interface CreateVmRequest {
  name: string;
  vcpus: number;
  memory_mib: number;
  firmware: Firmware;
  display: DisplayProtocol;
  disks: VmDisk[];
  nics: VmNic[];
  gpus?: GpuAssignment[];
  usb_devices?: UsbAssignment[];
  pci_devices?: PciAssignment[];
  cdrom?: string;
  description?: string;
  start: boolean;
  template: boolean;
  autostart: boolean;
  startup_order?: number;
  /** QEMU guest agent channel. The guest must also run `qemu-guest-agent`. */
  guest_agent?: boolean;
  /** Host-side firewall for the VM's bridge traffic (nftables). */
  firewall?: VmFirewall;
  /** Cloud-init provisioning, attached as a NoCloud seed ISO on a second CD-ROM. */
  cloud_init?: CloudInitRequest;
  tags?: string[];
  pool?: string;
}

export interface UpdateVmRequest {
  name?: string;
  vcpus?: number;
  memory_mib?: number;
  firmware?: Firmware;
  display?: DisplayProtocol;
  disks?: VmDisk[];
  nics?: VmNic[];
  cdrom?: string;
  eject_cdrom?: boolean;
  description?: string;
  /** QEMU guest agent channel. The guest must also run `qemu-guest-agent`. Requires the VM
   * to be stopped. */
  guest_agent?: boolean;
  /** Host-side firewall for the VM's bridge traffic (nftables). Requires the VM
   * to be stopped. */
  firewall?: VmFirewall;
  /** Cloud-init provisioning, attached as a NoCloud seed ISO on a second CD-ROM. Requires the VM
   * to be stopped. */
  cloud_init?: CloudInitRequest;
  template?: boolean;
  autostart?: boolean;
  startup_order?: number;
  tags?: string[];
  pool?: string;
}

export interface VmPowerRequest {
  action: VmPowerAction;
}

/** Response from `POST /api/v1/vms/{id}/power` with extended guest info. */
export interface VmPowerResponse {
  /** The VM after the power action. */
  vm: Vm;
  /** Guest IP addresses reported by the QEMU guest agent, when the agent is
   * enabled and the guest is running. Absent when the agent is not enabled or
   * the guest is not running. */
  guest_ips?: string[];
}

/** Response from `GET /api/v1/vms/{id}/guest-agent` - guest agent status and
 * reported guest info. */
export interface GuestAgentInfo {
  /** Whether the guest agent channel is enabled on this VM. */
  enabled: boolean;
  /** Whether the guest agent is currently connected (guest responded). Only
   * meaningful when `enabled` is true. */
  connected: boolean;
  /** Guest OS info reported by the agent, when connected. */
  guest_os?: string;
  /** Guest IP addresses reported by the agent, when connected. */
  guest_ips?: string[];
}

/** QEMU guest agent integration request / state. */
export interface GuestAgentConfig {
  /** Whether the guest agent channel is enabled for this VM. */
  enabled: boolean;
}

/** Network configuration for cloud-init. */
export interface CloudInitNetwork {
  /** Guest-side interface name (e.g. `eth0`). */
  interface: string;
  /** IPv4 address in CIDR notation (e.g. `192.168.1.10/24`). */
  address: string;
  /** IPv4 gateway. */
  gateway?: string;
  /** Optional DNS servers. */
  dns?: string[];
}

/** Cloud-init/automated provisioning request. When present on create/update, a
 * NoCloud seed ISO is generated and attached to the VM as a second CD-ROM
 * (`sdab`) so the guest can auto-configure hostname, network, authorized SSH
 * keys, and the default user on first boot. */
export interface CloudInitRequest {
  /** Desired hostname pushed to the guest via cloud-init. */
  hostname?: string;
  /** Network config for the guest: interface name, address (CIDR), gateway. */
  network?: CloudInitNetwork;
  /** SSH public keys authorized for the default user. */
  ssh_keys?: string[];
  /** Default user created by cloud-init. When omitted, a platform default
   * (`debian`, `ubuntu`, etc.) is used depending on the guest OS. */
  default_user?: string;
  /** Whether to inject a root password (base64-encoded plaintext). Omitting it
   * means no password is set and SSH-key-only auth is the default. */
  root_password?: string;
}

export type VmFirewallDirection = "in" | "out";

export type VmFirewallAction =
  | "accept"
  | "drop"
  | "accept_all"
  | "drop_all";

/** One per-NIC firewall rule applied on the host (nftables) for the guest's
 * traffic. Rules are evaluated per-bridge in the guest's forward chain. */
export interface VmFirewallRule {
  /** Direction of traffic this rule applies to. */
  direction: VmFirewallDirection;
  /** Action when the rule matches. */
  action: VmFirewallAction;
  /** CIDR the rule matches on (source for inbound, destination for outbound).
   * Required unless the action is `accept_all` / `drop_all` style; advisory
   * when absent. */
  cidr?: string;
  /** Optional human label for the rule (UI-only; not used by the host). */
  description?: string;
}

/** Guest firewall configuration. When `enabled` is true, the host applies an
 * nftables per-VM chain (matched on the VM's NIC MAC addresses) that filters
 * the guest's forwarded traffic. When disabled (the default), the guest is
 * unrestricted on its bridge. */
export interface VmFirewall {
  /** Whether host-side filtering is active for this VM. */
  enabled: boolean;
  /** Ordered rules for the VM. With `enabled=true`, traffic that matches no
   * rule is dropped in both directions (default deny); return traffic for
   * established connections is always allowed. */
  rules?: VmFirewallRule[];
}

export interface ConsoleTicket {
  websocket_path: string;
  ticket: string;
  expires_at: Timestamp;
}

/**
 * A point-in-time snapshot of a VM, taken across every one of the VM's backing
 * ZFS datasets under a single name. Enumerated by
 * `GET /api/v1/vms/{id}/snapshots`; created, rolled back to, and deleted via
 * the sibling endpoints. The snapshot `name` (the ZFS `@tag`) is unique within
 * a VM and identifies it in the path.
 */
export interface VmSnapshot {
  name: string;
  used_bytes: number;
  description?: string;
  created_at: Timestamp;
  /** Capture method: `disk` is a ZFS snapshot, `ram` a full VM memory/disk state save. */
  snapshot_type: VmSnapshotType;
}

/** Snapshot capture type. */
export type VmSnapshotType = "disk" | "ram";

/** Body for `POST /api/v1/vms/{id}/snapshots` - capture a new VM snapshot. */
export interface CreateVmSnapshotRequest {
  name: string;
  description?: string;
  /** Capture method. Defaults to `disk`. */
  snapshot_type?: VmSnapshotType;
}

/** Body for `POST /api/v1/vms/{id}/disks/{index}/resize` - grow a VM disk's
 * backing zvol (and resize the running guest's block device when the VM is up). */
export interface ResizeVmDiskRequest {
  /** New size in GiB. Must be larger than the current size: shrinking a zvol
   * is rejected because it destroys data beyond the new boundary. */
  size_gib: number;
}

export interface MigrateVmDiskRequest {
  disk_index: number;
  target_dataset: string;
}

export interface MigrateLxcRootfsRequest {
  target_dataset: string;
}

/** Body for `POST /api/v1/vms/{id}/usb-devices` - hot-attach a host USB
 * device to a VM by vendor:product id, mirroring the disk hotplug API. */
export interface AttachVmUsbRequest {
  /** USB vendor id, four hex digits. */
  vendor_id: string;
  /** USB product id, four hex digits. */
  product_id: string;
}

/** Body for `POST /api/v1/vms/{id}/pci-devices` - hot-attach a host PCI
 * function to a VM, mirroring the disk hotplug API. */
export interface AttachVmPciRequest {
  /** PCI address of the device to pass through, e.g. `0000:01:00.0`. */
  pci_address: string;
}

/**
 * Body for `POST /api/v1/vms/{id}/clone` - copy an existing VM into a new one.
 * The clone gets a fresh id and freshly-generated NIC MACs; its disks are ZFS
 * clones of the source's disks (taken from a snapshot of the source). Any GPU
 * passthrough and attached install ISO are dropped (they can't be shared). The
 * clone is created stopped.
 */
export interface CloneVmRequest {
  name: string;
  full: boolean;
  description?: string;
}

// ---------------------------------------------------------------------------
// lxc
// ---------------------------------------------------------------------------

export type LxcState =
  | "running"
  | "stopped"
  | "frozen"
  | "transitioning"
  | "error";

export type LxcPowerAction =
  | "start"
  | "stop"
  | "restart"
  | "freeze"
  | "unfreeze";

export interface LxcNetwork {
  bridge: string;
  vlan?: number;
  ip?: string;
}

export interface LxcMount {
  source: string;
  destination: string;
  read_only: boolean;
}

export interface LxcSummary {
  id: ResourceId;
  name: string;
  state: LxcState;
  vcpus: number;
  memory_mib: number;
  tags?: string[];
  pool?: string;
  created_at: Timestamp;
}

export interface Lxc {
  id: ResourceId;
  name: string;
  state: LxcState;
  template: string;
  rootfs_dataset: string;
  vcpus: number;
  memory_mib: number;
  networks: LxcNetwork[];
  mounts?: LxcMount[];
  unprivileged: boolean;
  description?: string;
  tags?: string[];
  pool?: string;
  created_at: Timestamp;
  updated_at?: Timestamp;
}

export interface CreateLxcRequest {
  name: string;
  template: string;
  template_file?: string;
  vcpus: number;
  memory_mib: number;
  rootfs_size_gib: number;
  networks: LxcNetwork[];
  mounts?: LxcMount[];
  unprivileged: boolean;
  description?: string;
  tags?: string[];
  pool?: string;
  start: boolean;
}

export interface UpdateLxcRequest {
  name?: string;
  vcpus?: number;
  memory_mib?: number;
  description?: string;
  tags?: string[];
  pool?: string;
}

export interface LxcPowerRequest {
  action: LxcPowerAction;
}

export interface LxcSnapshot {
  id: ResourceId;
  name: string;
  container_id: ResourceId;
  dataset: string;
  used_bytes: number;
  description?: string;
  created_at: Timestamp;
}

export interface CreateLxcSnapshotRequest {
  name: string;
  description?: string;
}

// ---------------------------------------------------------------------------
// storage
// ---------------------------------------------------------------------------

export type PoolHealth =
  | "online"
  | "degraded"
  | "faulted"
  | "offline"
  | "unavail";

export type DatasetKind = "filesystem" | "volume";

export interface Pool {
  name: string;
  health: PoolHealth;
  size_bytes: number;
  allocated_bytes: number;
  free_bytes: number;
  fragmentation_pct: number;
}

export interface RawDisk {
  path: string;
  model: string;
  serial?: string;
  size_bytes: number;
  rotational: boolean;
  in_use: boolean;
}

export interface SmartReport {
  path: string;
  supported: boolean;
  passed?: boolean;
  health?: string;
  temperature_c?: number;
  power_on_hours?: number;
  checked_at: Timestamp;
}

export type PoolLayout = "stripe" | "mirror" | "raidz1" | "raidz2" | "raidz3";

export interface CreatePoolRequest {
  name: string;
  layout: PoolLayout;
  devices: string[];
  force: boolean;
}

export interface WipeDiskRequest {
  path: string;
  confirm: string;
}

export interface Dataset {
  id: ResourceId;
  name: string;
  kind: DatasetKind;
  used_bytes: number;
  available_bytes: number;
  mountpoint?: string;
  compression: string;
  created_at: Timestamp;
}

export interface Snapshot {
  id: ResourceId;
  name: string;
  dataset: string;
  used_bytes: number;
  created_at: Timestamp;
}

export interface CreateDatasetRequest {
  name: string;
  kind: DatasetKind;
  size_gib?: number;
  compression?: string;
}

export interface CreateSnapshotRequest {
  name: string;
  recursive: boolean;
}

export interface CloneSnapshotRequest {
  target: string;
}

// ---------------------------------------------------------------------------
// storage_file
// ---------------------------------------------------------------------------

export type StorageFileKind = "iso" | "ct_template" | "disk_image";

export interface StorageFile {
  name: string;
  path: string;
  size_bytes: number;
  kind: StorageFileKind;
}

export interface ImportDiskImageRequest {
  image_name: string;
  dataset: string;
  size_gib?: number;
}

export interface ImportDiskImageResponse {
  dataset: string;
  size_gib: number;
}

export interface FetchDiskImageRequest {
  url: string;
  name?: string;
}

export type DiskImageFetchState = "downloading" | "completed" | "failed";

export interface DiskImageFetch {
  id: ResourceId;
  url: string;
  name: string;
  state: DiskImageFetchState;
  bytes_downloaded: number;
  total_bytes?: number;
  error?: string;
  started_at: Timestamp;
  finished_at?: Timestamp;
}

// ---------------------------------------------------------------------------
// share
// ---------------------------------------------------------------------------

export type ShareType = "nfs" | "cifs";

export type ShareState = "connected" | "disconnected" | "error";

/** A configured network share. */
export interface NetworkShare {
  id: ResourceId;
  name: string;
  share_type: ShareType;
  server: string;
  export_path: string;
  mount_point: string;
  state: ShareState;
  read_only: boolean;
  username?: string;
  options?: string;
  last_error?: string;
  created_at: Timestamp;
}

/** Body for `POST /api/v1/storage/shares` - add and mount a network share. */
export interface CreateShareRequest {
  name: string;
  share_type: ShareType;
  server: string;
  export_path: string;
  options?: string;
  username?: string;
  password?: string;
  domain?: string;
}

// ---------------------------------------------------------------------------
// network
// ---------------------------------------------------------------------------

export type LinkState = "up" | "down" | "unknown";

export interface Bridge {
  id: ResourceId;
  name: string;
  state: LinkState;
  ports: string[];
  vlan_aware: boolean;
  address?: string;
  mtu: number;
  created_at: Timestamp;
}

export interface Vlan {
  id: ResourceId;
  bridge: string;
  tag: number;
  name?: string;
}

export interface CreateBridgeRequest {
  name: string;
  ports: string[];
  vlan_aware: boolean;
  address?: string;
  mtu?: number;
}

export interface CreateVlanRequest {
  bridge: string;
  tag: number;
  name?: string;
}

// ---------------------------------------------------------------------------
// notification
// ---------------------------------------------------------------------------

export type NotificationChannelKind = "email" | "webhook";

export type NotificationEvent =
  | "backup_succeeded"
  | "backup_failed"
  | "snapshot_failed"
  | "power_action_failed"
  | "threshold_breached"
  | "test";

export interface EmailSettings {
  smtp_host: string;
  smtp_port: number;
  smtp_username?: string;
  from_address: string;
  to_addresses: string[];
  starttls: boolean;
}

export interface WebhookSettings {
  url: string;
}

export interface NotificationChannel {
  id: ResourceId;
  name: string;
  kind: NotificationChannelKind;
  enabled: boolean;
  events: NotificationEvent[];
  email?: EmailSettings;
  webhook?: WebhookSettings;
  has_secret: boolean;
  created_at: Timestamp;
  updated_at?: Timestamp;
}

export interface CreateNotificationChannelRequest {
  name: string;
  kind: NotificationChannelKind;
  enabled?: boolean;
  events: NotificationEvent[];
  email?: EmailSettings;
  webhook?: WebhookSettings;
  secret?: string;
}

export interface UpdateNotificationChannelRequest {
  name?: string;
  enabled?: boolean;
  events?: NotificationEvent[];
  email?: EmailSettings;
  webhook?: WebhookSettings;
  secret?: string;
}

export type AlertMetric =
  | "cpu_pct"
  | "memory_pct"
  | "disk_read_mib_s"
  | "disk_write_mib_s"
  | "net_rx_mib_s"
  | "net_tx_mib_s"
  | "pool_used_pct";

export type AlertScope = "node" | "vm" | "lxc";

export interface AlertRule {
  id: ResourceId;
  name: string;
  enabled: boolean;
  scope: AlertScope;
  guest_id?: ResourceId;
  metric: AlertMetric;
  threshold: number;
  sustain_ticks: number;
  cooldown_secs: number;
  created_at: Timestamp;
  updated_at?: Timestamp;
}

export interface CreateAlertRuleRequest {
  name: string;
  enabled?: boolean;
  scope: AlertScope;
  guest_id?: ResourceId;
  metric: AlertMetric;
  threshold: number;
  sustain_ticks?: number;
  cooldown_secs?: number;
}

export interface UpdateAlertRuleRequest {
  name?: string;
  enabled?: boolean;
  guest_id?: ResourceId | null;
  metric?: AlertMetric;
  threshold?: number;
  sustain_ticks?: number;
  cooldown_secs?: number;
}

// ---------------------------------------------------------------------------
// metrics
// ---------------------------------------------------------------------------

export type MetricsScope = "node" | "vm" | "lxc";

export interface NodeMetrics {
  timestamp: Timestamp;
  cpu_pct: number;
  cpu_count: number;
  load_average: [number, number, number];
  memory_total_bytes: number;
  memory_used_bytes: number;
  swap_total_bytes: number;
  swap_used_bytes: number;
  disk_read_bps: number;
  disk_write_bps: number;
  net_rx_bps: number;
  net_tx_bps: number;
  uptime_seconds: number;
}

export interface GuestMetrics {
  id: ResourceId;
  timestamp: Timestamp;
  cpu_pct: number;
  memory_used_bytes: number;
  memory_max_bytes: number;
  disk_read_bps: number;
  disk_write_bps: number;
  net_rx_bps: number;
  net_tx_bps: number;
}

export interface MetricsEvent {
  scope: MetricsScope;
  node?: NodeMetrics;
  guest?: GuestMetrics;
}

export interface GuestMetricsSample {
  scope: MetricsScope;
  metrics: GuestMetrics;
}

// ---------------------------------------------------------------------------
// broker
// ---------------------------------------------------------------------------

/** The mode used for a subsystem in the current deployment. */
export type BrokerMode = "direct" | "delegated" | "local";

/** Where a subsystem's host action currently runs. */
export type HostExecution = "api" | "broker" | "none";

/** One subsystem's current security posture relative to the planned broker split. */
export interface BrokerSubsystem {
  /** Stable subsystem name, e.g. `kvm`, `zfs`, `lxc`, `gpu`, `network`, `share`, `backup`. */
  subsystem: string;
  /** Current execution mode. */
  mode: BrokerMode;
  /** Where the host action currently runs. */
  execution: HostExecution;
  /** Whether this subsystem must move behind the broker before the control plane is considered hardened. */
  broker_required: boolean;
  /** Human-readable summary of the residual root-equivalent surface for this subsystem. */
  residual_surface?: string;
  /** Specific host actions currently performed directly by the API process.
   * Absent when there are none. */
  current_actions?: string[];
}

/** A snapshot of the current broker split posture for the whole platform. */
export interface BrokerSplitInventory {
  /** When the inventory was generated. */
  generated_at: Timestamp;
  /** Programmatic marker that the backend is still the acting process for the privileged stack. */
  current_execution: HostExecution;
  /** Per-subsystem posture. */
  subsystems: BrokerSubsystem[];
  /** Whether any subsystem still requires the broker split. */
  broker_split_incomplete: boolean;
  /** Explicit note that the current inventory is informational until the broker exists. */
  note?: string;
}
