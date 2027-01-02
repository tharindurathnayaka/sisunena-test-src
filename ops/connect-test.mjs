import { createInterface } from "node:readline/promises";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, join } from "node:path";

import { target } from "../apps/publisher/github.mjs";
export async function connect(clientId, storage, mode = "test") {
  // Accept public GitHub App client IDs only. Never save device codes, tokens or client secrets.
  if (!/^Iv[0-9][A-Za-z0-9.]{12,25}$/.test(clientId)) {
    throw new Error(
      "Use the public Client ID from GitHub App settings. Never enter a secret or password.",
    );
  }
  const config = target(mode, clientId);
  const other = mode === "test" ? "production" : "test";
  const { access } = await import("node:fs/promises");
  if (
    await access(join(storage, other + "-target.json")).then(
      () => true,
      (err) => {
        if (err.code !== "ENOENT") throw err;
        return false;
      },
    )
  )
    throw new Error("Use separate installation folders for production and test.");
  await mkdir(storage, { recursive: true });
  await writeFile(join(storage, mode + "-target.json"), `${JSON.stringify(config, null, 2)}\n`, {
    flag: "wx",
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const input = createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log("Close the old Sisunena Admin console before continuing.");
    const mode = process.argv[2] === "production" ? "production" : "test";
    console.log(
      "Connect to " + mode + " at " + target(mode, "").source + ". This setup publishes nothing.",
    );
    const id = await input.question("Public GitHub App Client ID (never a password or token): ");
    await connect(
      id.trim(),
      fileURLToPath(new URL("../private/publisher/", import.meta.url)),
      mode,
    );
    console.log("Saved. Choose Release history, then Sign in with GitHub.");
  } catch (error) {
    console.error(
      error.code === "EEXIST" ? "Settings already exist. Open Sisunena Admin.cmd." : error.message,
    );
    process.exitCode = 1;
  } finally {
    input.close();
  }
}
