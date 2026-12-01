import { gql } from 'graphql-tag';

export const typeDefs = gql`
  scalar DateTime
  scalar JSON

  # ── Enums ──────────────────────────────────────────────────────────────────

  enum HardwareType {
    JETSON_ORIN_NX
    JETSON_NANO
    STM32
    FPGA_XILINX
    FPGA_INTEL
    RASPBERRY_PI
    CUSTOM_MCU
    GENERIC_LINUX
  }

  enum DeviceStatus {
    ONLINE
    OFFLINE
    DEPLOYING
    ERROR
    UNKNOWN
  }

  enum DeployStrategy {
    ALL_AT_ONCE
    STAGED
    ONE_BY_ONE
  }

  enum DeploymentStatus {
    PENDING
    AWAITING_APPROVAL
    IN_PROGRESS
    COMPLETED
    PARTIALLY_COMPLETED
    FAILED
    ROLLED_BACK
    CANCELLED
  }

  enum DeploymentTargetStatus {
    PENDING
    IN_PROGRESS
    SUCCESS
    FAILED
    SKIPPED
    ROLLED_BACK
  }

  enum TeamRole {
    OWNER
    ADMIN
    MEMBER
    VIEWER
  }

  # ── Types ───────────────────────────────────────────────────────────────────

  type User {
    id: ID!
    email: String!
    name: String!
    createdAt: DateTime!
  }

  type Team {
    id: ID!
    name: String!
    slug: String!
    createdAt: DateTime!
    members: [TeamMember!]!
    devices: [Device!]!
    groups: [DeviceGroup!]!
    artifacts: [Artifact!]!
    deployments(limit: Int, offset: Int): [Deployment!]!
    stats: TeamStats!
  }

  type TeamMember {
    id: ID!
    role: TeamRole!
    joinedAt: DateTime!
    user: User!
  }

  type TeamStats {
    totalDevices: Int!
    onlineDevices: Int!
    offlineDevices: Int!
    activeDeployments: Int!
    failedDeployments: Int!
    totalArtifacts: Int!
  }

  type Device {
    id: ID!
    name: String!
    hardwareType: HardwareType!
    serial: String
    description: String
    tags: [String!]!
    status: DeviceStatus!
    currentVersion: String
    lastHeartbeatAt: DateTime
    lastSeenIp: String
    createdAt: DateTime!
    updatedAt: DateTime!
    groups: [DeviceGroup!]!
    recentEvents(limit: Int): [DeviceEvent!]!
  }

  type DeviceGroup {
    id: ID!
    name: String!
    description: String
    createdAt: DateTime!
    devices: [Device!]!
    deviceCount: Int!
  }

  type Artifact {
    id: ID!
    name: String!
    version: String!
    hardwareType: HardwareType!
    description: String
    sizeBytes: Int!
    sha256: String!
    createdAt: DateTime!
    uploadedBy: User!
  }

  type Deployment {
    id: ID!
    name: String!
    strategy: DeployStrategy!
    status: DeploymentStatus!
    rolloutPct: Int!
    notes: String
    createdAt: DateTime!
    startedAt: DateTime
    completedAt: DateTime
    artifact: Artifact!
    group: DeviceGroup
    targets: [DeploymentTarget!]!
    approvals: [DeploymentApproval!]!
    events: [DeploymentEvent!]!
    createdBy: User!
    progress: DeploymentProgress!
  }

  type DeploymentProgress {
    total: Int!
    pending: Int!
    inProgress: Int!
    succeeded: Int!
    failed: Int!
    skipped: Int!
  }

  type DeploymentTarget {
    id: ID!
    status: DeploymentTargetStatus!
    startedAt: DateTime
    completedAt: DateTime
    errorMessage: String
    device: Device!
  }

  type DeploymentApproval {
    id: ID!
    decision: String!
    comment: String
    decidedAt: DateTime!
    decidedBy: User!
  }

  type DeviceEvent {
    id: ID!
    type: String!
    message: String!
    metadata: JSON
    createdAt: DateTime!
  }

  type DeploymentEvent {
    id: ID!
    type: String!
    message: String!
    metadata: JSON
    createdAt: DateTime!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  # ── Inputs ──────────────────────────────────────────────────────────────────

  input RegisterInput {
    name: String!
    email: String!
    password: String!
    teamName: String!
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input CreateDeviceInput {
    name: String!
    hardwareType: HardwareType!
    serial: String
    description: String
    tags: [String!]
  }

  input UpdateDeviceInput {
    name: String
    description: String
    tags: [String!]
  }

  input CreateDeviceGroupInput {
    name: String!
    description: String
    deviceIds: [ID!]
  }

  input CreateDeploymentInput {
    name: String!
    artifactId: ID!
    groupId: ID
    deviceIds: [ID!]
    strategy: DeployStrategy
    rolloutPct: Int
    requiresApproval: Boolean
    notes: String
  }

  input HeartbeatInput {
    deviceId: ID!
    currentVersion: String!
    ip: String
  }

  # ── Queries ─────────────────────────────────────────────────────────────────

  type Query {
    me: User
    myTeam: Team

    devices(hardwareType: HardwareType, status: DeviceStatus): [Device!]!
    device(id: ID!): Device

    deviceGroups: [DeviceGroup!]!
    deviceGroup(id: ID!): DeviceGroup

    artifacts(hardwareType: HardwareType): [Artifact!]!
    artifact(id: ID!): Artifact

    deployments(status: DeploymentStatus, limit: Int, offset: Int): [Deployment!]!
    deployment(id: ID!): Deployment
  }

  # ── Mutations ───────────────────────────────────────────────────────────────

  type Mutation {
    # Auth
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!

    # Devices
    createDevice(input: CreateDeviceInput!): Device!
    updateDevice(id: ID!, input: UpdateDeviceInput!): Device!
    deleteDevice(id: ID!): Boolean!
    deviceHeartbeat(input: HeartbeatInput!): Device!

    # Groups
    createDeviceGroup(input: CreateDeviceGroupInput!): DeviceGroup!
    addDevicesToGroup(groupId: ID!, deviceIds: [ID!]!): DeviceGroup!
    removeDevicesFromGroup(groupId: ID!, deviceIds: [ID!]!): DeviceGroup!
    deleteDeviceGroup(id: ID!): Boolean!

    # Deployments
    createDeployment(input: CreateDeploymentInput!): Deployment!
    approveDeployment(id: ID!, comment: String): Deployment!
    rejectDeployment(id: ID!, comment: String!): Deployment!
    cancelDeployment(id: ID!): Deployment!
    rollbackDeployment(id: ID!): Deployment!

    # Device reporting (called by devices themselves)
    reportDeployResult(
      deploymentId: ID!
      deviceId: ID!
      success: Boolean!
      errorMessage: String
    ): DeploymentTarget!
  }

  # ── Subscriptions ───────────────────────────────────────────────────────────

  type Subscription {
    deploymentUpdated(deploymentId: ID!): Deployment!
    deviceStatusChanged(teamId: ID!): Device!
  }
`;
