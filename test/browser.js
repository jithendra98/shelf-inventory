import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 1000 },
  });
  page.setDefaultTimeout(5000);
  page.on("pageerror", console.error);
  const traffic = [];
  page.on("response", (response) => {
    const req = response.request();
    if (req.url().includes("/api/items"))
      traffic.push([
        req.method(),
        new URL(req.url()).pathname,
        response.status(),
      ]);
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const fill = (label, value) =>
    page.getByLabel(label, { exact: true }).fill(value);
  const pages = process.argv.includes("--pages");
  await page.goto(
    pages
      ? "https://jithendra98.github.io/shelf-inventory/"
      : "http://127.0.0.1:4100",
  );
  await page.getByText(pages ? "Browser demo" : "Demo workspace").waitFor();
  await page.getByText("Wireless Mouse").waitFor();
  await page.evaluate(() => document.fonts.ready);
  if (!pages)
    await page.screenshot({ path: "docs/inventory.png", fullPage: true });
  await click("Next page");
  await page.getByText("Monitor Stand").waitFor();
  await click("Previous page");
  await page.getByRole("button", { name: /Low stock/ }).click();
  assert.equal(await page.locator("tbody tr").count(), 3);
  await page.getByRole("button", { name: /Total items/ }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await click("Adjust stock Wireless Mouse");
  await click("Stock out");
  await fill("Units", "3");
  await fill("Note (optional)", "Design team");
  if (!pages) await page.screenshot({ path: "docs/adjust.png" });
  await click("Close");
  const name = "Test " + Date.now();
  await click("Add item");
  await fill("Item name", name);
  await fill("SKU", "EL-001");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add item" })
    .click();
  await page.getByRole("alert").waitFor();
  await fill("SKU", "T-" + Date.now());
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add item" })
    .click();
  await click("Adjust stock " + name);
  await fill("Units", "5");
  await fill("Note (optional)", name + " received");
  await click("Save changes");
  await page
    .getByRole("row")
    .filter({ hasText: name })
    .getByText("Low stock")
    .waitFor();
  await click("Activity");
  await page.getByText(name + " received").waitFor();
  await click("Inventory");
  await click("Edit item " + name);
  await fill("Item name", name + " edited");
  await click("Save changes");
  await page.getByText(name + " edited").waitFor();
  await page.reload();
  await fill("Search inventory", name);
  await click("Delete item " + name + " edited");
  await click("Delete item");
  await page.getByText("Clear filters").waitFor();
  console.table(traffic);
} finally {
  await browser.close();
}
