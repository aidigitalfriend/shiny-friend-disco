/**
 * databaseService — Project database management (Prisma, SQL)
 * Schema introspection, migrations, seeding
 */
const API_BASE = '/api/canvas/database';

export const databaseService = {
  async getTables(projectId): Promise {
    const res = await fetch(`${API_BASE}/${projectId}/tables`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get tables: ${res.statusText}`);
    return res.json();
  },

  async getSchema(projectId): Promise {
    const res = await fetch(`${API_BASE}/${projectId}/schema`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get schema: ${res.statusText}`);
    const data = await res.json();
    return data.schema;
  },

  async executeQuery(projectId, query): Promise {
    const res = await fetch(`${API_BASE}/${projectId}/query`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({ query }),
    });
    if (!res.ok) throw new Error(`Query failed: ${res.statusText}`);
    return res.json();
  },

  async getMigrations(projectId): Promise {
    const res = await fetch(`${API_BASE}/${projectId}/migrations`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to get migrations: ${res.statusText}`);
    return res.json();
  },

  async runMigration(projectId, migrationId): Promise {
    const res = await fetch(`${API_BASE}/${projectId}/migrations/${migrationId}/apply`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Migration failed: ${res.statusText}`);
  },

  async generateMigration(
    projectId,
    schemaChanges
  ): Promise {
    const res = await fetch(`${API_BASE}/${projectId}/migrations/generate`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({ changes: schemaChanges }),
    });
    if (!res.ok) throw new Error(`Failed to generate migration: ${res.statusText}`);
    return res.json();
  },

  async seed(projectId, seedData?: Record): Promise {
    const res = await fetch(`${API_BASE}/${projectId}/seed`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({ data: seedData }),
    });
    if (!res.ok) throw new Error(`Seeding failed: ${res.statusText}`);
  },

  /** Generate Prisma schema from tables */
  tablesToPrismaSchema(tables) {
    const lines: string[] = [
      'generator client {',
      '  provider = "prisma-client-js"',
      '}',
      '',
      'datasource db {',
      '  provider = "postgresql"',
      '  url      = env("DATABASE_URL")',
      '}',
      '',
    ];

    for (const table of tables) {
      lines.push(`model ${table.name} {`);
      for (const col of table.columns) {
        const type = mapSqlToPrismaType(col.type);
        const attrs: string[] = [];
        if (col.primaryKey) attrs.push('@id');
        if (col.defaultValue) attrs.push(`@default(${col.defaultValue})`);
        if (!col.nullable) {
          lines.push(`  ${col.name} ${type} ${attrs.join(' ')}`.trimEnd());
        } else {
          lines.push(`  ${col.name} ${type}? ${attrs.join(' ')}`.trimEnd());
        }
      }
      lines.push('}', '');
    }

    return lines.join('\n');
  },
};

function mapSqlToPrismaType(sqlType) {
  const t = sqlType.toLowerCase();
  if (t.includes('int')) return 'Int';
  if (t.includes('varchar') || t.includes('text') || t.includes('char')) return 'String';
  if (t.includes('bool')) return 'Boolean';
  if (t.includes('float') || t.includes('double') || t.includes('decimal') || t.includes('numeric'))
    return 'Float';
  if (t.includes('date') || t.includes('timestamp')) return 'DateTime';
  if (t.includes('json')) return 'Json';
  return 'String';
}

export default databaseService;
