import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

/**
 * Seed realistic Keden employees for demos — aligns with stakeholder names from the brief.
 */

async function main() {
  const passwordHash = await bcrypt.hash('demo12345', 12)

  const seeds = [
    {
      name: 'Aigerim S.',
      email: 'aigerim.s@keden.local',
      role: 'employee',
      department: 'IT',
    },
    {
      name: 'Daniyar K.',
      email: 'daniyar.k@keden.local',
      role: 'manager',
      department: 'Logistics',
    },
    {
      name: 'Nursultan B.',
      email: 'nursultan.b@keden.local',
      role: 'employee',
      department: 'Logistics',
    },
    {
      name: 'Madina T.',
      email: 'madina.t@keden.local',
      role: 'admin',
      department: 'Management',
    },
  ]

  for (const u of seeds) {
    await prisma.user.upsert({
      where: { email: u.email },
      create: {
        ...u,
        passwordHash,
      },
      update: {
        name: u.name,
        department: u.department,
        role: u.role,
        passwordHash,
      },
    })
  }

  const users = await prisma.user.findMany({
    where: { email: { in: seeds.map((s) => s.email) } },
  })

  const byEmail = Object.fromEntries(users.map((x) => [x.email, x]))

  await prisma.task.deleteMany({
    where: { title: { startsWith: '[Demo]' } },
  })

  const aigerim = byEmail['aigerim.s@keden.local']
  const daniyar = byEmail['daniyar.k@keden.local']
  const nursultan = byEmail['nursultan.b@keden.local']

  await prisma.task.createMany({
    data: [
      {
        title: '[Demo] Migrate shared folders to NAS',
        description: 'Coordinate with vendor and schedule downtime.',
        status: 'in_progress',
        priority: 'high',
        deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        assignedToId: aigerim.id,
        createdById: daniyar.id,
      },
      {
        title: '[Demo] Quarterly inventory reconciliation',
        description: 'Warehouse B — verify counts vs ERP.',
        status: 'todo',
        priority: 'medium',
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        assignedToId: nursultan.id,
        createdById: daniyar.id,
      },
      {
        title: '[Demo] Onboard logistics contractor',
        description: 'Safety training + badges.',
        status: 'done',
        priority: 'low',
        deadline: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        assignedToId: nursultan.id,
        createdById: daniyar.id,
      },
      {
        title: '[Demo] Overdue checklist item — license renewal',
        description: 'Example overdue task on dashboard.',
        status: 'todo',
        priority: 'high',
        deadline: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        assignedToId: aigerim.id,
        createdById: byEmail['madina.t@keden.local'].id,
      },
    ],
  })

  console.log('Seed finished: demo users password is demo12345')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
