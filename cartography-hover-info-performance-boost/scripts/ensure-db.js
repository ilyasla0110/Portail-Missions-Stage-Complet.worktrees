const { Client } = require("pg");

async function main() {
  const c = new Client({
    host: "127.0.0.1",
    port: 5432,
    user: "postgres",
    password: "admin123",
    database: "postgres",
  });
  await c.connect();
  const r = await c.query(
    "SELECT 1 FROM pg_database WHERE datname = 'missions_db'"
  );
  if (!r.rowCount) {
    await c.query("CREATE DATABASE missions_db");
    console.log("created missions_db");
  } else {
    console.log("missions_db exists");
  }
  await c.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
