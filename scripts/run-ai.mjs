import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const isWindows = process.platform === "win32";
const python = resolve(
  root,
  "ai-service",
  ".venv",
  isWindows ? "Scripts/python.exe" : "bin/python",
);

if (!existsSync(python)) {
  console.error("Python virtual environment not found.");
  console.error("Create it first:");
  console.error("  cd ai-service");
  console.error("  python -m venv .venv");
  console.error(
    isWindows
      ? "  .\\.venv\\Scripts\\python.exe -m pip install -r requirements.txt"
      : "  ./.venv/bin/python -m pip install -r requirements.txt",
  );
  process.exit(1);
}

const child = spawn(python, [resolve(root, "ai-service", "main.py")], {
  cwd: root,
  stdio: "inherit",
  env: process.env,
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
