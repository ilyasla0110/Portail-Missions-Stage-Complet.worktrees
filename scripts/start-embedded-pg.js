const EmbeddedPostgres = require("embedded-postgres").default;
const path = require("path");
const fs = require("fs");

const port = Number(process.env.POSTGRES_PORT || process.argv[2]) || 5432;
const databaseDir = path.join(__dirname, "..", "data", `pg-${port}`);
const alreadyInit = fs.existsSync(path.join(databaseDir, "PG_VERSION"));

async function main() {
  const port = Number(process.env.POSTGRES_PORT || process.argv[2]) || 5432;
  const pg = new EmbeddedPostgres({
    databaseDir,
    user: "postgres",
    password: "admin123",
    port,
    persistent: true,
  });

  if (!alreadyInit) {
    console.log("Initialisation du cluster PostgreSQL…");
    await pg.initialise();
  }

  console.log(`Démarrage de PostgreSQL sur le port ${port}…`);
  await pg.start();

  try {
    await pg.createDatabase("missions_db");
    console.log("Base missions_db créée.");
  } catch (e) {
    const msg = String(e?.message || e);
    if (/already exists/i.test(msg)) {
      console.log("Base missions_db déjà existante.");
    } else {
      throw e;
    }
  }

  console.log("PostgreSQL prêt (postgres / admin123 @ localhost:5432).");
  console.log("Laissez ce process actif. Ctrl+C pour arrêter.");

  process.on("SIGINT", async () => {
    console.log("\nArrêt de PostgreSQL…");
    await pg.stop();
    process.exit(0);
  });
  process.on("SIGTERM", async () => {
    await pg.stop();
    process.exit(0);
  });

  // Keep alive
  await new Promise(() => {});
}

main().catch(async (e) => {
  console.error(e);
  process.exit(1);
});
