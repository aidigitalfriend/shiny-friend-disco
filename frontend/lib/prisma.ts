/**
 * PRISMA CLIENT FOR FRONTEND API ROUTES
 * Re-exports from @onelastai/database (single source of truth)
 *
 * All 56 models available — frontend routes use whichever they need.
 * Schema lives in: packages/database/prisma/schema.prisma
 */

// @ts-expect-error — JS package, types come from generated @prisma/client
export { prisma, connectDatabase, disconnectDatabase } from '@onelastai/database';
// @ts-expect-error — JS package
import prismaDefault from '@onelastai/database';
export default prismaDefault;
