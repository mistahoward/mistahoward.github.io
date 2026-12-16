import { test, expect, type Page } from "@playwright/test";

const DESKTOP_VIEWPORT = { width: 1280, height: 800 };

// Six made-up projects in API order (newest first): two professional, two personal,
// two academic. The admin list keeps this order inside every filter.
const PROJECTS = [
	{
		id: 1,
		name: "Alpha Board",
		description: "A kanban board for planning sprints.",
		projectType: "professional",
		technologies: "SiReact, TypeScript",
		githubUrl: "",
		createdAt: "2025-08-01 09:00:00",
		updatedAt: "2025-08-01 09:00:00",
	},
	{
		id: 2,
		name: "Beacon API",
		description: "A small REST API for uptime data.",
		projectType: "personal",
		technologies: "TypeScript",
		githubUrl: "",
		createdAt: "2025-07-01 09:00:00",
		updatedAt: "2025-07-01 09:00:00",
	},
	{
		id: 3,
		name: "Cobalt CLI",
		description: "A tool that scaffolds project folders.",
		projectType: "academic",
		technologies: "Python",
		githubUrl: "",
		createdAt: "2025-06-01 09:00:00",
		updatedAt: "2025-06-01 09:00:00",
	},
	{
		id: 4,
		name: "Delta Dashboard",
		description: "A home dashboard for the household.",
		projectType: "professional",
		technologies: "SiReact",
		githubUrl: "",
		createdAt: "2025-05-01 09:00:00",
		updatedAt: "2025-05-01 09:00:00",
	},
	{
		id: 5,
		name: "Echo Engine",
		description: "A tiny static site generator.",
		projectType: "personal",
		technologies: "Python",
		githubUrl: "",
		createdAt: "2025-04-01 09:00:00",
		updatedAt: "2025-04-01 09:00:00",
	},
	{
		id: 6,
		name: "Harbor Hub",
		description: "A course plan view with reminders.",
		projectType: "academic",
		technologies: "SiReact",
		githubUrl: "",
		createdAt: "2025-03-01 09:00:00",
		updatedAt: "2025-03-01 09:00:00",
	},
];

// Every /api/ request is answered from here, so nothing reaches a real server. Anything without
// its own answer is an empty list. Playwright checks routes newest-first, so the catch-all comes first.
const mockAdminApi = async (page: Page, projects: object[] = PROJECTS) => {
	const answer = (url: string, body: object) =>
		page.route(url, route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }));
	await answer("**/api/**", []);
	await answer("**/api/content/about", { key: "about", content: "A short bio.", updatedAt: null });
	await answer("**/api/admin/auth", { token: "test-token" });
	await answer("**/api/admin/projects", projects);
};

const KONAMI_KEYS = [
	"ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a", "Enter",
];

// The Konami code from utils/konami.ts opens the panel, then the made-up secret logs in
// and the sidebar's Projects button opens the Project Management list.
const openProjectManagement = async (page: Page) => {
	await page.goto("/");
	// Keys pressed before the app is listening are lost, so enter the code again until the panel opens.
	const password = page.getByPlaceholder("Enter admin password");
	await expect(async () => {
		for (const key of KONAMI_KEYS) await page.keyboard.press(key);
		await expect(password).toBeVisible({ timeout: 1000 });
	}).toPass();
	await password.fill("test-secret");
	await page.getByRole("button", { name: "Login" }).click();
	await page.locator(".admin-modal-sidebar").getByRole("button", { name: "Projects" }).click();
};

// Every locator is scoped to the admin panel, since the page behind it has its own
// project filters and buttons.
const admin = (page: Page) => page.locator(".admin-modal-main");
const cardTitles = (page: Page) => admin(page).locator("h5.card-title");
const typeOption = (page: Page, label: string) => admin(page).locator(".filter-option", { hasText: label });

test.describe("Admin project list type filters", () => {
	test("All lists every project in the API's order", async ({ page }) => {
		await mockAdminApi(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await openProjectManagement(page);

		await expect(cardTitles(page)).toHaveText(["Alpha Board", "Beacon API", "Cobalt CLI", "Delta Dashboard", "Echo Engine", "Harbor Hub"]);
	});

	test("Professional lists only the professional ones", async ({ page }) => {
		await mockAdminApi(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await openProjectManagement(page);

		await typeOption(page, "Professional").click();

		await expect(cardTitles(page)).toHaveText(["Alpha Board", "Delta Dashboard"]);
	});

	test("the choice survives opening a project's form and pressing Cancel", async ({ page }) => {
		await mockAdminApi(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await openProjectManagement(page);

		await typeOption(page, "Professional").click();
		await admin(page).getByRole("button", { name: "Edit" }).first().click();

		// The form is open and the project being edited is left out of the list.
		await expect(admin(page).getByRole("heading", { name: "Edit Project" })).toBeVisible();
		await expect(cardTitles(page)).toHaveText(["Delta Dashboard"]);

		await admin(page).getByRole("button", { name: "Cancel" }).click();

		await expect(cardTitles(page)).toHaveText(["Alpha Board", "Delta Dashboard"]);
		await expect(admin(page).locator("input[name='admin-project-type'][value='professional']")).toBeChecked();
	});

	test("Add New Project starts on the chosen type, and on personal under All", async ({ page }) => {
		await mockAdminApi(page);
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await openProjectManagement(page);

		// With "all" chosen, the form still starts on personal.
		await admin(page).getByRole("button", { name: "Add New Project" }).click();
		await expect(admin(page).locator("select.form-select")).toHaveValue("personal");
		await admin(page).getByRole("button", { name: "Cancel" }).click();

		await typeOption(page, "Academic").click();
		await admin(page).getByRole("button", { name: "Add New Project" }).click();
		await expect(admin(page).locator("select.form-select")).toHaveValue("academic");
	});

	test("a type with no projects says so, but not while its only project is being edited", async ({ page }) => {
		await mockAdminApi(page, PROJECTS.filter(project => project.name === "Alpha Board"));
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await openProjectManagement(page);

		const empty = admin(page).getByText("No projects of this type.");
		await typeOption(page, "Academic").click();
		await expect(empty).toBeVisible();

		await typeOption(page, "Professional").click();
		await expect(cardTitles(page)).toHaveText(["Alpha Board"]);
		await admin(page).getByRole("button", { name: "Edit" }).click();
		await expect(cardTitles(page)).toHaveCount(0);
		await expect(empty).toHaveCount(0);
	});

	test("the picked project has a badge, and ticking the box saves a new pick", async ({ page }) => {
		await mockAdminApi(
			page,
			PROJECTS.map(project => ({ ...project, featuredAt: project.name === "Alpha Board" ? "2025-09-01T10:00:00.000Z" : null }))
		);
		const saved: { featured?: boolean }[] = [];
		await page.route("**/api/admin/projects/*", route => {
			if (route.request().method() === "PUT") saved.push(route.request().postDataJSON());
			return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
		});
		await page.setViewportSize(DESKTOP_VIEWPORT);
		await openProjectManagement(page);

		await expect(admin(page).locator(".badge", { hasText: "Featured" })).toHaveCount(1);
		const edit = (name: string) => admin(page).locator(".card", { hasText: name }).getByRole("button", { name: "Edit" }).click();
		const box = admin(page).getByLabel("Feature this project");
		const save = () => admin(page).getByRole("button", { name: /^(Update|Save)/ }).click();

		await edit("Alpha Board");
		await expect(box).toBeChecked();
		await admin(page).getByRole("button", { name: "Cancel" }).click();

		await edit("Delta Dashboard");
		await expect(box).not.toBeChecked();
		await box.check();
		await save();
		await expect.poll(() => saved.map(body => body.featured)).toEqual([true]);
	});
});
