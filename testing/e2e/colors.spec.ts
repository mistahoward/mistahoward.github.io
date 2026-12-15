import { test, expect, Page } from "@playwright/test";

const INK = "rgb(33, 37, 41)";
const ORANGE = "rgb(249, 115, 22)";
const AMBER = "rgb(251, 191, 36)";

const POST = {
	id: 1,
	title: "A Post",
	slug: "a-post",
	excerpt: "",
	published: true,
	createdAt: "2026-01-01 10:00:00",
	updatedAt: "2026-01-01 10:00:00",
	publishedAt: "2026-01-01T10:00:00.000Z",
	tags: [],
	content: "A [link](https://example.com).",
};

const json = (body: unknown) => ({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

const openPost = async (page: Page, theme: "light" | "dark") => {
	await page.addInitScript(value => sessionStorage.setItem("bs-theme", value), theme);
	await page.route("**/api/**", route => route.fulfill(json([])));
	await page.route("**/api/blog", route => route.fulfill(json([POST])));
	await page.route("**/api/blog/a-post", route => route.fulfill(json(POST)));
	await page.goto("/blog/a-post");
};

test.describe("Approved oranges", () => {
	test("light mode: the number is orange, and links are dark with an orange underline", async ({ page }) => {
		await openPost(page, "light");

		await expect(page.locator(".post-num-value")).toHaveCSS("color", ORANGE);
		for (const link of [page.locator(".post-back"), page.locator(".blog-post-body a")]) {
			await expect(link).toHaveCSS("color", INK);
			await expect(link).toHaveCSS("text-decoration-line", "underline");
			await expect(link).toHaveCSS("text-decoration-color", ORANGE);
		}
	});

	test("dark mode keeps its amber", async ({ page }) => {
		await openPost(page, "dark");

		await expect(page.locator(".post-num-value")).toHaveCSS("color", AMBER);
		await expect(page.locator(".post-back")).toHaveCSS("color", AMBER);
	});

	test("no style uses the rejected #c2410c", async ({ page }) => {
		await openPost(page, "light");
		await expect(page.locator(".post-back")).toBeVisible();

		const { css, offenders } = await page.evaluate(() => {
			const rules = [...document.styleSheets].flatMap(sheet => {
				try {
					return [...sheet.cssRules].map(rule => rule.cssText);
				} catch {
					return []; // another site's stylesheet, which the browser won't let us read
				}
			});
			return {
				css: rules.join("\n"),
				offenders: rules.filter(rule => /#c2410c|rgb\(194, 65, 12\)/i.test(rule)),
			};
		});
		expect(css).toContain("--ui-accent-text"); // the site's own styles were read
		expect(offenders).toEqual([]);
	});
});
