import { test, expect, Page } from "@playwright/test";
import { parseHighlights } from "../../frontend/src/utils/highlights";

// The nav and footer carry links with names like the section's own buttons, so every
// locator here is scoped to the #projects section.
const DESKTOP_VIEWPORT = { width: 1280, height: 800 };
const MOBILE_VIEWPORT = { width: 375, height: 667 };

// Eight made-up projects in API order (newest first within each type). With the default
// "All" filter the list sorts professional, personal, academic:
//   ordered: Alpha Board, Beacon API, Delta Dashboard (featured), Echo Engine,
//            Harbor Hub, Ivy Insights, Jasper Journal, Cobalt CLI
//   featured: Delta Dashboard (has the newest image, 2025-06-01)
//   grid: Alpha Board, Beacon API, Echo Engine
//   rows: Harbor Hub, Ivy Insights, Jasper Journal, then Cobalt CLI past "Show all"
const PROJECTS = [
	{
		id: 1,
		name: "Alpha Board",
		description: "A kanban board the team uses to plan sprints. It keeps columns, cards and drag and drop out of the way.\nIt also exports a weekly summary email.",
		projectType: "professional",
		githubUrl: "",
		technologies: "SiReact, TypeScript",
		createdAt: "2025-08-01 09:00:00",
		updatedAt: "2025-08-01 09:00:00",
	},
	{
		id: 2,
		name: "Beacon API",
		description: "A small REST API that aggregates uptime data for the team's services.\nIt caches results so the dashboard stays quick.",
		projectType: "professional",
		githubUrl: "https://github.com/mistahoward/beacon-api",
		technologies: "TypeScript, Node.js, Docker",
		createdAt: "2025-07-01 09:00:00",
		updatedAt: "2025-07-01 09:00:00",
	},
	{
		id: 3,
		name: "Delta Dashboard",
		description: "A home dashboard for the household: chores, groceries and the weather on one screen.\nIt pulls everything together with a couple of scheduled scripts.",
		projectType: "personal",
		githubUrl: "https://github.com/mistahoward/delta-dashboard",
		liveUrl: "https://example.com/demo",
		imageUrl: "https://example.com/b.png",
		technologies: "SiReact, TypeScript, Docker",
		createdAt: "2025-06-01 09:00:00",
		updatedAt: "2025-06-01 09:00:00",
	},
	{
		id: 4,
		name: "Cobalt CLI",
		description: "A command line tool that scaffolds new project folders from a template.\nIt writes the README and initialises git in one step.",
		projectType: "academic",
		githubUrl: "https://github.com/mistahoward/cobalt-cli",
		technologies: "Python",
		createdAt: "2025-06-15 09:00:00",
		updatedAt: "2025-06-15 09:00:00",
	},
	{
		id: 5,
		name: "Echo Engine",
		description: "A tiny static site generator for the family blog.\nMarkdown in, pages out, no fuss.",
		projectType: "personal",
		githubUrl: "https://github.com/mistahoward/echo-engine",
		imageUrl: "https://example.com/a.png",
		technologies: "Python, Markdown",
		createdAt: "2025-03-01 09:00:00",
		updatedAt: "2025-03-01 09:00:00",
	},
	{
		id: 6,
		name: "Harbor Hub",
		description: "The plan view groups courses by week and remembers what is due.\nReminder emails go out each Sunday night before the week starts.",
		projectType: "personal",
		githubUrl: "",
		technologies: "SiReact, TypeScript",
		createdAt: "2025-05-01 09:00:00",
		updatedAt: "2025-05-01 09:00:00",
	},
	{
		id: 7,
		name: "Ivy Insights",
		description: "A notebook of charts about reading habits.\nIt parses Goodreads exports and draws the trends.",
		projectType: "personal",
		githubUrl: "",
		technologies: "Python, D3.js",
		createdAt: "2025-04-01 09:00:00",
		updatedAt: "2025-04-01 09:00:00",
	},
	{
		id: 8,
		name: "Jasper Journal",
		description: "A journaling app with daily prompts and a searchable archive.\nEntries stay on the device.",
		projectType: "personal",
		githubUrl: "https://github.com/mistahoward/jasper-journal",
		technologies: "SiReact, TypeScript, Docker",
		createdAt: "2025-02-01 09:00:00",
		updatedAt: "2025-02-01 09:00:00",
	},
];

// One pixel of transparent PNG, so the featured card's images load without leaving the machine.
const TINY_PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

// The projects list plus everything the badge lookups and images would fetch outside.
const mockProjects = async (page: Page, projects: object[] = PROJECTS) => {
	await page.route("**/api/projects", route =>
		route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify(projects),
		})
	);
	// ProjectBadges calls these for the stars and NuGet badges; answer them locally.
	await page.route("**/api/github/**", route => route.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
	await page.route("**api.github.com/repos/**", route => route.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
	await page.route("**azuresearch-usnc.nuget.org/**", route => route.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
	await page.route("**/example.com/**", route => route.fulfill({ status: 200, contentType: "image/png", body: TINY_PNG }));
};

const RESULTS = "90% | faster page loads\n40+ | unit tests\nLive | uptime updates";

// The same projects with highlights added by name, and optionally with no images.
const withHighlights = (byName: Record<string, string>, { images = true } = {}) =>
	PROJECTS.map(project => ({ ...project, ...(images ? {} : { imageUrl: "" }), highlights: byName[project.name] ?? null }));

test.describe("parseHighlights", () => {
	test("reads one result per line, up to three", () => {
		expect(parseHighlights("90% | faster\r\n\r\n | no value\nLive\n A | b | c \nD | dropped")).toEqual([
			{ value: "90%", label: "faster" },
			{ value: "Live", label: "" },
			{ value: "A", label: "b | c" },
		]);
	});

	test("gives nothing for a project without any", () => {
		for (const empty of [undefined, null, "", " \n "]) expect(parseHighlights(empty)).toEqual([]);
	});
});

test.describe("Projects", () => {
	test("the section head shows 'Things I've built' as an h2", async ({ page }) => {
		await mockProjects(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		await expect(page.locator("#projects").getByRole("heading", { level: 2, name: "Things I've built" })).toBeVisible();
	});

	test("the featured card is the newest project with an image", async ({ page }) => {
		await mockProjects(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		const featured = page.locator("#projects .project-featured");
		await expect(featured.getByRole("heading", { level: 3, name: "Delta Dashboard" })).toBeVisible();
		await expect(featured).toContainText("Featured · Personal");
		// The other project with an image is older, so it is not the featured card.
		await expect(page.locator("#projects .project-card").getByRole("heading", { name: "Echo Engine" })).toBeVisible();
	});

	test("three cards, three rows and a 'Show all 8 projects' button that reveals the fourth row", async ({ page }) => {
		await mockProjects(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		const projects = page.locator("#projects");
		await expect(projects.locator(".projects-grid > .project-card")).toHaveCount(3);
		await expect(projects.locator(".projects-rows > .project-row-item")).toHaveCount(3);

		const showAll = projects.getByRole("button", { name: "Show all 8 projects" });
		await expect(showAll).toBeVisible();
		await showAll.click();

		await expect(projects.locator(".projects-rows > .project-row-item")).toHaveCount(4);
		await expect(projects.getByRole("button", { name: "Show fewer" })).toBeVisible();
	});

	test("the Personal filter shows only personal projects and resets 'Show all'", async ({ page }) => {
		await mockProjects(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		const projects = page.locator("#projects");

		// Expand first, so the reset has something to reset.
		await projects.getByRole("button", { name: "Show all 8 projects" }).click();
		await expect(projects.locator(".projects-rows > .project-row-item")).toHaveCount(4);

		await projects.locator(".filter-option", { hasText: "Personal" }).click();

		// Five personal projects: one featured, three grid cards, one row.
		await expect(projects.locator(".project-featured")).toHaveCount(1);
		await expect(projects.locator(".projects-grid > .project-card")).toHaveCount(3);
		await expect(projects.locator(".projects-rows > .project-row-item")).toHaveCount(1);

		// Every visible type label reads "Personal".
		const typeLabels = projects.locator(".project-type");
		await expect(typeLabels).toHaveCount(3);
		for (const label of await typeLabels.all()) {
			await expect(label).toHaveText("Personal");
		}
		await expect(projects.locator(".project-featured-kicker")).toHaveText("Featured · Personal");

		// Back to "All": the collapsed preview returns, proving showAll was reset.
		await projects.locator(".filter-option", { hasText: "All" }).click();
		await expect(projects.getByRole("button", { name: "Show all 8 projects" })).toBeVisible();
		await expect(projects.locator(".projects-rows > .project-row-item")).toHaveCount(3);
	});

	test("searching for a unique name leaves only that project", async ({ page }) => {
		await mockProjects(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		const projects = page.locator("#projects");
		await projects.locator("#project-search").fill("Harbor Hub");

		await expect(projects.locator(".project-card")).toHaveCount(1);
		await expect(projects.locator(".project-card").getByRole("heading", { level: 3, name: "Harbor Hub" })).toBeVisible();
		// Harbor Hub has no image, so there is no featured card, and it fills the grid alone.
		await expect(projects.locator(".project-featured")).toHaveCount(0);
		await expect(projects.locator(".project-row-item")).toHaveCount(0);
	});

	test("opening a row shows the full description", async ({ page }) => {
		await mockProjects(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		const projects = page.locator("#projects");
		const rowButton = projects.getByRole("button", { name: /Harbor Hub/ });
		await expect(rowButton).toHaveAttribute("aria-expanded", "false");

		await rowButton.click();

		await expect(rowButton).toHaveAttribute("aria-expanded", "true");
		await expect(projects.getByText("The plan view groups courses by week", { exact: false })).toBeVisible();
		await expect(projects.getByText("Reminder emails go out each Sunday night", { exact: false })).toBeVisible();
	});

	test("with no images at all, the newest project still gets the featured card", async ({ page }) => {
		await mockProjects(
			page,
			PROJECTS.map(project => ({ ...project, imageUrl: "" }))
		);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		const featured = page.locator("#projects .project-featured");
		await expect(featured.getByRole("heading", { level: 3, name: "Alpha Board" })).toBeVisible();
		await expect(featured.locator(".project-featured-panel-icon")).toHaveCount(2);
		await expect(featured.locator("img")).toHaveCount(0);
	});

	test("an opened card shows its whole image", async ({ page }) => {
		await mockProjects(page);
		const wide = '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="1600" height="1000" fill="#f97316"/></svg>';
		await page.route("**/example.com/**", route => route.fulfill({ status: 200, contentType: "image/svg+xml", body: wide }));

		for (const width of [375, 1280]) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto("/");
			await page.locator("#projects").getByRole("button", { name: /Echo Engine/ }).first().click();

			const image = page.locator("#projects .project-image");
			await expect(image).toBeVisible();
			await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(1600);
			const box = (await image.boundingBox())!;
			expect(box.width / box.height, `at ${width}px`).toBeCloseTo(1.6, 1);
		}
	});

	test("an image that came back as a web page is asked for again, and left out if it fails twice", async ({ page }) => {
		let deployed = true;
		await mockProjects(page);
		await page.route("**/example.com/**", route =>
			deployed && route.request().url().includes("retry=")
				? route.fulfill({ status: 200, contentType: "image/png", body: TINY_PNG })
				: route.fulfill({ status: 200, contentType: "text/html", body: "<h1>Home</h1>" })
		);
		const open = () => page.locator("#projects").getByRole("button", { name: /Echo Engine/ }).first().click();
		const image = page.locator("#projects .project-image");

		await page.goto("/");
		await open();
		await expect(image).toHaveAttribute("src", /retry=/);
		await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(1);

		deployed = false;
		await page.goto("/");
		await open();
		await expect(page.locator("#projects .project-card.is-expanded")).toBeVisible();
		await expect(image).toHaveCount(0);

		// The featured card shows its panel instead, so it has no hole.
		await page.locator("#projects .project-featured").scrollIntoViewIfNeeded();
		await expect(page.locator("#projects .project-featured-panel")).toBeVisible();
		await expect(page.locator("#projects .project-featured-image")).toHaveCount(0);
	});

	test("an opened card takes its own row, stays put, and doesn't stretch the others", async ({ page }) => {
		const longText = "This sentence makes the description long enough to fill a tall card. ".repeat(40);
		await mockProjects(
			page,
			PROJECTS.map(project => (project.name === "Beacon API" ? { ...project, description: longText } : project))
		);
		await page.emulateMedia({ reducedMotion: "reduce" });

		for (const width of [375, 700, 1280]) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto("/");

			const grid = page.locator("#projects .projects-grid");
			const card = grid.locator(".project-card", { hasText: "Beacon API" });
			const neighbor = grid.locator(".project-card", { hasText: "Alpha Board" });
			await card.evaluate(element => window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - 120, behavior: "instant" }));
			const before = (await card.boundingBox())!;
			const neighborHeight = (await neighbor.boundingBox())!.height;

			await card.getByRole("button", { name: "Read more about Beacon API" }).click();
			await expect(card).toHaveClass(/is-expanded/);
			await page.waitForTimeout(200);

			const open = (await card.boundingBox())!;
			expect(Math.round(open.width), `at ${width}px`).toBe(Math.round((await grid.boundingBox())!.width));
			expect(Math.abs(open.y - before.y), `at ${width}px`).toBeLessThan(2);
			expect((await neighbor.boundingBox())!.height, `at ${width}px`).toBeLessThanOrEqual(neighborHeight + 1);

			// Closing from the bottom of the text brings the card back on screen.
			await card.getByRole("button", { name: "Show less about Beacon API" }).click();
			await page.waitForTimeout(200);
			const closed = (await card.boundingBox())!;
			expect(closed.y, `at ${width}px`).toBeGreaterThanOrEqual(0);
			expect(closed.y, `at ${width}px`).toBeLessThan(450);
		}
	});

	test("highlights lead the section in place of an image", async ({ page }) => {
		await mockProjects(page, withHighlights({ "Beacon API": RESULTS }, { images: false }));
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		// Alpha Board is newer, but has nothing to show.
		const featured = page.locator("#projects .project-featured");
		await expect(featured.getByRole("heading", { level: 3, name: "Beacon API" })).toBeVisible();
		await expect(featured.getByRole("list", { name: "Results" }).getByRole("listitem")).toHaveText([
			"90% faster page loads",
			"40+ unit tests",
			"Live uptime updates",
		]);
		await expect(featured.locator(".project-featured-panel-icon")).toHaveCount(0);
		await expect(featured.locator("img")).toHaveCount(0);
	});

	test("the newest project with an image or highlights is featured, and an image wins over highlights", async ({ page }) => {
		const featured = page.locator("#projects .project-featured");
		await page.setViewportSize(DESKTOP_VIEWPORT);

		// Delta Dashboard's image is newer than Echo Engine's highlights.
		await mockProjects(page, withHighlights({ "Echo Engine": RESULTS, "Delta Dashboard": RESULTS }));
		await page.goto("/");
		await expect(featured.getByRole("heading", { level: 3, name: "Delta Dashboard" })).toBeVisible();
		await expect(featured.locator(".project-featured-image")).toHaveCount(1);
		await expect(featured.locator(".project-highlights")).toHaveCount(0);

		// Alpha Board's highlights are newer than Delta Dashboard's image.
		await mockProjects(page, withHighlights({ "Alpha Board": RESULTS }));
		await page.goto("/");
		await expect(featured.getByRole("heading", { level: 3, name: "Alpha Board" })).toBeVisible();
		await expect(featured.locator(".project-highlights")).toBeVisible();
	});

	test("an ordinary card shows its highlights only once it is open", async ({ page }) => {
		// Alpha Board is newer, so it takes the featured card and leaves Beacon API in the grid.
		await mockProjects(page, withHighlights({ "Alpha Board": RESULTS, "Beacon API": RESULTS }));
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		const card = page.locator("#projects .projects-grid .project-card", { hasText: "Beacon API" });
		await expect(card).toBeVisible();
		await expect(card.locator(".project-highlights")).toHaveCount(0);
		await card.getByRole("button", { name: "Read more about Beacon API" }).click();
		await expect(card.getByRole("list", { name: "Results" })).toContainText("90% faster page loads");
	});

	test("a long result never makes a small phone scroll sideways", async ({ page }) => {
		await mockProjects(page, withHighlights({ "Alpha Board": `${"W".repeat(40)} | a very long result\n${"W".repeat(40)} | another\n90% | short` }));
		await page.setViewportSize({ width: 320, height: 640 });
		await page.goto("/");

		await expect(page.locator("#projects .project-highlights--hero")).toBeVisible();
		const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
		expect(overflow).toBeLessThanOrEqual(0);
	});

	test("the results are not a scroll box", async ({ page }) => {
		await mockProjects(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await page.goto("/");

		await expect(page.locator("#projects #project-results")).toHaveCSS("overflow-y", "visible");
	});

	test("on phones the page does not scroll sideways", async ({ page }) => {
		await mockProjects(page);
		await page.setViewportSize(MOBILE_VIEWPORT);
		await page.goto("/");

		await expect(page.locator("#projects .project-featured")).toBeVisible();
		const { scrollWidth, innerWidth } = await page.evaluate(() => ({
			scrollWidth: document.documentElement.scrollWidth,
			innerWidth: window.innerWidth,
		}));
		expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
	});
});