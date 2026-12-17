export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startBackgroundCron } = await import("./lib/cron");
    startBackgroundCron();
  }
}
