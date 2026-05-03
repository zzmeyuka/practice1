import { prisma } from '../lib/db.js'

/**
 * This simulates integration with Keden internal HR system — in production we'd call HTTPS
 * to an authoritative employee directory with mTLS/API keys and map IDs to local User records.
 */
export async function fetchKedenEmployeeDirectorySnapshot() {
  const users = await prisma.user.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      email: true,
      department: true,
      role: true,
    },
  })

  return users.map((u) => ({
    kedenHrEmployeeRef: u.id,
    displayName: u.name,
    workEmail: u.email,
    organizationalUnit: u.department,
    accessRoleHint: u.role,
  }))
}
