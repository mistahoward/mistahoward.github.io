import { test, expect, Page } from "@playwright/test";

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
	content: [
		"I said this:",
		"",
		">\"one *two*",
		"> three\"",
		"",
		"## After the quote",
		"A broken `main` and `List<string> **x**` here.",
		"",
		"```ts",
		"const a = 1 < 2;",
		"",
		"> not a quote",
		"```",
		"## After the code",
		"5 > 3, and **bold** still works.",
		"Write _no_ snake_case_name, __ever__. [link](https://example.com/_a_/b_c_d)",
	].join("\n"),
};

const json = (body: unknown) => ({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

const mockBlog = async (page: Page) => {
	let postRequests = 0;
	await page.route("**/api/**", route => route.fulfill(json([])));
	await page.route("**/api/blog", route => route.fulfill(json([POST])));
	await page.route("**/api/blog/a-post", route => {
		postRequests++;
		return route.fulfill(json(POST));
	});
	return () => postRequests;
};

test.describe("Blog post page", () => {
	test("renders quotes, inline code and code blocks", async ({ page }) => {
		await mockBlog(page);
		await page.goto("/blog/a-post");

		const body = page.locator(".blog-post-body");
		await expect(body.locator("blockquote")).toHaveCount(1);
		await expect(body.locator("blockquote")).toHaveText("\"one twothree\"");
		await expect(body.locator("blockquote em")).toHaveText("two");
		await expect(body.locator("code:not(pre code)")).toHaveText(["main", "List<string> **x**"]);
		await expect(body.locator("pre code")).toHaveText("const a = 1 < 2;\n\n> not a quote");
		await expect(body.getByRole("heading", { level: 2 })).toHaveText(["After the quote", "After the code"]);
		await expect(body).toContainText("5 > 3, and bold still works.");
		await expect(body.locator(":scope > em")).toHaveText("no");
		await expect(body.locator(":scope > strong")).toHaveText(["bold", "ever"]);
		await expect(body).toContainText("snake_case_name");
		await expect(body.getByRole("link", { name: "link" })).toHaveAttribute("href", "https://example.com/_a_/b_c_d");
	});

	test("opens from the list at the top, without a second request", async ({ page }) => {
		const postRequests = await mockBlog(page);
		await page.goto("/blogs");
		await page.locator("#blogs").getByRole("link", { name: "A Post" }).click();

		await expect(page.getByRole("heading", { level: 1, name: "A Post" })).toBeVisible();
		expect(await page.evaluate(() => window.scrollY)).toBe(0);
		expect(postRequests()).toBe(0);
	});
});
