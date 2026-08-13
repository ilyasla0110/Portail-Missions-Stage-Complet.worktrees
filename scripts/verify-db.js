const { Client } = require("pg");

async function main() {
  const c = new Client({
    connectionString:
      "postgresql://postgres:admin123@127.0.0.1:5432/missions_db",
  });
  await c.connect();
  const tables = await c.query(`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  `);
  console.log("Tables:", tables.rows.map((r) => r.tablename).join(", "));

  const profils = await c.query("SELECT * FROM profil ORDER BY id_profil");
  console.log("Profils:", profils.rows);

  const statuts = await c.query(
    "SELECT * FROM statut_mission ORDER BY id_statut"
  );
  console.log("Statuts:", statuts.rows);

  const mig = await c.query(
    'SELECT migration_name, finished_at FROM "_prisma_migrations"'
  );
  console.log("Migrations:", mig.rows);
  await c.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
