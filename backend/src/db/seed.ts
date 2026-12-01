/**
 * Seed — creates a demo team with devices, groups, an artifact, and a deployment.
 * Run: npm run db:seed
 */
import { prisma } from './client.js';
import bcrypt from 'bcryptjs';

async function main() {
  console.log('🌱 Seeding Kernwerk Deploy…');

  // User
  const user = await prisma.user.upsert({
    where: { email: 'kevin@kernwerk.io' },
    update: {},
    create: {
      email: 'kevin@kernwerk.io',
      name: 'Kevin Mbe',
      passwordHash: await bcrypt.hash('kernwerk2024', 12),
    },
  });

  // Team
  const team = await prisma.team.upsert({
    where: { slug: 'vier-kernwerk' },
    update: {},
    create: {
      name: 'Vier Kernwerk',
      slug: 'vier-kernwerk',
      members: { create: { userId: user.id, role: 'OWNER' } },
    },
  });

  console.log(`  ✓ Team: ${team.name}`);

  // Devices
  const devices = await Promise.all([
    prisma.device.upsert({
      where: { teamId_serial: { teamId: team.id, serial: 'JON-001' } },
      update: {},
      create: {
        teamId: team.id, name: 'K4-Brain Alpha', hardwareType: 'JETSON_ORIN_NX',
        serial: 'JON-001', description: 'Primary compute module — R&D platform',
        tags: ['lab', 'primary'], status: 'ONLINE', currentVersion: '0.3.1',
        lastHeartbeatAt: new Date(),
      },
    }),
    prisma.device.upsert({
      where: { teamId_serial: { teamId: team.id, serial: 'STM-001' } },
      update: {},
      create: {
        teamId: team.id, name: 'K4-Brain Alpha — STM32', hardwareType: 'STM32',
        serial: 'STM-001', description: 'Safety MCU — R&D platform',
        tags: ['lab', 'safety'], status: 'ONLINE', currentVersion: '1.1.0',
        lastHeartbeatAt: new Date(Date.now() - 30_000),
      },
    }),
    prisma.device.upsert({
      where: { teamId_serial: { teamId: team.id, serial: 'JON-002' } },
      update: {},
      create: {
        teamId: team.id, name: 'K4-Brain Beta', hardwareType: 'JETSON_ORIN_NX',
        serial: 'JON-002', description: 'Secondary compute module — navigation platform',
        tags: ['lab', 'secondary'], status: 'OFFLINE', currentVersion: '0.2.9',
        lastHeartbeatAt: new Date(Date.now() - 3_600_000),
      },
    }),
    prisma.device.upsert({
      where: { teamId_serial: { teamId: team.id, serial: 'FPGA-001' } },
      update: {},
      create: {
        teamId: team.id, name: 'K4-Brain Alpha — FPGA', hardwareType: 'FPGA_XILINX',
        serial: 'FPGA-001', description: 'Xilinx FPGA — deterministic actuation control',
        tags: ['lab', 'actuation'], status: 'ONLINE', currentVersion: '0.1.4',
        lastHeartbeatAt: new Date(Date.now() - 5_000),
      },
    }),
  ]);

  console.log(`  ✓ ${devices.length} devices`);

  // Group
  const group = await prisma.deviceGroup.upsert({
    where: { teamId_name: { teamId: team.id, name: 'Lab Fleet' } },
    update: {},
    create: {
      teamId: team.id,
      name: 'Lab Fleet',
      description: 'All R&D lab devices',
      members: { create: devices.map(d => ({ deviceId: d.id })) },
    },
  });

  console.log(`  ✓ Group: ${group.name}`);

  // Artifact
  const artifact = await prisma.artifact.upsert({
    where: { teamId_hardwareType_version: { teamId: team.id, hardwareType: 'JETSON_ORIN_NX', version: '0.4.0' } },
    update: {},
    create: {
      teamId: team.id,
      uploadedById: user.id,
      name: 'k4-brain-inference-runtime',
      version: '0.4.0',
      hardwareType: 'JETSON_ORIN_NX',
      description: 'Edge AI inference runtime — sub-10ms latency target, TensorRT INT8/FP16',
      sizeBytes: 48_200_000,
      sha256: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
      storageKey: 'artifacts/k4-brain-inference-runtime-0.4.0.tar.gz',
    },
  });

  console.log(`  ✓ Artifact: ${artifact.name} v${artifact.version}`);

  console.log('✅ Seed complete. Login: kevin@kernwerk.io / kernwerk2024');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
