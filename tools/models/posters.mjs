// Still pictures of the 3D models: public/models/<slug>.webp. Usage: node tools/models/posters.mjs <site url> [slug ...]
import { readdirSync } from "node:fs";
import { chromium } from "playwright";

const [site, ...only] = process.argv.slice(2);
const slugs = readdirSync("data/models").map((f) => f.replace(".json", "")).filter((s) => !only.length || only.includes(s));
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"] });
for (const slug of slugs) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  await page.goto(`${site}/models/${slug}/`);
  await page.addStyleTag({ content: ".mdl-stage{position:fixed!important;inset:0 auto auto 0;width:1200px!important;height:900px!important;z-index:99}" });
  await page.waitForSelector(".mdl-stage canvas", { timeout: 120000 });
  await page.getByRole("button", { name: /^(Item numbers|Names)$/ }).evaluate((b) => b.click());
  await page.waitForTimeout(2500);
  // Chrome encodes the WebP, so no image library is needed
  const png = (await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 900 } })).toString("base64");
  const webp = await page.evaluate(async (b) => {
    const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode();
    const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0);
    return c.toDataURL("image/webp", .86).split(",")[1];
  }, png);
  (await import("node:fs")).writeFileSync(`public/models/${slug}.webp`, Buffer.from(webp, "base64"));
  console.log(slug);
  await page.close();
}
await browser.close();
