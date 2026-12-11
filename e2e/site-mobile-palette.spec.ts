import { expect, test } from "@playwright/test";

test("all public main tabs use the old homepage's navy opening and light paper content", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".gvb-hero")).toHaveCSS("background-color", "rgb(12, 25, 40)");
  await expect(page.locator(".gvb-hero h1 span")).toHaveCSS("color", "rgb(180, 217, 238)");
  await expect(page.locator(".gvb-guide")).toHaveCSS("background-color", "rgb(245, 244, 239)");
  for (const path of ["/services","/portfolio","/about","/blog","/markets","/careers","/shop","/contact"]) {
    await page.goto(path);
    await expect(page.locator(".gvb-public-masthead"),path).toHaveCSS("background-color","rgb(12, 25, 40)");
    await expect(page.locator(".gvb-public-masthead h1 em"),path).toHaveCSS("color","rgb(180, 217, 238)");
    await expect(page.locator(".gvb-public-page"),path).toHaveCSS("background-color","rgb(239, 244, 251)");
  }
});

test("public routes fit narrow phones at 320, 390 and 430 pixels", async ({ page }) => {
  test.setTimeout(90000);
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/","/services","/portfolio","/about","/blog","/markets","/shop","/tools/workflow-estimator","/contact","/careers"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1").first(), path).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} at ${width}px`).toBeLessThanOrEqual(width);
    }
  }
});

test("phone menu has a reachable last link, current-page state and keyboard dismissal", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 470 });
  await page.goto("/shop");
  const toggle = page.getByRole("button", {name:"Open menu"});
  await toggle.click();
  const nav = page.getByRole("navigation",{name:"Mobile navigation"});
  await expect(nav.getByRole("link",{name:"Saree Shop"})).toHaveAttribute("aria-current","page");
  const contact = nav.getByRole("link",{name:"Start a conversation"});
  expect((await contact.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await contact.focus();
  await page.keyboard.press("Escape");
  await expect(nav).not.toBeVisible();
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(nav).not.toBeVisible();
  await expect.poll(() => page.locator("body").evaluate(el=>el.style.overflow)).not.toBe("hidden");
});

test("phone inputs stay readable and the tablet header does not crowd navigation", async ({ page }) => {
  await page.setViewportSize({width:320,height:740});
  await page.goto("/");
  await expect(page.locator(".gvb-guide-action textarea")).toHaveCSS("font-size","16px");
  await page.goto("/tools/workflow-estimator");
  await expect(page.getByLabel("Hours per person, each week")).toHaveCSS("font-size","16px");
  await page.setViewportSize({width:950,height:740});
  await expect(page.getByRole("button",{name:"Open menu"})).toBeVisible();
  await expect(page.getByRole("navigation",{name:"Primary navigation"})).not.toBeVisible();
});
