const { spawn } = require("child_process");
const fs = require("fs");
const net = require("net");
const path = require("path");
const { Client } = require("pg");

function parseEnvironmentFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, "utf8");
    const match = content.match(/^\s*DATABASE_URL\s*=\s*((["'])?)(.+?)\1\s*$/m);
    return match ? match[3] : undefined;
  } catch {
    return undefined;
  }
}

function parseDatabaseUrl(databaseUrl) {
  if (!databaseUrl || databaseUrl.includes("******")) {
    return undefined;
  }

  const tryParse = (value) => {
    try {
      const url = new URL(value);
      return {
        host: url.hostname,
        port: Number(url.port) || 5432,
      };
    } catch {
      return undefined;
    }
  };

  return tryParse(databaseUrl) || tryParse(`postgresql://${databaseUrl}`);
}

function buildEmbeddedDatabaseUrl(host, port) {
  return `postgresql://postgres:admin123@${host}:${port}/missions_db?schema=public`;
}

async function isPostgresReachable(databaseUrl) {
  if (!databaseUrl) {
    return false;
  }

  const client = new Client({
    connectionString: databaseUrl,
    statement_timeout: 2000,
    query_timeout: 2000,
    connectionTimeoutMillis: 2000,
  });

  try {
    await client.connect();
    await client.query("SELECT 1");
    await client.end();
    return true;
  } catch {
    try {
      await client.end();
    } catch {
      // ignore
    }
    return false;
  }
}

function waitForPort(host, port, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;

    function attempt() {
      const socket = new net.Socket();
      socket.setTimeout(2000);
      socket.on("connect", () => {
        socket.destroy();
        resolve(true);
      });
      socket.on("timeout", () => {
        socket.destroy();
        retry();
      });
      socket.on("error", () => {
        socket.destroy();
        retry();
      });
      socket.connect(port, host);
    }

    function retry() {
      if (Date.now() > deadline) {
        reject(new Error(`Port ${port} did not become available in time.`));
        return;
      }
      setTimeout(attempt, 500);
    }

    attempt();
  });
}

function isPortFree(host, port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => {
      server.close(() => resolve(true));
    });
    server.listen(port, host);
  });
}

async function findFreePort(host, startPort = 5432, endPort = 5450) {
  for (let port = startPort; port <= endPort; port += 1) {
    if (await isPortFree(host, port)) {
      return port;
    }
  }
  throw new Error(`Aucun port disponible trouvé entre ${startPort} et ${endPort}.`);
}

function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const isWin = process.platform === "win32";
    const execCommand = isWin ? process.env.ComSpec || "cmd.exe" : command;
    const execArgs = isWin ? ["/c", command, ...args] : args;

    const proc = spawn(execCommand, execArgs, {
      stdio: "inherit",
      shell: false,
      ...options,
    });

    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args.join(" ")} exited with code ${code}`));
      }
    });
  });
}

async function main() {
  const projectRoot = path.join(__dirname, "..");
  const envDatabaseUrlRaw = process.env.DATABASE_URL || parseEnvironmentFile(path.join(projectRoot, ".env"));
  const parsedUrl = parseDatabaseUrl(envDatabaseUrlRaw);
  const host = parsedUrl?.host || "127.0.0.1";
  const port = parsedUrl?.port || 5432;
  const defaultDatabaseUrl = parsedUrl ? envDatabaseUrlRaw : buildEmbeddedDatabaseUrl(host, port);

  let postgresProcess;
  let startedEmbedded = false;
  let databaseUrlToUse = defaultDatabaseUrl;

  if (parsedUrl) {
    console.log(`Vérification de la base de données existante (${host}:${port})…`);
    if (await isPostgresReachable(envDatabaseUrlRaw)) {
      console.log(`Connexion à la base de données existante sur ${host}:${port}.`);
    } else {
      console.log(`Base de données existante introuvable ou inaccessible sur ${host}:${port}.`);
      const embeddedUrl = buildEmbeddedDatabaseUrl(host, port);
      const isFree = await isPortFree(host, port);
      let targetPort = port;

      if (!isFree && (await isPostgresReachable(embeddedUrl))) {
        console.log(`Un serveur PostgreSQL embarqué existant a été trouvé sur ${host}:${port}. Utilisation de celui-ci.`);
        process.env.POSTGRES_PORT = String(port);
        databaseUrlToUse = embeddedUrl;
      } else {
        targetPort = isFree ? port : await findFreePort(host, port + 1, port + 20);
        if (!isFree) {
          console.log(`Port ${port} occupé. Démarrage du PostgreSQL embarqué sur ${targetPort}...`);
        }
        process.env.POSTGRES_PORT = String(targetPort);
        databaseUrlToUse = buildEmbeddedDatabaseUrl(host, targetPort);

        postgresProcess = spawn(process.execPath, [path.join(__dirname, "start-embedded-pg.js")], {
          stdio: "inherit",
          cwd: projectRoot,
        });
        startedEmbedded = true;
      }

      try {
        await waitForPort(host, targetPort, 30000);
        console.log(`PostgreSQL embarqué démarré sur ${host}:${targetPort}.`);
      } catch (error) {
        throw new Error(`Impossible de démarrer PostgreSQL embarqué: ${error.message}`);
      }
    }
  } else {
    const embeddedUrl = buildEmbeddedDatabaseUrl(host, port);
    const isFree = await isPortFree(host, port);
    let targetPort = port;

    if (envDatabaseUrlRaw) {
      console.log("URL de base de données fournie invalide ou non reconnue. Démarrage de PostgreSQL embarqué...");
    } else {
      console.log(`Aucune URL de base de données fournie. Démarrage de PostgreSQL embarqué sur ${host}:${port}…`);
    }

    if (!isFree && (await isPostgresReachable(embeddedUrl))) {
      console.log(`Un serveur PostgreSQL embarqué existant a été trouvé sur ${host}:${port}. Utilisation de celui-ci.`);
      process.env.POSTGRES_PORT = String(port);
      databaseUrlToUse = embeddedUrl;
    } else {
      targetPort = isFree ? port : await findFreePort(host, port + 1, port + 20);
      if (!isFree) {
        console.log(`Port ${port} occupé. Démarrage du PostgreSQL embarqué sur ${targetPort}...`);
      }
      process.env.POSTGRES_PORT = String(targetPort);
      databaseUrlToUse = buildEmbeddedDatabaseUrl(host, targetPort);

      postgresProcess = spawn(process.execPath, [path.join(__dirname, "start-embedded-pg.js")], {
        stdio: "inherit",
        cwd: projectRoot,
      });
      startedEmbedded = true;
    }

    try {
      await waitForPort(host, targetPort, 30000);
      console.log(`PostgreSQL embarqué démarré sur ${host}:${targetPort}.`);
    } catch (error) {
      throw new Error(`Impossible de démarrer PostgreSQL embarqué: ${error.message}`);
    }
  }

  process.env.DATABASE_URL = databaseUrlToUse;

  try {
    console.log("Mise à jour du schéma Prisma et des données de démonstration...");
    await runCommand(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "db:push"], {
      cwd: projectRoot,
    });
    await runCommand(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "db:seed"], {
      cwd: projectRoot,
    });
  } catch (error) {
    console.error(error);
    process.exit(1);
  }

  const nextArgs = process.argv.slice(2).length ? process.argv.slice(2) : ["dev"];
  const nextCommand = process.platform === "win32" ? "npx.cmd" : "npx";
  const isWin = process.platform === "win32";
  const nextExecCommand = isWin ? process.env.ComSpec || "cmd.exe" : nextCommand;
  const nextExecArgs = isWin ? ["/c", nextCommand, "next", ...nextArgs] : ["next", ...nextArgs];
  const nextProcess = spawn(nextExecCommand, nextExecArgs, {
    stdio: "inherit",
    cwd: projectRoot,
    shell: false,
  });

  function cleanup(signal) {
    if (nextProcess && !nextProcess.killed) {
      nextProcess.kill("SIGINT");
    }
    if (startedEmbedded && postgresProcess && !postgresProcess.killed) {
      postgresProcess.kill("SIGINT");
    }
    process.exit(signal ? 0 : 1);
  }

  process.on("SIGINT", () => cleanup(true));
  process.on("SIGTERM", () => cleanup(true));

  nextProcess.on("close", (code) => {
    if (startedEmbedded && postgresProcess && !postgresProcess.killed) {
      postgresProcess.kill("SIGINT");
    }
    process.exit(code ?? 0);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
