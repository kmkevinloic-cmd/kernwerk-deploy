import { prisma } from '../db/client.js';
import { GraphQLError } from 'graphql';
import type { Context } from '../middleware/context.js';

export const teamResolvers = {
  Query: {
    me: async (_: unknown, _args: unknown, ctx: Context) => {
      if (!ctx.userId) return null;
      return prisma.user.findUnique({ where: { id: ctx.userId } });
    },

    myTeam: async (_: unknown, _args: unknown, ctx: Context) => {
      ctx.requireAuth();
      return prisma.team.findFirst({
        where: { members: { some: { userId: ctx.userId! } } },
      });
    },

    artifacts: async (_: unknown, args: { hardwareType?: string }, ctx: Context) => {
      ctx.requireAuth();
      return prisma.artifact.findMany({
        where: {
          teamId: ctx.teamId!,
          ...(args.hardwareType && { hardwareType: args.hardwareType as any }),
        },
        orderBy: { createdAt: 'desc' },
      });
    },

    artifact: async (_: unknown, { id }: { id: string }, ctx: Context) => {
      ctx.requireAuth();
      const a = await prisma.artifact.findFirst({ where: { id, teamId: ctx.teamId! } });
      if (!a) throw new GraphQLError('Artifact not found', { extensions: { code: 'NOT_FOUND' } });
      return a;
    },
  },

  Team: {
    members: (team: { id: string }) =>
      prisma.teamMember.findMany({
        where: { teamId: team.id },
        include: { user: true },
      }),

    devices: (team: { id: string }) =>
      prisma.device.findMany({ where: { teamId: team.id }, orderBy: { name: 'asc' } }),

    groups: (team: { id: string }) =>
      prisma.deviceGroup.findMany({ where: { teamId: team.id }, orderBy: { name: 'asc' } }),

    artifacts: (team: { id: string }) =>
      prisma.artifact.findMany({ where: { teamId: team.id }, orderBy: { createdAt: 'desc' } }),

    deployments: (team: { id: string }, args: { limit?: number; offset?: number }) =>
      prisma.deployment.findMany({
        where: { teamId: team.id },
        orderBy: { createdAt: 'desc' },
        take: args.limit ?? 20,
        skip: args.offset ?? 0,
      }),

    stats: async (team: { id: string }) => {
      const [
        totalDevices,
        onlineDevices,
        offlineDevices,
        activeDeployments,
        failedDeployments,
        totalArtifacts,
      ] = await Promise.all([
        prisma.device.count({ where: { teamId: team.id } }),
        prisma.device.count({ where: { teamId: team.id, status: 'ONLINE' } }),
        prisma.device.count({ where: { teamId: team.id, status: 'OFFLINE' } }),
        prisma.deployment.count({ where: { teamId: team.id, status: { in: ['PENDING', 'IN_PROGRESS', 'AWAITING_APPROVAL'] } } }),
        prisma.deployment.count({ where: { teamId: team.id, status: { in: ['FAILED', 'PARTIALLY_COMPLETED'] } } }),
        prisma.artifact.count({ where: { teamId: team.id } }),
      ]);
      return { totalDevices, onlineDevices, offlineDevices, activeDeployments, failedDeployments, totalArtifacts };
    },
  },

  TeamMember: {
    user: (member: { userId: string }) =>
      prisma.user.findUniqueOrThrow({ where: { id: member.userId } }),
  },

  Artifact: {
    uploadedBy: (a: { uploadedById: string }) =>
      prisma.user.findUniqueOrThrow({ where: { id: a.uploadedById } }),
  },
};
