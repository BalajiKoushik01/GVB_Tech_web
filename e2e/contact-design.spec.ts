import { expect, test, type Page } from "@playwright/test";

const whatsapp = "https://wa.me/919381958045";
async function fillEnquiry(page: Page) {
    await page.getByLabel("Full name").fill("Test Designer");
    await page.getByLabel("Email address", { exact: false }).fill("designer@example.com");
    await page.getByLabel("What are you working on?").fill("We are comparing workflow options for our team.");
}

test("WhatsApp and telephone have distinct icons and correct contact links", async ({ page }) => {
    await page.goto("/contact?service=web-app");
    const channels = page.getByRole("complementary", { name: "Contact us directly" });
    const chat = channels.getByRole("link", { name: /chat on whatsapp/i });
    await expect(chat.locator('svg[data-contact-icon="whatsapp"] path')).toHaveCount(1);
    await expect(chat).toHaveAttribute("href", whatsapp);
    await expect(chat).toHaveAttribute("rel", "noopener noreferrer");
    const call = channels.getByRole("link", { name: /phone/i });
    await expect(call).toHaveAttribute("href", "tel:+919381958045");
    await expect(call.locator("svg.lucide-phone")).toHaveCount(1);
    await expect(channels.getByRole("link", { name: /info@gvbtech.in/i })).toHaveAttribute("href", "mailto:info@gvbtech.in");
    await expect(page.getByRole("combobox",{name:"Area of work"})).toHaveValue("web-app");
    await expect(page.getByRole("contentinfo").getByRole("link",{name:"WhatsApp"})).toHaveAttribute("href", whatsapp);
});

test("contact matches the original homepage colors and has a visible mobile WhatsApp shortcut", async ({ page }) => {
    await page.goto("/");
    const hero = await page.locator(".gvb-hero").evaluate(el => getComputedStyle(el).backgroundColor);
    const headingAccent = await page.locator(".gvb-hero h1 span").evaluate(el=>getComputedStyle(el).color);
    const paper = await page.locator(".gvb-guide").evaluate(el=>getComputedStyle(el).backgroundColor);
    await page.setViewportSize({width:320,height:720});
    await page.goto("/contact");
    await expect(page.locator(".gvb-public-masthead")).toHaveCSS("background-color",hero);
    await expect(page.locator(".gvb-public-masthead h1 em")).toHaveCSS("color",headingAccent);
    await expect(page.locator(".gvb-contact-form-panel")).toHaveCSS("background-color",paper);
    await expect(page.getByRole("heading",{name:"Send a project enquiry"})).toHaveCSS("color","rgb(11, 26, 48)");
    await expect(page.locator(".gvb-contact-mobile-chat")).toBeInViewport();
    await expect(page.locator(".gvb-contact-mobile-chat")).toHaveAttribute("href",whatsapp);
    await expect(page.getByLabel("Email address",{exact:false})).toHaveCSS("font-size","16px");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("enquiry submission displays a receipt without changing the endpoint or draft fallback", async ({ page }) => {
    let attempts = 0;
    await page.route("**/api/contact", async route => {
        expect(route.request().method()).toBe("POST");
        expect(route.request().postDataJSON()).toMatchObject({name:"Test Designer",service:"web-app"});
        if (++attempts === 1) await route.fulfill({status:503,json:{success:false}});
        else await route.fulfill({json:{success:true,reference:"GVB-TEST"}});
    });
    await page.goto("/contact?service=web-app");
    await fillEnquiry(page);
    await page.getByRole("button",{name:"Send enquiry"}).click();
    await expect(page.getByRole("region",{name:"Send a project enquiry"}).getByRole("alert")).toContainText("The form did not send");
    const fallback = page.getByRole("link",{name:"Open WhatsApp with your draft"});
    const destination = new URL((await fallback.getAttribute("href"))!);
    expect(destination.origin+destination.pathname).toBe(whatsapp);
    expect(destination.searchParams.get("text")).toContain("We are comparing workflow options");
    await expect(page.getByLabel("Full name")).toHaveValue("Test Designer");
    await page.getByRole("button",{name:"Send enquiry"}).click();
    await expect(page.getByRole("status")).toContainText("GVB-TEST");
    await expect(page.getByRole("link",{name:"Open WhatsApp with your draft"})).toHaveCount(0);
});
