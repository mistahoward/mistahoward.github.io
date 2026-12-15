import { test, expect, Page } from "@playwright/test";

// The desktop nav and footer carry their own links with the same names as the hero's
// icon links, so every locator here is scoped to the #home section.
const DESKTOP_VIEWPORT = { width: 1280, height: 800 };
const MOBILE_VIEWPORT = { width: 375, height: 667 };

// Two testimonials with dates the hero can sort: Ada's is the newest, so her
// initials lead the proof line's avatars.
const TESTIMONIALS = [
	{
		id: 1,
		clientName: "Ada Lovelace",
		clientTitle: "Engineer",
		clientCompany: "Analytical Engines",
		content: "Writes front ends that feel effortless.",
		rating: 5,
		createdAt: "2026-01-02 10:00:00",
		relationship: "Peer",
		status: "approved",
	},
	{
		id: 2,
		clientName: "Grace Hopper",
		clientTitle: "Engineer",
		clientCompany: "Compilers Inc",
		content: "Leads with clarity and patience.",
		rating: 5,
		createdAt: "2026-01-01 10:00:00",
		relationship: "Direct Report",
		status: "approved",
	},
];

const mockTestimonials = async (page: Page) => {
	await page.route("**/api/testimonials", route =>
		route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify(TESTIMONIALS),
		})
	);
};

test.describe("Hero", () => {
	test("shows the headline", async ({ page }) => {
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		await expect(page.locator("#home").getByRole("heading", { level: 1, name: "Hey, I'm Jay." })).toBeVisible();
	});

	test("'See my work' routes to /projects", async ({ page }) => {
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		await page.locator("#home").getByRole("button", { name: "See my work" }).click();
		await expect(page).toHaveURL(new RegExp(`/projects$`));
	});

	test("the proof line has GitHub, LinkedIn, Email and Resume links", async ({ page }) => {
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		const home = page.locator("#home");

		const github = home.getByRole("link", { name: "GitHub", exact: true });
		await expect(github).toHaveAttribute("href", "https://github.com/mistahoward");
		await expect(github).toHaveAttribute("target", "_blank");
		await expect(github).toHaveAttribute("rel", "noopener noreferrer");

		const linkedin = home.getByRole("link", { name: "LinkedIn", exact: true });
		await expect(linkedin).toHaveAttribute("href", "https://linkedin.com/in/jalexhoward");
		await expect(linkedin).toHaveAttribute("target", "_blank");
		await expect(linkedin).toHaveAttribute("rel", "noopener noreferrer");

		const email = home.getByRole("link", { name: "Email", exact: true });
		await expect(email).toHaveAttribute("href", "mailto:me@jayhoward.dev");

		const resume = home.getByRole("link", { name: "Resume (PDF)", exact: true });
		await expect(resume).toHaveAttribute("href", "/resume.pdf");
		await expect(resume).toHaveAttribute("download", "Jay-Howard-Resume.pdf");
	});

	test("on phones the two buttons stack and share the same full width", async ({ page }) => {
		await page.setViewportSize(MOBILE_VIEWPORT);
		await page.goto("/");

		const home = page.locator("#home");
		const seeWork = await home.getByRole("button", { name: "See my work" }).boundingBox();
		const getInTouch = await home.getByRole("link", { name: "Get in touch" }).boundingBox();

		expect(seeWork).not.toBeNull();
		expect(getInTouch).not.toBeNull();
		// Stacked: "See my work" sits above "Get in touch"...
		expect(seeWork!.y).toBeLessThan(getInTouch!.y);
		// ...and both fill the same width.
		expect(Math.round(seeWork!.width)).toBe(Math.round(getInTouch!.width));
	});

	test("on phones the portrait sits beside the headline", async ({ page }) => {
		for (const width of [320, 375, 430]) {
			await page.setViewportSize({ width, height: 800 });
			await page.goto("/");

			const title = (await page.locator("#home .home-title").boundingBox())!;
			const portrait = (await page.locator("#home .hero-portrait").boundingBox())!;
			// Side by side, without overlapping or leaving the screen...
			expect(portrait.x).toBeGreaterThanOrEqual(title.x + title.width);
			expect(portrait.x + portrait.width).toBeLessThanOrEqual(width);
			// ...and level with each other.
			const middle = title.y + title.height / 2;
			expect(Math.abs(middle - (portrait.y + portrait.height / 2))).toBeLessThan(4);
		}
	});

	test("between phone and desktop the portrait stays beside the copy", async ({ page }) => {
		for (const width of [576, 690, 767, 768, 900, 991, 992, 1039]) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto("/");

			const title = (await page.locator("#home .home-title").boundingBox())!;
			const portrait = (await page.locator("#home .hero-portrait").boundingBox())!;
			expect(portrait.x, `at ${width}px`).toBeGreaterThanOrEqual(title.x + title.width);
			expect(portrait.x + portrait.width, `at ${width}px`).toBeLessThanOrEqual(width);
			// The headline is level with some part of the portrait, not above or below it.
			const middle = title.y + title.height / 2;
			expect(middle, `at ${width}px`).toBeGreaterThan(portrait.y);
			expect(middle, `at ${width}px`).toBeLessThan(portrait.y + portrait.height);
		}
	});

	test("the proof line vouches with real testimonials", async ({ page }) => {
		await mockTestimonials(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		const vouched = page.locator("#home").getByRole("link", { name: "Vouched for by 2 coworkers" });
		await expect(vouched).toBeVisible();
		await expect(vouched).toHaveAttribute("href", "#testimonials");

		// The avatars are decorative; the newest clientName (Ada Lovelace) leads.
		await expect(page.locator("#home .hero-proof-avatar").first()).toHaveText("AL");
	});

	test("the portrait is a circle, not an oval", async ({ page }) => {
		for (const viewport of [DESKTOP_VIEWPORT, { width: 768, height: 1024 }, MOBILE_VIEWPORT]) {
			await page.setViewportSize(viewport);
			await page.goto("/");

			const portrait = await page.locator("#home .hero-portrait").boundingBox();
			expect(portrait).not.toBeNull();
			expect(Math.round(portrait!.width)).toBe(Math.round(portrait!.height));
		}
	});

	test("each page load starts on the next quote", async ({ page }) => {
		await mockTestimonials(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		const active = page.locator("#home .home-quote-item.is-active");
		await expect(active).toContainText("Ada Lovelace");
		await page.reload();
		await expect(active).toContainText("Grace Hopper");
		// Past the last one, it wraps back to the first.
		await page.reload();
		await expect(active).toContainText("Ada Lovelace");
	});

	test("the quote card rotates through the testimonials and can be paused", async ({ page }) => {
		await page.clock.install();
		await mockTestimonials(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		const active = page.locator("#home .home-quote-item.is-active");
		await expect(active).toContainText("Ada Lovelace, Analytical Engines");

		await page.clock.runFor(7000);
		await expect(active).toContainText("Grace Hopper, Compilers Inc");

		await page.getByRole("button", { name: "Pause testimonials" }).click();
		// Move away, so it's the pause that stops it and not the hover.
		await page.mouse.move(0, 0);
		await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
		await page.clock.runFor(21000);
		await expect(active).toContainText("Grace Hopper, Compilers Inc");
	});
});