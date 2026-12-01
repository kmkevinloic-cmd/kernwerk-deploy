# Kernwerk Deploy

OTA firmware deployment dashboard for heterogeneous embedded fleets.
Built for teams running Jetson, STM32, FPGA and mixed-hardware autonomous systems.

**Stack:** TypeScript · React · GraphQL · Apollo · Node.js · Postgres · Prisma · Tailwind

---

## Quick start

### Prerequisites
- Node.js 20+
- PostgreSQL running locally (or Docker: `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=password postgres:16`)

### Backend

```bash
cd backend
cp .env.example .env          # edit DATABASE_URL if needed
npm install
npm run db:generate            # generate Prisma client
npm run db:push                # push schema to Postgres
npm run db:seed                # seed demo data
npm run dev                    # starts on :4000
```

GraphQL playground: http://localhost:4000/graphql

### Frontend

```bash
cd frontend
npm install
npm run dev                    # starts on :5173
```

App: http://localhost:5173

Demo login: `kevin@kernwerk.io` / `kernwerk2024`

---

## Architecture

```
frontend/           React + TypeScript + Apollo Client + Tailwind
  src/
    lib/            Apollo client, queries, utils
    pages/          One file per route
    components/     Shared UI: badges, layout, forms

backend/            Node.js + Apollo Server + Prisma
  prisma/
    schema.prisma   Full database schema
  src/
    schema/         GraphQL type definitions
    resolvers/      auth, devices, deployments, team
    middleware/     JWT context
    db/             Prisma client, seed
```

## Data model

- **Team** — multi-tenant root; one team per org
- **Device** — physical target (Jetson / STM32 / FPGA / etc.); tracks status, version, heartbeats
- **DeviceGroup** — named sets of devices for group deployments
- **Artifact** — firmware binary (versioned, hardware-typed, sha256-verified)
- **Deployment** — push of one artifact to a group or device set; full lifecycle with approval gate
- **DeploymentTarget** — per-device result within a deployment
- **Events** — immutable audit log on devices and deployments

## Pages to build (skeleton routes ready)

- [x] Login / Register
- [x] Dashboard (fleet stats + recent deployments)
- [ ] Devices — list, filter, register, heartbeat monitor
- [ ] Device detail — events log, version history, group membership
- [ ] Groups — create, manage membership
- [ ] Artifacts — list, upload (file upload endpoint TBD), version history
- [ ] Deployments — list, create wizard, approval flow
- [ ] Deployment detail — progress bar, per-device target status, event timeline
- [ ] Team — member list, invite

## Next steps

1. Build remaining pages (Devices list → Deployment detail is the core demo path)
2. Add file upload endpoint for artifacts (multer or S3-compatible)
3. Add mock device heartbeat agent (Python script simulating a fleet)
4. Deploy to Railway or Fly.io for live demo URL
5. Add Kernwerk Deploy landing page
