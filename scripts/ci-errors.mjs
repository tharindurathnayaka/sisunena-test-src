// Preserve Node's failure exit code while making browser diagnostics visible in the checks tab.
process.on("uncaughtExceptionMonitor", (error) => {
  const message = String(error.stack ?? error).slice(0, 1800)
    .replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
  console.error(`::error::${message}`);
});
