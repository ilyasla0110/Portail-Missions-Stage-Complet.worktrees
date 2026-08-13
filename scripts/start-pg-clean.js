const { spawn, execFileSync } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");

const PG_HOME = path.join(os.tmpdir(), "pgsql-native");
const PG_BIN = path.join(PG_HOME, "bin");
const DATA_DIR = path.join(os.tmpdir(), "missions-pgdata");
const LOG_FILE = path.join(os.tmpdir(), "missions-pg.log");
const PASSWORD = "admin123";
const PORT = "5432";
const USER = "postgres";
const DB = "missions_db";

function run(exe, args, env = {}) {
  console.log(">", exe, args.join(" "));
  execFileSync(exe, args, {
    env: { ...process.env, ...env, PATH: `${PG_BIN};${process.env.PATH}` },
    stdio: "inherit",
  });
}

function main() {
  if (!fs.existsSync(path.join(PG_BIN, "initdb.exe"))) {
    throw new Error(`Binaries manquants: ${PG_BIN}`);
  }

  if (!fs.existsSync(path.join(DATA_DIR, "PG_VERSION"))) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const pwFile = path.join(os.tmpdir(), "missions-pg-pw.txt");
    fs.writeFileSync(pwFile, PASSWORD, "utf8");
    run(path.join(PG_BIN, "initdb.exe"), [
      "-D",
      DATA_DIR,
      "-U",
      USER,
      "--pwfile",
      pwFile,
      "-E",
      "UTF8",
      "--locale=C",
    ]);
    fs.unlinkSync(pwFile);
  }

  const pgCtl = path.join(PG_BIN, "pg_ctl.exe");
  try {
    run(pgCtl, ["status", "-D", DATA_DIR]);
    console.log("PostgreSQL déjà démarré.");
  } catch {
    console.log("Démarrage PostgreSQL…");
    run(pgCtl, [
      "start",
      "-D",
      DATA_DIR,
      "-l",
      LOG_FILE,
      "-o",
      `-p ${PORT}`,
    ]);
  }

  // Wait a bit then create DB
  const psql = path.join(PG_BIN, "psql.exe");
  const env = {
    PGPASSWORD: PASSWORD,
    PATH: `${PG_BIN};${process.env.PATH}`,
  };

  setTimeout(() => {
    try {
      execFileSync(
        psql,
        ["-U", USER, "-h", "127.0.0.1", "-p", PORT, "-d", "postgres", "-c", `CREATE DATABASE ${DB};`],
        { env, stdio: "inherit" }
      );
      console.log(`Base ${DB} créée.`);
    } catch (e) {
      console.log(`Base ${DB} peut-être déjà existante.`);
    }
    console.log("PostgreSQL prêt sur localhost:5432");
  }, 1500);
}

main();
