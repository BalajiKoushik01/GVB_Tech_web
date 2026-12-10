import { expect, test } from "@playwright/test";

test("homepage choices update the guide without pretending to navigate", async ({ page }) => {
  await page.goto("/");
  const group = page.getByRole("group", { name: "Select a business challenge" });
  const first = group.getByRole("button", { name: /Too much manual work/ });
  const second = group.getByRole("button", { name: /Data is difficult to trust/ });
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await expect(group.locator(".lucide-arrow-up-right")).toHaveCount(0);
  await second.focus();
  await second.press("Enter");
  await expect(second).toHaveAttribute("aria-pressed", "true");
  await expect(first).toHaveAttribute("aria-pressed", "false");
  await expect(group.locator(".gvb-guide-selection svg")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Every team has a report. Nobody has the same answer." })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Use the interactive project guide." }).click();
  await expect(page).toHaveURL(/#project-guide$/);
  await expect(page.getByRole("heading", { name: "What would you like to improve?" })).toBeInViewport();
  await page.getByRole("link", { name: "Discuss your project" }).click();
  await expect(page).toHaveURL(/\/contact$/);
});

test("desktop sections use the same homepage paper and ink", async ({ page }) => {
  await page.goto("/");
  const paper = await page.locator(".gvb-intro").evaluate(el => getComputedStyle(el).backgroundColor);
  const ink = await page.locator(".gvb-premium").evaluate(el => getComputedStyle(el).backgroundColor);
  expect(paper).toBe("rgb(239, 244, 251)");
  expect(ink).toBe("rgb(8, 19, 35)");
  const pages = [
    ["/services", ".gvb-practice", paper],
    ["/services/custom-software-development", ".gvb-practice", paper],
    ["/portfolio", ".gvb-work", paper],
    ["/about", ".gvb-about-editorial", paper],
    ["/blog", ".gvb-journal", paper],
    ["/tools/workflow-estimator", ".gvb-estimator", paper],
    ["/tools/weavecore", ".studio", paper],
    ["/markets", ".markets-page", ink],
    ["/brochure", ".gvb-brochure-page", ink],
    ["/shop", ".gvb-premium", ink],
    ["/predictor", ".apex-page-wrapper", ink],
  ];
  for (const [path, selector, color] of pages) {
    await page.goto(path);
    await expect(page.locator(selector)).toHaveCSS("background-color", color);
  }
  for (const [path, selector] of [["/contact", ".gvb-contact-editorial"], ["/careers", ".gvb-careers-editorial"]]) {
    await page.goto(path);
    await expect(page.locator(selector)).toHaveCSS("background-image", /132e55|19, 46, 85/);
  }
});
test("mobile navigation reaches themed pages without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const nav = page.getByRole("navigation", { name: "Mobile navigation" });
  await nav.getByRole("link", { name: "Markets" }).click();
  await expect(page).toHaveURL(/\/markets$/);
  await expect(nav).not.toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
