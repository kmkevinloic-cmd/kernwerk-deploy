import { createServer } from 'http';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import express from 'express';
import cors from 'cors';
import { typeDefs } from './schema/typeDefs.js';
import { authResolvers } from './resolvers/auth.js';
import { deviceResolvers } from './resolvers/devices.js';
import { deploymentResolvers } from './resolvers/deployments.js';
import { teamResolvers } from './resolvers/team.js';
import { buildContext } from './middleware/context.js';
import { DateTimeResolver, JSONResolver } from 'graphql-scalars';

const resolvers = {
  DateTime: DateTimeResolver,
  JSON: JSONResolver,
  Query: {
    ...teamResolvers.Query,
    ...deviceResolvers.Query,
    ...deploymentResolvers.Query,
  },
  Mutation: {
    ...authResolvers.Mutation,
    ...deviceResolvers.Mutation,
    ...deploymentResolvers.Mutation,
  },
  Team: teamResolvers.Team,
  TeamMember: teamResolvers.TeamMember,
  Artifact: teamResolvers.Artifact,
  Device: deviceResolvers.Device,
  DeviceGroup: deviceResolvers.DeviceGroup,
  Deployment: deploymentResolvers.Deployment,
  DeploymentTarget: deploymentResolvers.DeploymentTarget,
  DeploymentApproval: deploymentResolvers.DeploymentApproval,
};

async function main() {
  const app = express();
  const httpServer = createServer(app);

  const server = new ApolloServer({
    typeDefs,
    resolvers,
    plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
    introspection: true,
  });

  await server.start();

  app.use(
    '/graphql',
    cors<cors.CorsRequest>({ origin: process.env.FRONTEND_URL ?? 'http://localhost:5173' }),
    express.json(),
    expressMiddleware(server, {
      context: async ({ req }) => buildContext({ headers: req.headers as any }),
    }),
  );

  app.get('/health', (_req, res) => res.json({ status: 'ok', version: '0.1.0' }));

  const PORT = Number(process.env.PORT ?? 4000);
  httpServer.listen(PORT, () => {
    console.log(`🚀 Kernwerk Deploy API ready at http://localhost:${PORT}/graphql`);
  });
}

main().catch(err => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
