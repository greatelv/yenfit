import fs from "fs";
import path from "path";
import { AffiliateRegistrySchema } from "../src/lib/schemas";

async function checkUrl(id: string, url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "user-agent":
          "Mozilla/5.0 (compatible; YenFitLinkChecker/1.0; +https://yenfit.kr)",
      },
    });
    clearTimeout(timer);
    // Some retailers block HEAD with 403/405 even when live; treat 404/410/5xx as broken
    const ok = res.status < 400 || res.status === 403 || res.status === 405;
    return { id, url, status: res.status, ok };
  } catch (err) {
    clearTimeout(timer);
    return {
      id,
      url,
      status: 0,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function main() {
  const filePath = path.join(process.cwd(), "src", "data", "affiliates.json");
  const registry = AffiliateRegistrySchema.parse(
    JSON.parse(fs.readFileSync(filePath, "utf8"))
  );

  const entries = Object.values(registry.items);
  const results = await Promise.all(
    entries.map((entry) => checkUrl(entry.id, entry.url))
  );

  const broken = results.filter((r) => !r.ok);
  for (const r of results) {
    console.log(
      `${r.ok ? "OK  " : "FAIL"} [${r.status}] ${r.id} -> ${r.url}${r.error ? ` (${r.error})` : ""}`
    );
  }

  if (broken.length > 0) {
    console.error(`\n[check-links] ${broken.length} broken affiliate link(s) detected!`);
    process.exit(1);
  }
  console.log(`\n[check-links] All ${results.length} affiliate links are healthy.`);
}

main();
