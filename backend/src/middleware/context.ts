import jwt from 'jsonwebtoken';
import { prisma } from '../db/client.js';
import { GraphQLError } from 'graphql';

const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret-change-in-production';

export interface Context {
  userId: string | null;
  teamId: string | null;
  requireAuth: () => void;
  requireDeviceOwnership: (deviceId: string) => Promise<void>;
}

export async function buildContext(req: { headers: Record<string, string | undefined> }): Promise<Context> {
  const auth = req.headers['authorization'] ?? '';
  let userId: string | null = null;
  let teamId: string | null = null;

  if (auth.startsWith('Bearer ')) {
    try {
      const token = auth.slice(7);
      const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
      userId = payload.userId;

      // Resolve team for this user (single team per user for V1)
      const member = await prisma.teamMember.findFirst({ where: { userId } });
      teamId = member?.teamId ?? null;
    } catch {
      // Invalid token — treat as unauthenticated
    }
  }

  return {
    userId,
    teamId,
    requireAuth() {
      if (!userId) throw new GraphQLError('Authentication required', { extensions: { code: 'UNAUTHENTICATED' } });
    },
    async requireDeviceOwnership(deviceId: string) {
      const device = await prisma.device.findFirst({ where: { id: deviceId, teamId: teamId ?? '' } });
      if (!device) throw new GraphQLError('Device not found or access denied', { extensions: { code: 'FORBIDDEN' } });
    },
  };
}
