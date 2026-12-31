import { spawn } from "node:child_process";
import { start } from "./server.mjs";
process.env.ASTRO_TELEMETRY_DISABLED = "1";
const open = process.argv.includes("--open");
let origin;
try {
  ({ origin } = await start());
  console.log("Sisunena Admin", origin, "\nLocal only. Keep this window open. Press Ctrl+C to stop.");
} catch (error) {
  if (error.code !== "EADDRINUSE" || !open) throw error;
  origin = "http://127.0.0.1:4378";
  const result = await fetch(origin, { redirect: "error" });
  if (!(await result.text()).includes("<title>Sisunena Admin</title>")) throw error;
}
if (open && process.platform === "win32") {
  spawn("rundll32.exe", ["url.dll,FileProtocolHandler", origin], {
    windowsHide: true,
    stdio: "ignore",
  }).unref();
}
