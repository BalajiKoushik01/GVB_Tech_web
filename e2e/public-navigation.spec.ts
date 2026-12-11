import { expect, test } from "@playwright/test";

test("navigation has no Brochure tab, and old brochure bookmarks still resolve", async ({ page, request }) => {
    await page.goto("/");
    const nav=page.getByRole("navigation",{name:"Primary navigation"});
    await expect(nav.getByRole("link",{name:"Brochure"})).toHaveCount(0);
    await expect(page.getByRole("contentinfo").getByRole("link",{name:"Brochure"})).toHaveCount(0);
    const response=await request.get("/brochure",{maxRedirects:0});
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe("/about");
    const sitemap=await request.get("/sitemap.xml");
    expect(await sitemap.text()).not.toContain("/brochure");
    await page.goto("/brochure");
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.getByRole("link",{name:"Request the company profile"})).toHaveAttribute("href", /^mailto:info@gvbtech.in/);
});

test("internal navigation uses a visible chevron, and every main link loads", async ({ page, request }) => {
    await page.setViewportSize({width:390,height:780});
    await page.goto("/");
    await page.getByRole("button",{name:"Open menu"}).click();
    const nav=page.getByRole("navigation",{name:"Mobile navigation"});
    const links=nav.getByRole("link");
    for (const link of await links.all()) {
        const href=(await link.getAttribute("href"))!;
        expect(href).toMatch(/^\//);
        const glyph=link.locator("svg.lucide-chevron-right");
        await expect(glyph,href).toBeVisible();
        expect((await glyph.boundingBox())?.width).toBeGreaterThanOrEqual(14);
        const response=await request.get(href,{maxRedirects:0});
        expect(response.status(),href).toBe(href==="/admin/workspace"?308:200);
        if (href==="/admin/workspace") expect(response.headers().location).toBe("https://gvbtech.in/admin/workspace");
    }
    await links.filter({hasText:"Markets"}).click();
    await expect(page).toHaveURL(/\/markets$/);
});

test("Markets links both official exchanges, dates the recap and keeps recent coverage in the archive", async ({ page }) => {
    await page.goto("/markets");
    const exchanges=page.getByRole("region",{name:"Current quotes"});
    for(const [label,url] of [["NSE index watch", "https://www.nseindia.com/market-data/live-market-indices"],["BSE SENSEX","https://www.bseindices.com/indices-details/code/16"]]){
        const link=exchanges.getByRole("link",{name:label});
        await expect(link).toHaveAttribute("href",url);
        await expect(link.locator("svg.lucide-external-link")).toBeVisible();
    }
    await expect(page.locator(".markets-edition-note time")).toContainText("IST");
    await expect(page.locator(".markets-archive-row[href$='2026-12-11-afternoon']")).toBeVisible();
    await expect(page.locator(".markets-archive-row[href$='2026-12-10-close']")).toBeVisible();
});

test("tools and admin are reachable by keyboard and the mobile menu restores focus", async ({ page }) => {
    await page.goto("/");
    const desktop = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(desktop.getByRole("link", { name: "Admin" })).toHaveAttribute("href", "/admin/workspace");
    const tools = desktop.locator("summary");
    await tools.focus();
    await tools.press("Enter");
    await expect(desktop.getByRole("link", { name: "Workflow calculator" })).toBeVisible();
    await tools.press("Escape");
    await expect(tools).toBeFocused();
    await expect(desktop.getByRole("link", { name: "Workflow calculator" })).toBeHidden();

    await page.setViewportSize({ width: 390, height: 700 });
    const menu = page.getByRole("button", { name: "Open menu" });
    await menu.focus();
    await menu.press("Enter");
    const mobile = page.getByRole("navigation", { name: "Mobile navigation" });
    await expect(mobile.getByRole("link", { name: "Admin" })).toHaveAttribute("href", "/admin/workspace");
    const contact = mobile.getByRole("link", { name: "Start a conversation" });
    await expect(contact).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(contact).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
    await expect(mobile).toBeHidden();
});
