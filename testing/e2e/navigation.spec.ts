import { test, expect } from "@playwright/test";

// The desktop nav links are hidden below 576px, so tests that use them set a
// desktop viewport first (the config also runs mobile device projects).
const DESKTOP_VIEWPORT = { width: 1280, height: 800 };
const MOBILE_VIEWPORT = { width: 375, height: 667 };

const NAV_LINKS = [
	{ label: "About", path: "/about" },
	{ label: "Projects", path: "/projects" },
	{ label: "Pet Dex", path: "/pet-dex" },
	{ label: "Blog", path: "/blogs" },
];

test.describe("Navigation", () => {
	test("clicking each nav link changes the route and marks the link current", async ({ page }) => {
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		// The footer has its own navigation landmark, so scope by its label.
		const mainNav = page.getByRole("navigation", { name: "Main" });

		for (const link of NAV_LINKS) {
			const navLink = mainNav.getByRole("button", { name: link.label, exact: true });
			await navLink.click();
			await expect(page).toHaveURL(new RegExp(`${link.path}$`));
			await expect(navLink).toHaveAttribute("aria-current", "page");
		}
	});

	test("mobile menu opens from the hamburger", async ({ page }) => {
		await page.setViewportSize(MOBILE_VIEWPORT);
		await page.goto("/");

		const hamburger = page.getByRole("button", { name: "Open menu" });
		await expect(hamburger).toBeVisible();
		await hamburger.click();

		const overlay = page.locator(".navbar-mobile-menu");
		await expect(overlay).toBeVisible();

		for (const link of NAV_LINKS) {
			await expect(overlay.getByRole("button", { name: link.label, exact: true })).toBeVisible();
		}
	});

	test("mobile menu fills the screen, and closes from the button, Escape or a link", async ({ page }) => {
		await page.setViewportSize(MOBILE_VIEWPORT);
		await page.goto("/");

		const menu = page.locator(".navbar-mobile-menu");
		const openButton = page.getByRole("button", { name: "Open menu" });

		await openButton.click();
		// Let the short opening animation finish before measuring.
		await menu.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)));
		const box = await menu.boundingBox();
		expect(box?.x).toBe(0);
		expect(box?.width).toBe(MOBILE_VIEWPORT.width);
		expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(MOBILE_VIEWPORT.height);
		await expect(menu.getByRole("link", { name: "Resume" })).toHaveAttribute("href", "/resume.pdf");
		await expect(page.locator("body")).toHaveCSS("overflow", "hidden");

		await page.getByRole("button", { name: "Close menu" }).click();
		await expect(menu).toHaveCount(0);
		await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");

		await openButton.click();
		await page.keyboard.press("Escape");
		await expect(menu).toHaveCount(0);
		await expect(openButton).toBeFocused();

		await openButton.click();
		await menu.getByRole("button", { name: "Projects", exact: true }).click();
		await expect(menu).toHaveCount(0);
		await expect(page).toHaveURL(/\/projects$/);
		await expect(page.locator("#projects")).toBeInViewport();
	});

	test("footer and nav Resume link are present", async ({ page }) => {
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		const mainNav = page.getByRole("navigation", { name: "Main" });
		const resume = mainNav.getByRole("link", { name: "Resume", exact: true });
		await expect(resume).toHaveAttribute("href", "/resume.pdf");

		const footer = page.getByRole("contentinfo");
		await expect(footer).toBeVisible();
		await expect(footer.getByRole("link", { name: "Email", exact: true })).toHaveAttribute(
			"href",
			"mailto:me@jayhoward.dev"
		);
	});

	test("every Resume link downloads the PDF and stays on the page", async ({ page }) => {
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		const links = page.locator('a[href="/resume.pdf"]').and(page.locator(":visible"));
		await expect(page.locator("#contact").getByRole("link", { name: "Resume (PDF)" })).toBeVisible();
		const count = await links.count();
		expect(count).toBeGreaterThanOrEqual(3);

		for (let i = 0; i < count; i++) {
			const download = page.waitForEvent("download");
			await links.nth(i).click();
			expect((await download).suggestedFilename()).toBe("Jay-Howard-Resume.pdf");
			await expect(page).toHaveURL("/");
		}
	});

	test("should toggle theme correctly", async ({ page }) => {
		await page.goto("/");

		// The navbar renders one toggle for desktop and one for mobile; only
		// one is visible at a time, so filter to the visible one.
		const themeToggle = page.getByTestId("theme-toggle").and(page.locator(":visible"));
		await expect(themeToggle).toBeVisible();

		// Test theme toggle functionality
		await themeToggle.click();
		await expect(page.locator("html")).toHaveAttribute("data-bs-theme", "dark");
	});
});