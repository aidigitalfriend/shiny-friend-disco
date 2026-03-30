/**
 * DEPRECATED — Use migrate-canvas-build-projects.js instead.
 *
 * This script only assigns source='canvas-studio' to NULL-source records.
 * The newer migrate-canvas-build-projects.js does this AND moves
 * canvas-build rows to the dedicated canvas_build_projects table.
 *
 * ONE-TIME MIGRATION: Assign source to legacy NULL-source canvas projects.
 *
 * After the source isolation hardening (matchesSource now rejects NULL),
 * legacy records with source=NULL are hidden from both products.
 * This script assigns them to 'canvas-studio' (the original product).
 *
 * Usage:
 *   cd backend && node scripts/assign-legacy-sources.js
 *   cd backend && node scripts/assign-legacy-sources.js --dry-run
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const DRY_RUN = process.argv.includes('--dry-run');

async function main() {
  const nullSourceProjects = await prisma.canvasProject.findMany({
    where: { source: null },
    select: { id: true, name: true, userId: true, createdAt: true },
  });

  console.log(`Found ${nullSourceProjects.length} projects with NULL source`);

  if (nullSourceProjects.length === 0) {
    console.log('Nothing to migrate.');
    return;
  }

  for (const p of nullSourceProjects) {
    console.log(`  [${p.id}] "${p.name}" (user: ${p.userId}, created: ${p.createdAt.toISOString()})`);
  }

  if (DRY_RUN) {
    console.log('\n--dry-run: No changes made.');
    return;
  }

  const result = await prisma.canvasProject.updateMany({
    where: { source: null },
    data: { source: 'canvas-studio' },
  });

  console.log(`\n✅ Updated ${result.count} projects → source='canvas-studio'`);
}

main()
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
