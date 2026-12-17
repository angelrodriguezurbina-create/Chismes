import { getActiveAiMode, rewriteNewsItem } from "./ai-rewriter";
import {
  articleExistsByUrl,
  createSyncLog,
  finishSyncLog,
  getBrands,
  insertArticle,
  slugify,
} from "./db";
import { fetchAllEnabledSources, fetchOgImage } from "./fetcher";
import { SyncLog, SyncLogItemDetail } from "./types";

const globalForSync = globalThis as unknown as {
  __chismesSyncRunning?: boolean;
};

const MAX_NEW_ARTICLES_PER_RUN = 20;

export async function runNewsSync(
  triggerType: "manual" | "cron" | "startup" = "manual"
): Promise<{
  alreadyRunning?: boolean;
  logId: number;
  mode: SyncLog["mode"];
  itemsFound: number;
  itemsPublished: number;
  itemsSkippedDuplicate: number;
  itemsSkippedIrrelevant: number;
  details: SyncLogItemDetail[];
  errors: string[];
}> {
  if (globalForSync.__chismesSyncRunning) {
    return {
      alreadyRunning: true,
      logId: 0,
      mode: getActiveAiMode(),
      itemsFound: 0,
      itemsPublished: 0,
      itemsSkippedDuplicate: 0,
      itemsSkippedIrrelevant: 0,
      details: [],
      errors: ["Ya hay una sincronización en curso."],
    };
  }

  globalForSync.__chismesSyncRunning = true;
  const mode = getActiveAiMode();
  const logId = await createSyncLog(triggerType, mode);

  const details: SyncLogItemDetail[] = [];
  let itemsPublished = 0;
  let itemsSkippedDuplicate = 0;
  let itemsSkippedIrrelevant = 0;
  const errors: string[] = [];

  try {
    const { items, errors: fetchErrors } = await fetchAllEnabledSources();
    errors.push(...fetchErrors);

    const enabledBrands = (await getBrands(true)).map((b) => b.name);

    for (const item of items) {
      if (await articleExistsByUrl(item.url)) {
        itemsSkippedDuplicate++;
        details.push({
          title: item.title,
          source: item.sourceName,
          url: item.url,
          outcome: "duplicate",
          reason: "URL ya registrada en base de datos",
        });
        continue;
      }

      if (itemsPublished >= MAX_NEW_ARTICLES_PER_RUN) {
        break;
      }

      try {
        const rewritten = await rewriteNewsItem(item, enabledBrands);

        if (!rewritten.relevant || !rewritten.title || !rewritten.content) {
          itemsSkippedIrrelevant++;
          details.push({
            title: item.title,
            source: item.sourceName,
            url: item.url,
            outcome: "irrelevant",
            reason: rewritten.reason || "No relevante para belleza",
          });
          continue;
        }

        const resolvedImage =
          item.imageUrl || (await fetchOgImage(item.url));

        const inserted = await insertArticle({
          slug: slugify(rewritten.title),
          title: rewritten.title,
          subtitle: rewritten.subtitle || "",
          content: rewritten.content,
          category: rewritten.category || "Internacionales",
          tags: rewritten.tags || [],
          source_name: item.sourceName,
          original_url: item.url,
          image_url: resolvedImage ?? null,
          is_simulated: rewritten.isSimulated,
          published_at: item.publishedAt || new Date().toISOString(),
        });

        if (inserted) {
          itemsPublished++;
          details.push({
            title: inserted.title,
            source: item.sourceName,
            url: item.url,
            outcome: "published",
            category: inserted.category,
          });
        } else {
          itemsSkippedDuplicate++;
          details.push({
            title: item.title,
            source: item.sourceName,
            url: item.url,
            outcome: "duplicate",
            reason: "Duplicado al insertar",
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`[${item.title.slice(0, 40)}] ${msg}`);
        details.push({
          title: item.title,
          source: item.sourceName,
          url: item.url,
          outcome: "error",
          reason: msg,
        });
      }
    }

    const status: SyncLog["status"] =
      errors.length > 0 && itemsPublished === 0 && items.length === 0
        ? "error"
        : errors.length > 0
          ? "partial"
          : "success";

    await finishSyncLog(logId, {
      items_found: items.length,
      items_published: itemsPublished,
      items_skipped_duplicate: itemsSkippedDuplicate,
      items_skipped_irrelevant: itemsSkippedIrrelevant,
      details,
      status,
      error_message: errors.length > 0 ? errors.join(" | ") : null,
    });

    return {
      logId,
      mode,
      itemsFound: items.length,
      itemsPublished,
      itemsSkippedDuplicate,
      itemsSkippedIrrelevant,
      details,
      errors,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await finishSyncLog(logId, {
      items_found: 0,
      items_published: itemsPublished,
      items_skipped_duplicate: itemsSkippedDuplicate,
      items_skipped_irrelevant: itemsSkippedIrrelevant,
      details,
      status: "error",
      error_message: msg,
    });
    throw err;
  } finally {
    globalForSync.__chismesSyncRunning = false;
  }
}
