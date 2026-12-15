import { test, expect, Page } from "@playwright/test";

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
const mockProjects = async (page: Page) => {
	await page.route("**/api/projects", route =>
		route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify(PROJECTS),
		})
	);
	// ProjectBadges calls these for the stars and NuGet badges; answer them locally.
	await page.route("**/api/github/**", route => route.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
	await page.route("**api.github.com/repos/**", route => route.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
	await page.route("**azuresearch-usnc.nuget.org/**", route => route.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
	await page.route("**example.com/**", route => route.fulfill({ status: 200, contentType: "image/png", body: TINY_PNG }));
};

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