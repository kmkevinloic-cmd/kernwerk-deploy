import { prisma } from '../db/client.js';
import { GraphQLError } from 'graphql';
import type { Context } from '../middleware/context.js';

export const deviceResolvers = {
  Query: {
    devices: async (_: unknown, args: { hardwareType?: string; status?: string }, ctx: Context) => {
      ctx.requireAuth();
      return prisma.device.findMany({
        where: {
          teamId: ctx.teamId!,
          ...(args.hardwareType && { hardwareType: args.hardwareType as any }),
          ...(args.status && { status: args.status as any }),
        },
        orderBy: { name: 'asc' },
      });
    },

    device: async (_: unknown, { id }: { id: string }, ctx: Context) => {
      ctx.requireAuth();
      const device = await prisma.device.findFirst({ where: { id, teamId: ctx.teamId! } });
      if (!device) throw new GraphQLError('Device not found', { extensions: { code: 'NOT_FOUND' } });
      return device;
    },

    deviceGroups: async (_: unknown, _args: unknown, ctx: Context) => {
      ctx.requireAuth();
      return prisma.deviceGroup.findMany({
        where: { teamId: ctx.teamId! },
        orderBy: { name: 'asc' },
      });
    },

    deviceGroup: async (_: unknown, { id }: { id: string }, ctx: Context) => {
      ctx.requireAuth();
      const group = await prisma.deviceGroup.findFirst({ where: { id, teamId: ctx.teamId! } });
      if (!group) throw new GraphQLError('Group not found', { extensions: { code: 'NOT_FOUND' } });
      return group;
    },
  },

  Mutation: {
    createDevice: async (_: unknown, { input }: { input: any }, ctx: Context) => {
      ctx.requireAuth();
      return prisma.device.create({
        data: { ...input, teamId: ctx.teamId!, tags: input.tags ?? [] },
      });
    },

    updateDevice: async (_: unknown, { id, input }: { id: string; input: any }, ctx: Context) => {
      ctx.requireAuth();
      await ctx.requireDeviceOwnership(id);
      return prisma.device.update({ where: { id }, data: input });
    },

    deleteDevice: async (_: unknown, { id }: { id: string }, ctx: Context) => {
      ctx.requireAuth();
      await ctx.requireDeviceOwnership(id);
      await prisma.device.delete({ where: { id } });
      return true;
    },

    deviceHeartbeat: async (_: unknown, { input }: {
      input: { deviceId: string; currentVersion: string; ip?: string }
    }, ctx: Context) => {
      // Heartbeats can be sent with a device API key (future) or authenticated user
      ctx.requireAuth();
      const device = await prisma.device.update({
        where: { id: input.deviceId },
        data: {
          status: 'ONLINE',
          currentVersion: input.currentVersion,
          lastHeartbeatAt: new Date(),
          lastSeenIp: input.ip ?? null,
          events: {
            create: {
              type: 'HEARTBEAT',
              message: `Heartbeat received — version ${input.currentVersion}`,
              metadata: { ip: input.ip, version: input.currentVersion },
            },
          },
        },
      });
      return device;
    },

    createDeviceGroup: async (_: unknown, { input }: {
      input: { name: string; description?: string; deviceIds?: string[] }
    }, ctx: Context) => {
      ctx.requireAuth();
      return prisma.deviceGroup.create({
        data: {
          name: input.name,
          description: input.description,
          teamId: ctx.teamId!,
          members: input.deviceIds?.length
            ? { create: input.deviceIds.map(deviceId => ({ deviceId })) }
            : undefined,
        },
      });
    },

    addDevicesToGroup: async (_: unknown, { groupId, deviceIds }: {
      groupId: string; deviceIds: string[]
    }, ctx: Context) => {
      ctx.requireAuth();
      await prisma.deviceGroupMember.createMany({
        data: deviceIds.map(deviceId => ({ groupId, deviceId })),
        skipDuplicates: true,
      });
      return prisma.deviceGroup.findUniqueOrThrow({ where: { id: groupId } });
    },

    removeDevicesFromGroup: async (_: unknown, { groupId, deviceIds }: {
      groupId: string; deviceIds: string[]
    }, ctx: Context) => {
      ctx.requireAuth();
      await prisma.deviceGroupMember.deleteMany({
        where: { groupId, deviceId: { in: deviceIds } },
      });
      return prisma.deviceGroup.findUniqueOrThrow({ where: { id: groupId } });
    },

    deleteDeviceGroup: async (_: unknown, { id }: { id: string }, ctx: Context) => {
      ctx.requireAuth();
      await prisma.deviceGroup.deleteMany({ where: { id, teamId: ctx.teamId! } });
      return true;
    },

    reportDeployResult: async (_: unknown, { deploymentId, deviceId, success, errorMessage }: {
      deploymentId: string; deviceId: string; success: boolean; errorMessage?: string
    }, ctx: Context) => {
      ctx.requireAuth();
      const target = await prisma.deploymentTarget.update({
        where: { deploymentId_deviceId: { deploymentId, deviceId } },
        data: {
          status: success ? 'SUCCESS' : 'FAILED',
          completedAt: new Date(),
          errorMessage: errorMessage ?? null,
        },
      });

      // Update device current version on success
      if (success) {
        const deployment = await prisma.deployment.findUniqueOrThrow({
          where: { id: deploymentId },
          include: { artifact: true },
        });
        await prisma.device.update({
          where: { id: deviceId },
          data: {
            currentVersion: deployment.artifact.version,
            status: 'ONLINE',
            events: {
              create: {
                type: 'DEPLOY_SUCCESS',
                message: `Deployed to version ${deployment.artifact.version}`,
                metadata: { deploymentId, artifactId: deployment.artifactId },
              },
            },
          },
        });
      } else {
        await prisma.device.update({
          where: { id: deviceId },
          data: {
            status: 'ERROR',
            events: {
              create: {
                type: 'DEPLOY_FAILURE',
                message: errorMessage ?? 'Deployment failed',
                metadata: { deploymentId },
              },
            },
          },
        });
      }

      // Check if all targets are done and update deployment status
      await updateDeploymentCompletionStatus(deploymentId);

      return target;
    },
  },

  Device: {
    groups: (device: { id: string }) =>
      prisma.deviceGroup.findMany({
        where: { members: { some: { deviceId: device.id } } },
      }),

    recentEvents: (device: { id: string }, { limit = 20 }: { limit?: number }) =>
      prisma.deviceEvent.findMany({
        where: { deviceId: device.id },
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
  },

  DeviceGroup: {
    devices: (group: { id: string }) =>
      prisma.device.findMany({
        where: { groups: { some: { groupId: group.id } } },
        orderBy: { name: 'asc' },
      }),

    deviceCount: async (group: { id: string }) => {
      return prisma.deviceGroupMember.count({ where: { groupId: group.id } });
    },
  },
};

async function updateDeploymentCompletionStatus(deploymentId: string) {
  const targets = await prisma.deploymentTarget.findMany({ where: { deploymentId } });
  const done = targets.every(t => ['SUCCESS', 'FAILED', 'SKIPPED', 'ROLLED_BACK'].includes(t.status));
  if (!done) return;

  const anyFailed = targets.some(t => t.status === 'FAILED');
  const allSucceeded = targets.every(t => t.status === 'SUCCESS');

  await prisma.deployment.update({
    where: { id: deploymentId },
    data: {
      status: allSucceeded ? 'COMPLETED' : anyFailed ? 'PARTIALLY_COMPLETED' : 'COMPLETED',
      completedAt: new Date(),
      events: {
        create: {
          type: allSucceeded ? 'COMPLETED' : 'FAILED',
          message: allSucceeded
            ? `Deployment completed — ${targets.length} devices updated`
            : `Deployment finished with errors — ${targets.filter(t => t.status === 'FAILED').length} failed`,
        },
      },
    },
  });
}
