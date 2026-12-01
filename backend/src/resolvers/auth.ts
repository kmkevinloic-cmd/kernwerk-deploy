import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../db/client.js';
import { GraphQLError } from 'graphql';

const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret-change-in-production';
const SALT_ROUNDS = 12;

export const authResolvers = {
  Mutation: {
    register: async (_: unknown, { input }: {
      input: { name: string; email: string; password: string; teamName: string }
    }) => {
      const existing = await prisma.user.findUnique({ where: { email: input.email } });
      if (existing) throw new GraphQLError('Email already registered', { extensions: { code: 'BAD_USER_INPUT' } });

      const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

      // Create user + team atomically
      const user = await prisma.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash,
          teams: {
            create: {
              role: 'OWNER',
              team: {
                create: {
                  name: input.teamName,
                  slug: input.teamName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
                },
              },
            },
          },
        },
      });

      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
      return { token, user };
    },

    login: async (_: unknown, { input }: { input: { email: string; password: string } }) => {
      const user = await prisma.user.findUnique({ where: { email: input.email } });
      if (!user) throw new GraphQLError('Invalid credentials', { extensions: { code: 'UNAUTHENTICATED' } });

      const valid = await bcrypt.compare(input.password, user.passwordHash);
      if (!valid) throw new GraphQLError('Invalid credentials', { extensions: { code: 'UNAUTHENTICATED' } });

      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
      return { token, user };
    },
  },
};
