/**
 * DATA MIGRATION: Move canvas-build records from canvas_projects → canvas_build_projects
 *
 * After the table separation refactor, canvas-build projects now live in a
 * dedicated `canvas_build_projects` table (CanvasBuildProject model).
 * This script copies rows with source='canvas-build' from the old shared table
 * into the new dedicated table, then optionally deletes the originals.
 *
 * Field mapping (CanvasProject → CanvasBuildProject):
 *   files        → files        (same JSON array)
 *   pages        → chatHistory  (renamed to native column)
 *   translations → metadata     (renamed to native column)
 *
 * Usage:
 *   cd backend && node scripts/migrate-canvas-build-projects.js
 *   cd backend && node scripts/migrate-canvas-build-projects.js --dry-run
 *   cd backend && node scripts/migrate-canvas-build-projects.js --delete-originals
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const DRY_RUN = process.argv.includes('--dry-run');
const DELETE_ORIGINALS = process.argv.includes('--delete-originals');

async function main() {
  console.log('=== Canvas-Build Table Migration ===\n');

  // Step 1: Find all canvas-build records in the old shared table
  const canvasBuildRows = await prisma.canvasProject.findMany({
    where: { source: 'canvas-build' },
  });

  console.log(`Found ${canvasBuildRows.length} canvas-build records in canvas_projects`);

  if (canvasBuildRows.length === 0) {
    console.log('Nothing to migrate.');
    return;
  }

  // Step 2: Check for existing records in the new table to avoid duplicates
  const existingIds = new Set(
    (await prisma.canvasBuildProject.findMany({
      select: { id: true },
    })).map(r => r.id)
  );

  const toMigrate = canvasBuildRows.filter(r => !existingIds.has(r.id));
  const alreadyMigrated = canvasBuildRows.length - toMigrate.length;

  if (alreadyMigrated > 0) {
    console.log(`  ${alreadyMigrated} already in canvas_build_projects (skipping)`);
  }
  console.log(`  ${toMigrate.length} to migrate\n`);

  if (toMigrate.length === 0) {
    console.log('All records already migrated.');
    return;
  }

  // Step 3: Preview
  for (const row of toMigrate) {
    const chatItems = Array.isArray(row.pages) ? row.pages.length : 0;
    const fileCount = Array.isArray(row.files) ? row.files.length : 0;
    console.log(`  [${row.id}] "${row.name}" ` +
      `(user: ${row.userId}, files: ${fileCount}, chat: ${chatItems}, ` +
      `created: ${row.createdAt.toISOString()})`);
  }

  if (DRY_RUN) {
    console.log('\n--dry-run: No changes made.');
    return;
  }

  // Step 4: Migrate in batches
  let migrated = 0;
  let failed = 0;

  for (const row of toMigrate) {
    try {
      await prisma.canvasBuildProject.create({
        data: {
          id: row.id,                 // Keep the same ID for URL stability
          userId: row.userId,
          name: row.name,
          description: row.description || null,
          files: row.files || [],
          chatHistory: Array.isArray(row.pages) ? row.pages : [],
          metadata: row.translations && typeof row.translations === 'object'
            ? row.translations
            : {},
          thumbnail: row.thumbnail || null,
          tags: row.tags || [],
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
        },
      });
      migrated++;
    } catch (err) {
      failed++;
      console.error(`  ✗ Failed [${row.id}] "${row.name}": ${err.message}`);
    }
  }

  console.log(`\n✅ Migrated ${migrated} records to canvas_build_projects`);
  if (failed > 0) {
    console.log(`⚠️  ${failed} records failed to migrate`);
  }

  // Step 5: Optionally delete originals from shared table
  if (DELETE_ORIGINALS && migrated > 0) {
    const migratedIds = toMigrate
      .filter((_, i) => i < migrated) // Only delete successfully migrated
      .map(r => r.id);

    const deleteResult = await prisma.canvasProject.deleteMany({
      where: {
        id: { in: migratedIds },
        source: 'canvas-build', // Safety: only delete canvas-build rows
      },
    });

    console.log(`🗑️  Deleted ${deleteResult.count} original records from canvas_projects`);
  } else if (migrated > 0 && !DELETE_ORIGINALS) {
    console.log('\nOriginals retained in canvas_projects. ' +
      'Re-run with --delete-originals to remove them.');
  }

  // Step 6: Also handle NULL-source records (assign to canvas-app)
  const nullSourceCount = await prisma.canvasProject.count({
    where: { source: null },
  });

  if (nullSourceCount > 0) {
    console.log(`\n📋 ${nullSourceCount} records with NULL source found.`);
    const result = await prisma.canvasProject.updateMany({
      where: { source: null },
      data: { source: 'canvas-studio' },
    });
    console.log(`   Updated ${result.count} → source='canvas-studio'`);
  }
}

main()
  .catch((err) => {
    console.error('\nMigration failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
