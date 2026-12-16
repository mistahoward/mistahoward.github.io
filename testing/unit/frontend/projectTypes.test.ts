import { describe, it, expect } from "@jest/globals";
import { PROJECT_TYPE_FILTERS, projectTypeOptions } from "../../../frontend/src/utils/projectTypes";
import { Project } from "../../../frontend/src/types/data-manager.types";

const project = (projectType: string): Project => ({
	id: 1,
	name: "Test project",
	projectType,
	githubUrl: "",
	createdAt: "2025-01-01 00:00:00",
	updatedAt: "2025-01-01 00:00:00",
});

describe("projectTypeOptions", () => {
	it("counts each type in a mixed list, with All first and counting everything", () => {
		const projects = [
			project("professional"),
			project("personal"),
			project("professional"),
			project("academic"),
		];

		expect(projectTypeOptions(projects)).toEqual([
			{ value: "all", label: "All", count: 4 },
			{ value: "personal", label: "Personal", count: 1 },
			{ value: "professional", label: "Professional", count: 2 },
			{ value: "academic", label: "Academic", count: 1 },
		]);
		expect(PROJECT_TYPE_FILTERS.map(filter => filter.value)).toEqual(["all", "personal", "professional", "academic"]);
	});

	it("matches an upper-case projectType to its lower-case filter", () => {
		const projects = [project("Professional"), project("PERSONAL"), project("academic")];

		const options = projectTypeOptions(projects);
		expect(options.find(option => option.value === "professional")!.count).toBe(1);
		expect(options.find(option => option.value === "personal")!.count).toBe(1);
		expect(options.find(option => option.value === "academic")!.count).toBe(1);
		expect(options.find(option => option.value === "all")!.count).toBe(3);
	});

	it("counts zero everywhere for an empty list", () => {
		expect(projectTypeOptions([])).toEqual([
			{ value: "all", label: "All", count: 0 },
			{ value: "personal", label: "Personal", count: 0 },
			{ value: "professional", label: "Professional", count: 0 },
			{ value: "academic", label: "Academic", count: 0 },
		]);
	});
});
