import { test, expect, Page } from "@playwright/test";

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

// Opening a section's own link scrolls to it, and it has to stay there while the sections above
// it load and push the page down.
test.describe("Section links", () => {
	const PROJECTS = Array.from({ length: 8 }, (_, i) => ({
		id: i + 1,
		name: `Project ${i + 1}`,
		description: "A made-up project.",
		projectType: "personal",
		githubUrl: "",
		technologies: "TypeScript",
		createdAt: `2025-0${i + 1}-01 09:00:00`,
		updatedAt: `2025-0${i + 1}-01 09:00:00`,
	}));
	const PROJECTS_DELAY = 2500;

	test.beforeEach(async ({ page }) => {
		const json = (body: unknown) => ({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.route("**/api/**", route => route.fulfill(json([])));
		await page.route("**/api/projects", async route => {
			await new Promise(resolve => setTimeout(resolve, PROJECTS_DELAY));
			await route.fulfill(json(PROJECTS));
		});
	});

	// Just below the navbar, or as far down as the page goes for a short last section.
	const expectAtSection = (page: Page, id: string) =>
		expect
			.poll(() =>
				page.locator(`#${id}`).evaluate(element => {
					const navbar = document.querySelector<HTMLElement>(".custom-navbar")!.offsetHeight;
					const offBy = element.getBoundingClientRect().top - navbar - 8;
					const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
					return Math.abs(offBy) <= 2 || (atBottom && offBy > 0);
				})
			)
			.toBe(true);

	for (const id of ["pet-dex", "blogs"]) {
		test(`/${id} stays on its section after the projects above it load`, async ({ page }) => {
			await page.goto(`/${id}`);
			await expect(page.locator("#projects").getByText("Project 8").first()).toBeAttached();
			await expectAtSection(page, id);
		});
	}

	for (const viewport of [DESKTOP_VIEWPORT, MOBILE_VIEWPORT]) {
		test(`clicking the current section's link again scrolls back to it at ${viewport.width}px`, async ({ page }) => {
			await page.setViewportSize(viewport);
			await page.goto("/pet-dex");
			await expect(page.locator("#projects").getByText("Project 8").first()).toBeAttached();
			await expectAtSection(page, "pet-dex");

			await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
			if (viewport === MOBILE_VIEWPORT) await page.getByRole("button", { name: "Open menu" }).click();
			await page
				.getByRole("navigation", { name: "Main" })
				.getByRole("button", { name: "Pet Dex", exact: true })
				.click();
			await expectAtSection(page, "pet-dex");
		});
	}

	test("scrolling away before the page finishes loading isn't undone", async ({ page }) => {
		await page.goto("/pet-dex");
		await expectAtSection(page, "pet-dex");
		// Near the edge, since the Pet Dex's own list scrolls under the pointer.
		await page.mouse.move(10, 400);
		await page.mouse.wheel(0, -5000);
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

		await expect(page.locator("#projects").getByText("Project 8").first()).toBeAttached();
		await page.waitForTimeout(500);
		expect(await page.evaluate(() => window.scrollY)).toBe(0);
	});
});
