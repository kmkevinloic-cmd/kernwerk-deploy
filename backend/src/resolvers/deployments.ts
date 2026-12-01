import { prisma } from '../db/client.js';
import { GraphQLError } from 'graphql';
import type { Context } from '../middleware/context.js';

export const deploymentResolvers = {
  Query: {
    deployments: async (_: unknown, args: {
      status?: string; limit?: number; offset?: number
    }, ctx: Context) => {
      ctx.requireAuth();
      return prisma.deployment.findMany({
        where: {
          teamId: ctx.teamId!,
          ...(args.status && { status: args.status as any }),
        },
        orderBy: { createdAt: 'desc' },
        take: args.limit ?? 50,
        skip: args.offset ?? 0,
      });
    },

    deployment: async (_: unknown, { id }: { id: string }, ctx: Context) => {
      ctx.requireAuth();
      const d = await prisma.deployment.findFirst({ where: { id, teamId: ctx.teamId! } });
      if (!d) throw new GraphQLError('Deployment not found', { extensions: { code: 'NOT_FOUND' } });
      return d;
    },
  },

  Mutation: {
    createDeployment: async (_: unknown, { input }: {
      input: {
        name: string;
        artifactId: string;
        groupId?: string;
        deviceIds?: string[];
        strategy?: string;
        rolloutPct?: number;
        requiresApproval?: boolean;
        notes?: string;
      }
    }, ctx: Context) => {
      ctx.requireAuth();

      // Resolve target devices
      let targetDeviceIds: string[] = [];
      if (input.groupId) {
        const members = await prisma.deviceGroupMember.findMany({ where: { groupId: input.groupId } });
        targetDeviceIds = members.map(m => m.deviceId);
      } else if (input.deviceIds?.length) {
        targetDeviceIds = input.deviceIds;
      }

      if (targetDeviceIds.length === 0) {
        throw new GraphQLError('Deployment must target at least one device', { extensions: { code: 'BAD_USER_INPUT' } });
      }

      const strategy = (input.strategy ?? 'ALL_AT_ONCE') as any;
      const requiresApproval = input.requiresApproval ?? false;

      const deployment = await prisma.deployment.create({
        data: {
          name: input.name,
          artifactId: input.artifactId,
          groupId: input.groupId ?? null,
          teamId: ctx.teamId!,
          createdById: ctx.userId!,
          strategy,
          rolloutPct: input.rolloutPct ?? 100,
          notes: input.notes,
          status: requiresApproval ? 'AWAITING_APPROVAL' : 'PENDING',
          targets: {
            create: targetDeviceIds.map(deviceId => ({ deviceId })),
          },
          events: {
            create: {
              type: 'CREATED',
              message: `Deployment created targeting ${targetDeviceIds.length} device(s)`,
              metadata: { targetCount: targetDeviceIds.length, requiresApproval },
            },
          },
        },
      });

      // Mark target devices as DEPLOYING immediately if no approval needed
      if (!requiresApproval) {
        await startDeployment(deployment.id, ctx.userId!);
      }

      return deployment;
    },

    approveDeployment: async (_: unknown, { id, comment }: { id: string; comment?: string }, ctx: Context) => {
      ctx.requireAuth();
      const deployment = await prisma.deployment.findFirst({ where: { id, teamId: ctx.teamId! } });
      if (!deployment) throw new GraphQLError('Deployment not found', { extensions: { code: 'NOT_FOUND' } });
      if (deployment.status !== 'AWAITING_APPROVAL') {
        throw new GraphQLError('Deployment is not awaiting approval', { extensions: { code: 'BAD_USER_INPUT' } });
      }

      await prisma.deploymentApproval.create({
        data: { deploymentId: id, decidedById: ctx.userId!, decision: 'APPROVED', comment },
      });

      await startDeployment(id, ctx.userId!);
      return prisma.deployment.findUniqueOrThrow({ where: { id } });
    },

    rejectDeployment: async (_: unknown, { id, comment }: { id: string; comment: string }, ctx: Context) => {
      ctx.requireAuth();
      const deployment = await prisma.deployment.findFirst({ where: { id, teamId: ctx.teamId! } });
      if (!deployment) throw new GraphQLError('Deployment not found', { extensions: { code: 'NOT_FOUND' } });

      await prisma.deploymentApproval.create({
        data: { deploymentId: id, decidedById: ctx.userId!, decision: 'REJECTED', comment },
      });

      return prisma.deployment.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          events: { create: { type: 'REJECTED', message: `Rejected: ${comment}` } },
        },
      });
    },

    cancelDeployment: async (_: unknown, { id }: { id: string }, ctx: Context) => {
      ctx.requireAuth();
      const deployment = await prisma.deployment.findFirst({ where: { id, teamId: ctx.teamId! } });
      if (!deployment) throw new GraphQLError('Deployment not found', { extensions: { code: 'NOT_FOUND' } });
      if (['COMPLETED', 'FAILED', 'ROLLED_BACK', 'CANCELLED'].includes(deployment.status)) {
        throw new GraphQLError('Cannot cancel a finished deployment', { extensions: { code: 'BAD_USER_INPUT' } });
      }

      return prisma.deployment.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          completedAt: new Date(),
          events: { create: { type: 'CANCELLED', message: 'Deployment cancelled by user' } },
        },
      });
    },

    rollbackDeployment: async (_: unknown, { id }: { id: string }, ctx: Context) => {
      ctx.requireAuth();
      const deployment = await prisma.deployment.findFirst({
        where: { id, teamId: ctx.teamId! },
        include: { targets: { include: { device: true } }, artifact: true },
      });
      if (!deployment) throw new GraphQLError('Deployment not found', { extensions: { code: 'NOT_FOUND' } });

      // Mark all targets as rolled back
      await prisma.deploymentTarget.updateMany({
        where: { deploymentId: id },
        data: { status: 'ROLLED_BACK' },
      });

      // Reset affected devices to previous version (unknown — they'd need to report back)
      const deviceIds = deployment.targets.map(t => t.deviceId);
      await prisma.device.updateMany({
        where: { id: { in: deviceIds } },
        data: { status: 'UNKNOWN', currentVersion: undefined },
      });

      return prisma.deployment.update({
        where: { id },
        data: {
          status: 'ROLLED_BACK',
          completedAt: new Date(),
          events: {
            create: {
              type: 'ROLLBACK_COMPLETED',
              message: `Rollback initiated for ${deviceIds.length} device(s)`,
            },
          },
        },
      });
    },
  },

  Deployment: {
    artifact: (d: { artifactId: string }) =>
      prisma.artifact.findUniqueOrThrow({ where: { id: d.artifactId } }),

    group: (d: { groupId: string | null }) =>
      d.groupId ? prisma.deviceGroup.findUnique({ where: { id: d.groupId } }) : null,

    createdBy: (d: { createdById: string }) =>
      prisma.user.findUniqueOrThrow({ where: { id: d.createdById } }),

    targets: (d: { id: string }) =>
      prisma.deploymentTarget.findMany({
        where: { deploymentId: d.id },
        orderBy: { device: { name: 'asc' } },
        include: { device: true },
      }),

    approvals: (d: { id: string }) =>
      prisma.deploymentApproval.findMany({
        where: { deploymentId: d.id },
        orderBy: { decidedAt: 'desc' },
      }),

    events: (d: { id: string }) =>
      prisma.deploymentEvent.findMany({
        where: { deploymentId: d.id },
        orderBy: { createdAt: 'asc' },
      }),

    progress: async (d: { id: string }) => {
      const targets = await prisma.deploymentTarget.findMany({ where: { deploymentId: d.id } });
      return {
        total: targets.length,
        pending: targets.filter(t => t.status === 'PENDING').length,
        inProgress: targets.filter(t => t.status === 'IN_PROGRESS').length,
        succeeded: targets.filter(t => t.status === 'SUCCESS').length,
        failed: targets.filter(t => t.status === 'FAILED').length,
        skipped: targets.filter(t => t.status === 'SKIPPED').length,
      };
    },
  },

  DeploymentTarget: {
    device: (t: { deviceId: string }) =>
      prisma.device.findUniqueOrThrow({ where: { id: t.deviceId } }),
  },

  DeploymentApproval: {
    decidedBy: (a: { decidedById: string }) =>
      prisma.user.findUniqueOrThrow({ where: { id: a.decidedById } }),
  },
};

async function startDeployment(deploymentId: string, userId: string) {
  await prisma.deployment.update({
    where: { id: deploymentId },
    data: {
      status: 'IN_PROGRESS',
      startedAt: new Date(),
      events: {
        create: {
          type: 'STARTED',
          message: 'Deployment started — pushing to target devices',
        },
      },
    },
  });

  // Mark all target devices as DEPLOYING
  const targets = await prisma.deploymentTarget.findMany({ where: { deploymentId } });
  await prisma.device.updateMany({
    where: { id: { in: targets.map(t => t.deviceId) } },
    data: { status: 'DEPLOYING' },
  });

  // Mark each target as IN_PROGRESS
  await prisma.deploymentTarget.updateMany({
    where: { deploymentId },
    data: { status: 'IN_PROGRESS', startedAt: new Date() },
  });
}
