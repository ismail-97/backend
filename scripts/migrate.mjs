// Usage: node --env-file=.env scripts/migrate.mjs [up|down|pending|executed]
//
// Runs migrations from src/database/migrations as the OWNER role (DATABASE_MIGRATION_URL), in filename order.
//   *.sql  plain SQL, up only. Use for security-critical DDL (RLS policies, functions, grants).
//   *.js   ESM module exporting `up` / `down`, each called with { queryInterface, sequelize }.
//          Use for ordinary tables and columns. See src/database/migrations/_template.js.example.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Sequelize } from 'sequelize';
import { Umzug, SequelizeStorage } from 'umzug';

const url = process.env.DATABASE_MIGRATION_URL;
if (!url) {
  console.error('DATABASE_MIGRATION_URL is required');
  process.exit(1);
}

const sequelize = new Sequelize(url, { dialect: 'postgres', logging: false });
const dir = path.resolve(import.meta.dirname, '../src/database/migrations');

const umzug = new Umzug({
  migrations: {
    glob: ['*.{sql,js}', { cwd: dir }],
    resolve: ({ name, path: file }) => {
      if (file.endsWith('.sql')) {
        return {
          name,
          up: async () => sequelize.query(await readFile(file, 'utf8')),
          down: async () => {
            throw new Error(`${name} is a SQL migration and has no down. Write a new forward migration.`);
          },
        };
      }
      const load = () => import(pathToFileURL(file).href);
      const args = { queryInterface: sequelize.getQueryInterface(), sequelize };
      return {
        name,
        up: async () => (await load()).up(args),
        down: async () => {
          const mod = await load();
          if (typeof mod.down !== 'function') throw new Error(`${name} does not export down()`);
          return mod.down(args);
        },
      };
    },
  },
  context: sequelize,
  storage: new SequelizeStorage({ sequelize }),
  logger: console,
});

try {
  const cmd = process.argv[2] ?? 'up';
  if (cmd === 'up') await umzug.up();
  else if (cmd === 'down') await umzug.down(); // reverts the most recent migration only
  else if (cmd === 'pending') console.log((await umzug.pending()).map((m) => m.name));
  else if (cmd === 'executed') console.log((await umzug.executed()).map((m) => m.name));
  else {
    console.error(`Unknown command: ${cmd}`);
    process.exitCode = 1;
  }
} finally {
  await sequelize.close();
}
