#!/usr/bin/env node
/**
 * Clean development launcher.
 *
 * 1. Stops whatever process is listening on the dev port (default 3000).
 * 2. Deletes the .next build/cache folder.
 * 3. Starts `npm run dev` in the same terminal.
 *
 * Usage: npm run dev:clean   (set PORT=3001 to target another port)
 */
import { execFileSync, execSync, spawn } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = process.env.PORT ? Number(process.env.PORT) : 3000;

function findListeningPids(targetPort) {
  const pids = new Set();
  try {
    if (process.platform === "win32") {
      const out = execSync("netstat -ano -p tcp", { encoding: "utf8" });
      for (const line of out.split(/\r?\n/)) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 5) continue;
        const [, localAddress, , state, pid] = parts;
        if (!state || state.toUpperCase() !== "LISTENING") continue;
        if (localAddress.endsWith(`:${targetPort}`)) {
          const parsed = Number(pid);
          if (Number.isInteger(parsed) && parsed > 0) pids.add(parsed);
        }
      }
    } else {
      try {
        const out = execFileSync("lsof", ["-ti", `tcp:${targetPort}`, "-sTCP:LISTEN"], {
          encoding: "utf8",
        });
        for (const value of out.split(/\s+/)) {
          const parsed = Number(value);
          if (Number.isInteger(parsed) && parsed > 0) pids.add(parsed);
        }
      } catch {
        // lsof missing or nothing listening — fall through to fuser.
      }
      if (pids.size === 0) {
        try {
          const out = execFileSync("fuser", [`${targetPort}/tcp`], {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
          });
          for (const value of out.split(/\s+/)) {
            const parsed = Number(value);
            if (Number.isInteger(parsed) && parsed > 0) pids.add(parsed);
          }
        } catch {
          // nothing listening
        }
      }
    }
  } catch {
    // Port inspection failed — continue with cleanup anyway.
  }
  return [...pids];
}

function stopPid(pid) {
  try {
    if (process.platform === "win32") {
      execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], {
        stdio: "ignore",
      });
    } else {
      process.kill(pid, "SIGTERM");
    }
    return true;
  } catch {
    return false;
  }
}

const pids = findListeningPids(port);
if (pids.length > 0) {
  console.log(`[dev:clean] Stopping process on port ${port}: ${pids.join(", ")}`);
  for (const pid of pids) stopPid(pid);
  // Give the OS a brief moment to release the port.
  await new Promise((resolve) => setTimeout(resolve, 400));
} else {
  console.log(`[dev:clean] Nothing listening on port ${port}.`);
}

const nextDir = path.join(root, ".next");
rmSync(nextDir, { recursive: true, force: true });
console.log("[dev:clean] Removed .next folder.");

// Run the local `next` binary directly (no shell) so arguments are escaped safely.
const nextBin = path.join(
  root,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "next.cmd" : "next",
);
console.log("[dev:clean] Starting next dev...\n");

const child = spawn(nextBin, ["dev", "-p", String(port)], {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, PORT: String(port) },
});

const forwardSignal = (signal) => {
  if (!child.killed) child.kill(signal);
};
process.on("SIGINT", () => forwardSignal("SIGINT"));
process.on("SIGTERM", () => forwardSignal("SIGTERM"));

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
