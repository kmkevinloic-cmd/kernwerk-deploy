import { gql } from '@apollo/client';

// ── Fragments ────────────────────────────────────────────────────────────────

export const DEVICE_FIELDS = gql`
  fragment DeviceFields on Device {
    id name hardwareType serial description tags
    status currentVersion lastHeartbeatAt lastSeenIp
    createdAt updatedAt
  }
`;

export const DEPLOYMENT_FIELDS = gql`
  fragment DeploymentFields on Deployment {
    id name strategy status rolloutPct notes
    createdAt startedAt completedAt
    artifact { id name version hardwareType }
    group { id name }
    createdBy { id name }
    progress { total pending inProgress succeeded failed skipped }
  }
`;

// ── Auth ─────────────────────────────────────────────────────────────────────

export const LOGIN = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      token
      user { id email name }
    }
  }
`;

export const REGISTER = gql`
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      token
      user { id email name }
    }
  }
`;

// ── Dashboard ────────────────────────────────────────────────────────────────

export const TEAM_OVERVIEW = gql`
  query TeamOverview {
    myTeam {
      id name slug
      stats {
        totalDevices onlineDevices offlineDevices
        activeDeployments failedDeployments totalArtifacts
      }
      deployments(limit: 5) {
        ...DeploymentFields
      }
    }
  }
  ${DEPLOYMENT_FIELDS}
`;

// ── Devices ──────────────────────────────────────────────────────────────────

export const DEVICES_LIST = gql`
  query DevicesList($hardwareType: HardwareType, $status: DeviceStatus) {
    devices(hardwareType: $hardwareType, status: $status) {
      ...DeviceFields
      groups { id name }
    }
  }
  ${DEVICE_FIELDS}
`;

export const DEVICE_DETAIL = gql`
  query DeviceDetail($id: ID!) {
    device(id: $id) {
      ...DeviceFields
      groups { id name }
      recentEvents(limit: 30) {
        id type message metadata createdAt
      }
    }
  }
  ${DEVICE_FIELDS}
`;

export const CREATE_DEVICE = gql`
  mutation CreateDevice($input: CreateDeviceInput!) {
    createDevice(input: $input) { ...DeviceFields }
  }
  ${DEVICE_FIELDS}
`;

export const DELETE_DEVICE = gql`
  mutation DeleteDevice($id: ID!) {
    deleteDevice(id: $id)
  }
`;

export const DEVICE_HEARTBEAT = gql`
  mutation DeviceHeartbeat($input: HeartbeatInput!) {
    deviceHeartbeat(input: $input) { ...DeviceFields }
  }
  ${DEVICE_FIELDS}
`;

// ── Groups ───────────────────────────────────────────────────────────────────

export const DEVICE_GROUPS = gql`
  query DeviceGroups {
    deviceGroups {
      id name description deviceCount createdAt
      devices { id name hardwareType status currentVersion }
    }
  }
`;

export const CREATE_GROUP = gql`
  mutation CreateDeviceGroup($input: CreateDeviceGroupInput!) {
    createDeviceGroup(input: $input) { id name description deviceCount }
  }
`;

// ── Artifacts ────────────────────────────────────────────────────────────────

export const ARTIFACTS_LIST = gql`
  query ArtifactsList($hardwareType: HardwareType) {
    artifacts(hardwareType: $hardwareType) {
      id name version hardwareType description sizeBytes sha256 createdAt
      uploadedBy { id name }
    }
  }
`;

// ── Deployments ──────────────────────────────────────────────────────────────

export const DEPLOYMENTS_LIST = gql`
  query DeploymentsList($status: DeploymentStatus, $limit: Int, $offset: Int) {
    deployments(status: $status, limit: $limit, offset: $offset) {
      ...DeploymentFields
    }
  }
  ${DEPLOYMENT_FIELDS}
`;

export const DEPLOYMENT_DETAIL = gql`
  query DeploymentDetail($id: ID!) {
    deployment(id: $id) {
      ...DeploymentFields
      targets {
        id status startedAt completedAt errorMessage
        device { id name hardwareType currentVersion status }
      }
      approvals {
        id decision comment decidedAt
        decidedBy { id name }
      }
      events { id type message metadata createdAt }
    }
  }
  ${DEPLOYMENT_FIELDS}
`;

export const CREATE_DEPLOYMENT = gql`
  mutation CreateDeployment($input: CreateDeploymentInput!) {
    createDeployment(input: $input) { ...DeploymentFields }
  }
  ${DEPLOYMENT_FIELDS}
`;

export const APPROVE_DEPLOYMENT = gql`
  mutation ApproveDeployment($id: ID!, $comment: String) {
    approveDeployment(id: $id, comment: $comment) { id status }
  }
`;

export const REJECT_DEPLOYMENT = gql`
  mutation RejectDeployment($id: ID!, $comment: String!) {
    rejectDeployment(id: $id, comment: $comment) { id status }
  }
`;

export const CANCEL_DEPLOYMENT = gql`
  mutation CancelDeployment($id: ID!) {
    cancelDeployment(id: $id) { id status }
  }
`;

export const ROLLBACK_DEPLOYMENT = gql`
  mutation RollbackDeployment($id: ID!) {
    rollbackDeployment(id: $id) { id status }
  }
`;
