import { useEffect, useState, useMemo } from "preact/hooks";
import { fetchItems } from "../../utils/crud";
import { Project } from "../../types/data-manager.types";
import { LoadingSpinner } from "../../utils/ui";
import { parseHighlights } from "../../utils/highlights";
import { holdScroll } from "../../utils/holdScroll";
import { splitTechnologies, techLabel } from "../../utils/technologies";
import { useAnnouncement } from "../../utils/useAnnouncement";
import { projectTypeOptions } from "../../utils/projectTypes";
import { FilterGroup } from "../shared/FilterGroup";
import { ShowAllToggle } from "../shared/ShowAllToggle";
import { ProjectCard } from "./ProjectCard";
import { ProjectFeatured } from "./ProjectFeatured";
import { ProjectRow } from "./ProjectRow";

// "All" lists professional work first. Any other type goes last, alphabetically.
const GROUP_ORDER = ["professional", "personal", "academic"];

// The grid holds this many cards; the rest become compact rows, previewed three at a time.
const GRID_COUNT = 3;
const ROW_PREVIEW = 3;

const groupRank = (type: string) => {
	const rank = GROUP_ORDER.indexOf(type);
	return rank === -1 ? GROUP_ORDER.length : rank;
};

const matchesSearch = (project: Project, query: string) => {
	if (!query) return true;
	const techs = splitTechnologies(project.technologies);
	return [project.name, project.description ?? "", ...techs, ...techs.map(techLabel)].some(field => field.toLowerCase().includes(query));
};

// createdAt is "YYYY-MM-DD...", so a plain string compare picks the newest without touching Date.
const newest = (projects: Project[]) =>
	projects.reduce<Project | undefined>((best, project) => (best && best.createdAt >= project.createdAt ? best : project), undefined);

// The project featured by hand, or the latest one when "All" holds a pick from several types.
const lastPicked = (projects: Project[]) =>
	projects.reduce<Project | undefined>(
		(best, project) => (project.featuredAt && project.featuredAt > (best?.featuredAt ?? "") ? project : best),
		undefined
	);

const describeResults = (count: number, type: string, query: string) => {
	const typeWord = type === "all" ? "" : `${type} `;
	const noun = count === 1 ? "project" : "projects";
	if (query)
		return count
			? `${count} ${typeWord}${noun} ${count === 1 ? "matches" : "match"} “${query}”`
			: `No ${typeWord}projects match “${query}”`;
	return type === "all" ? `Showing all ${count} ${noun}` : `Showing ${count} ${typeWord}${noun}`;
};

export const ProjectList = () => {
	const [projects, setProjects] = useState<Project[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [search, setSearch] = useState("");
	const [selectedType, setSelectedType] = useState("all");
	const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
	const [showAll, setShowAll] = useState(false);

	useEffect(() => {
		fetchItems<Project>({
			endpoint: "/api/projects",
			onSuccess: setProjects,
			setLoading,
			setError,
		});
	}, []);

	const query = search.trim();
	const matches = useMemo(() => projects.filter(project => matchesSearch(project, query.toLowerCase())), [projects, query]);

	const typeOptions = useMemo(() => projectTypeOptions(matches), [matches]);

	// One flat list, grouped by type but without the group headings: professional first,
	// then personal and academic, keeping the API's newest-first order inside each type.
	const ordered = useMemo(
		() =>
			matches
				.filter(project => selectedType === "all" || project.projectType.toLowerCase() === selectedType)
				.sort((a, b) => groupRank(a.projectType.toLowerCase()) - groupRank(b.projectType.toLowerCase())),
		[matches, selectedType]
	);

	// The featured card is the project picked most recently in the admin panel. With no pick in view,
	// it's the newest with an image or highlights to show, or the newest of all when none has either,
	// so the section always has a lead. Search results only feature a project with something to show.
	const featured = useMemo(() => {
		const showable = ordered.filter(project => project.imageUrl || parseHighlights(project.highlights).length > 0);
		return lastPicked(query ? showable : ordered) ?? newest(showable.length || query ? showable : ordered);
	}, [ordered, query]);

	const rest = useMemo(() => (featured ? ordered.filter(project => project.id !== featured.id) : ordered), [ordered, featured]);
	const gridProjects = rest.slice(0, GRID_COUNT);
	const rowProjects = rest.slice(GRID_COUNT);
	const shownRows = showAll ? rowProjects : rowProjects.slice(0, ROW_PREVIEW);

	const shownCount = ordered.length;
	const status = describeResults(shownCount, selectedType, query);
	const { announcement, markInteracted } = useAnnouncement(status);

	const selectType = (type: string) => {
		markInteracted();
		setSelectedType(type);
		setShowAll(false);
	};

	const updateSearch = (value: string) => {
		markInteracted();
		setSearch(value);
		setShowAll(false);
	};

	const toggleExpanded = (id: number) => {
		holdScroll();
		setExpandedIds(prev => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};

	if (loading)
		return (
			<div className="d-flex align-items-center justify-content-center" style={{ minHeight: "200px" }}>
				<LoadingSpinner />
			</div>
		);

	if (error) return <div className="text-danger">{error}</div>;
	if (!projects.length) return <div>No projects found.</div>;

	return (
		<div>
			<div className="projects-toolbar">
				<FilterGroup
					name="project-type"
					legend="Type"
					noun={["project", "projects"]}
					options={typeOptions}
					selected={selectedType}
					onSelect={selectType}
				/>
				<label className="visually-hidden" htmlFor="project-search">
					Search projects
				</label>
				<input
					id="project-search"
					type="search"
					className="projects-search"
					placeholder="Search projects"
					value={search}
					onInput={e => updateSearch((e.target as HTMLInputElement).value)}
				/>
			</div>

			<div id="project-results" className="projects-results">
				<p className="visually-hidden" role="status" aria-live="polite">
					{announcement}
				</p>
				{featured && <ProjectFeatured key={featured.id} project={featured} />}
				{gridProjects.length > 0 && (
					<div className="projects-grid">
						{gridProjects.map(project => (
							<ProjectCard
								key={project.id}
								project={project}
								expanded={expandedIds.has(project.id)}
								onToggle={toggleExpanded}
							/>
						))}
					</div>
				)}
				{shownRows.length > 0 && (
					<div className="projects-rows">
						{shownRows.map(project => (
							<ProjectRow
								key={project.id}
								project={project}
								expanded={expandedIds.has(project.id)}
								onToggle={toggleExpanded}
							/>
						))}
					</div>
				)}
				{rowProjects.length > ROW_PREVIEW && (
					<ShowAllToggle
						expanded={showAll}
						total={shownCount}
						noun="projects"
						controls="project-results"
						onToggle={() => setShowAll(!showAll)}
					/>
				)}
				{shownCount === 0 && (
					<div className="project-empty">
						<p className="mb-2">{status}.</p>
						{query && (
							<button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => updateSearch("")}>
								Clear search
							</button>
						)}
					</div>
				)}
			</div>
		</div>
	);
};