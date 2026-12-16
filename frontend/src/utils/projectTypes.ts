import { Project } from "../types/data-manager.types";

// The type filters shared by the site's Projects section and the admin project list.
export const PROJECT_TYPE_FILTERS = [
	{ value: "all", label: "All" },
	{ value: "personal", label: "Personal" },
	{ value: "professional", label: "Professional" },
	{ value: "academic", label: "Academic" },
];

// Each filter with the number of projects it would show. "All" counts everything;
// the projectType is compared in lower case, so mixed casing still matches.
export const projectTypeOptions = (projects: Project[]) =>
	PROJECT_TYPE_FILTERS.map(({ value, label }) => ({
		value,
		label,
		count: value === "all" ? projects.length : projects.filter(project => project.projectType.toLowerCase() === value).length,
	}));
