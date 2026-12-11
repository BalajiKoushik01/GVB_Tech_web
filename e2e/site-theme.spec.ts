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
  await page.goto("/contact");
  await expect(page.locator(".gvb-contact-editorial")).toHaveCSS("background-color", "rgb(12, 25, 40)");
  await page.goto("/careers");
  await expect(page.locator(".gvb-careers-editorial")).toHaveCSS("background-image", /132e55|19, 46, 85/);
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

test("calculator accepts typed decimals, rejects invalid drafts, and exports the estimate", async ({ page }) => {
  await page.goto("/tools/workflow-estimator");
  const hours = page.getByLabel("Hours per person, each week");
  const download = page.getByRole("button", { name: "Download scenario" });
  await hours.fill("");
  await expect(download).toBeDisabled();
  await hours.pressSequentially("2.5");
  await expect(hours).toHaveValue("2.5");
  await expect(page.locator(".gvb-estimator-primary strong")).toHaveText("180");
  await expect(download).toBeEnabled();
  const event = page.waitForEvent("download");
  await download.click();
  expect((await event).suggestedFilename()).toBe("gvb-workflow-estimate.txt");
  await page.getByRole("button", {name:"Reset"}).click();
  await expect(hours).toHaveValue("4");
  await expect(page.locator(".gvb-estimator-primary strong")).toHaveText("288");
});

test("journal search and all published article URLs work", async ({ page, request }) => {
  await page.goto("/blog");
  const articles=page.locator("a.gvb-insights-article");
  const links=await articles.evaluateAll(elements=>elements.map(element=>element.getAttribute("href")!));
  expect(links.length).toBeGreaterThan(4);
  for(const href of links){
    const response=await request.get(href);
    expect(response.status(),href).toBe(200);
    expect(await response.text()).toContain('class="gvb-longread"');
  }
  await page.getByRole("searchbox",{name:"Search articles"}).fill("website, enquiries");
  await expect(articles.first()).toContainText(/qualified enquiries/i);
  await articles.first().click();
  await expect(page.getByRole("heading",{level:1})).toContainText(/qualified enquiries/i);
  await page.getByRole("navigation",{name:"On this page"}).getByRole("link").first().click();
  await expect(page).toHaveURL(/#section-1$/);
  await page.getByRole("link",{name:"All articles"}).click();
  await expect(page).toHaveURL(/\/blog$/);
});

test("market edition uses real publication details instead of an illustrative chart", async ({page})=>{
  await page.goto("/markets");
  await expect(page.locator(".markets-edition-note time")).toBeVisible();
  await expect(page.locator(".markets-edition-note")).toContainText("not a live quote feed");
  await expect(page.locator(".markets-feature svg.lucide-arrow-up-right")).toBeVisible();
  await page.locator(".markets-feature").click();
  await expect(page).toHaveURL(/\/markets\/[a-z0-9-]+$/);
  await expect(page.locator(".markets-article h1")).toBeVisible();
});
