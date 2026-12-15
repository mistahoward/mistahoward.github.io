import { test, expect, type Page } from "@playwright/test";

const post = (id: number, title: string, tags: string[]) => ({
	id,
	title,
	slug: `post-${id}`,
	content: "Some words.",
	excerpt: "An excerpt.",
	published: true,
	publishedAt: `2026-0${id}-01T12:00:00.000Z`,
	createdAt: `2026-0${id}-01T12:00:00.000Z`,
	tags,
});

const openBlog = async (page: Page) => {
	const json = (body: unknown) => ({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
	await page.route("**/api/**", route => route.fulfill(json([])));
	await page.route("**/api/blog", route =>
		route.fulfill(json([post(1, "First", ["AI", "Cats"]), post(2, "Second", ["AI", "ADHD"]), post(3, "Third", ["ADHD"]), post(4, "Fourth", [])]))
	);
	await page.goto("/blogs");
	return page.locator("#blogs");
};

test.describe("Blog topics", () => {
	test("only tags shared by two or more posts become tabs", async ({ page }) => {
		const blog = await openBlog(page);
		await expect(blog.locator(".filter-option > span:first-of-type")).toHaveText(["All", "ADHD", "AI"]);
		// The single-use tag still shows on its post.
		await expect(blog.locator(".topic-list").getByText("Cats", { exact: true })).toBeVisible();
	});

	test("a tab filters the posts, and a single-use tag is still searchable", async ({ page }) => {
		const blog = await openBlog(page);
		await blog.locator(".filter-option", { hasText: "ADHD" }).click();
		await expect(blog.locator(".blogs-link")).toHaveText(["Third", "Second"]);

		await blog.getByRole("button", { name: "Clear" }).click();
		await blog.getByPlaceholder("Search posts").fill("cats");
		await expect(blog.locator(".blogs-link")).toHaveText(["First"]);
	});
});
