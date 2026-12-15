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

const makePost = (id: number, title: string, publishedAt: string, extra?: { content?: string; tags?: string[] }) => ({
	id,
	title,
	slug: title.toLowerCase().replace(/\s+/g, "-"),
	content: "A short post.",
	excerpt: "",
	published: true,
	createdAt: publishedAt,
	updatedAt: publishedAt,
	publishedAt,
	tags: [],
	...extra,
});

// Number 1 is the oldest post, so post-four is the newest and has the number 04.
const LONG_CONTENT = Array.from({ length: 60 }, (_, i) => `Paragraph ${i + 1} has enough words to make the page long.`).join("\n\n");

const LAYOUT_POSTS = [
	makePost(1, "Post One", "2026-01-10"),
	makePost(2, "Post Two", "2026-02-01"),
	makePost(3, "Post Three", "2026-02-20"),
	makePost(4, "Post Four", "2026-03-05", { content: LONG_CONTENT, tags: ["AI", "Career"] }),
];

const mockLayoutBlog = async (page: Page) => {
	await page.route("**/api/**", route => route.fulfill(json([])));
	await page.route("**/api/blog", route => route.fulfill(json(LAYOUT_POSTS)));
	await page.route("**/api/blog/*", route => {
		const slug = decodeURIComponent(new URL(route.request().url()).pathname.replace("/api/blog/", ""));
		const post = LAYOUT_POSTS.find(item => item.slug === slug);
		return post ? route.fulfill(json(post)) : route.fulfill({ ...json({}), status: 404 });
	});
};

test.describe("Blog post layout", () => {
	test("header shows the post number, long date, reading time and topics", async ({ page }) => {
		await mockLayoutBlog(page);
		await page.goto("/blog/post-four");

		await expect(page.locator(".post-num-value")).toHaveText("04");
		await expect(page.locator(".post-facts time")).toHaveText("March 5, 2026");
		await expect(page.locator(".post-facts dd").nth(1)).toContainText("min");
		await expect(page.getByRole("list", { name: "Topics" }).locator("li")).toHaveText(["AI", "Career"]);
	});

	test("Keep reading offers the next two older posts, newest first", async ({ page }) => {
		await mockLayoutBlog(page);
		await page.goto("/blog/post-four");

		const region = page.getByRole("region", { name: "Keep reading" });
		await expect(region.locator("a.post-keep-link")).toHaveText(["Post Three", "Post Two"]);
	});

	test("the oldest post offers newer posts, closest first", async ({ page }) => {
		await mockLayoutBlog(page);
		await page.goto("/blog/post-one");

		const region = page.getByRole("region", { name: "Keep reading" });
		await expect(region.locator("a.post-keep-link")).toHaveText(["Post Two", "Post Three"]);
	});

	test("clicking a Keep reading link opens that post at the top", async ({ page }) => {
		await mockLayoutBlog(page);
		await page.goto("/blog/post-four");

		await page.getByRole("region", { name: "Keep reading" }).getByRole("link", { name: "Post Three" }).click();

		await expect(page.getByRole("heading", { level: 1, name: "Post Three" })).toBeVisible();
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
		await expect(page.getByRole("heading", { level: 1, name: "Post Four" })).toHaveCount(0);
	});

	test("a failed list leaves the post readable, without a number or Keep reading", async ({ page }) => {
		await mockLayoutBlog(page);
		await page.route("**/api/blog", route => route.fulfill({ status: 500, contentType: "application/json", body: "{}" }));
		await page.goto("/blog/post-two");

		await expect(page.getByRole("heading", { level: 1, name: "Post Two" })).toBeVisible();
		await expect(page.locator(".blog-post-body")).toContainText("A short post.");
		await expect(page.locator(".post-num")).toHaveCount(0);
		await expect(page.getByRole("region", { name: "Keep reading" })).toHaveCount(0);
		await expect(page.getByText("Blog post not found.")).toHaveCount(0);
	});

	test("an unknown slug shows the not-found error and the back link", async ({ page }) => {
		await mockLayoutBlog(page);
		await page.goto("/blog/no-such-post");

		await expect(page.getByText("Blog post not found.")).toBeVisible();
		await expect(page.getByRole("link", { name: "All posts" })).toHaveAttribute("href", "/blogs");
	});

	test("the rail stays pinned and the progress bar fills while scrolling", async ({ page }) => {
		await mockLayoutBlog(page);
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/blog/post-four");

		await page.evaluate(() => window.scrollTo({ top: 1500, behavior: "instant" }));

		const railY = async () => {
			const box = await page.locator(".post-rail").boundingBox();
			return box ? box.y : -1;
		};
		await expect.poll(railY).toBeGreaterThanOrEqual(60);
		await expect.poll(railY).toBeLessThanOrEqual(200);
		await expect
			.poll(async () => page.locator(".post-progress span").evaluate(el => el.getBoundingClientRect().width))
			.toBeGreaterThan(0);
	});

	test("at phone width nothing overflows and the rail extras are hidden", async ({ page }) => {
		await mockLayoutBlog(page);
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto("/blog/post-four");

		await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
		await expect(page.locator(".post-progress")).toBeHidden();
		await expect(page.getByRole("button", { name: /Jump to comments/ })).toBeHidden();
	});

	test("the Comments heading sits below the post body, once", async ({ page }) => {
		await mockLayoutBlog(page);
		await page.goto("/blog/post-four");
		await expect(page.getByText("No comments yet")).toHaveCount(1);

		const bodyBox = await page.locator(".blog-post-body").boundingBox();
		const headingBox = await page.getByRole("heading", { level: 2, name: "Comments" }).boundingBox();
		expect(bodyBox).not.toBeNull();
		expect(headingBox).not.toBeNull();
		expect(headingBox!.y).toBeGreaterThanOrEqual(bodyBox!.y + bodyBox!.height);
	});

	test("Jump to comments focuses the Comments heading in the viewport", async ({ page }) => {
		await mockLayoutBlog(page);
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/blog/post-four");

		await page.getByRole("button", { name: /Jump to comments/ }).click();

		await expect(page.locator("#comments")).toBeFocused();
		await expect
			.poll(async () => {
				const box = await page.locator("#comments").boundingBox();
				return box !== null && box.y >= 0 && box.y < 800;
			})
			.toBe(true);
	});
});
