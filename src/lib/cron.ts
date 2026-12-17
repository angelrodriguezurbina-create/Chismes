import { runNewsSync } from "./sync";

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

const globalForCron = globalThis as unknown as {
  __chismesCronTimer?: NodeJS.Timeout;
};

export function startBackgroundCron() {
  if (globalForCron.__chismesCronTimer) {
    return;
  }

  globalForCron.__chismesCronTimer = setInterval(() => {
    console.log("[Cron 6h] Ejecutando sincronización automática de noticias beauty...");
    runNewsSync("cron").catch((err) => {
      console.error("[Cron 6h] Error en sincronización automática:", err);
    });
  }, SIX_HOURS_MS);

  // Avoid blocking Node process shutdown
  if (typeof globalForCron.__chismesCronTimer.unref === "function") {
    globalForCron.__chismesCronTimer.unref();
  }
}
