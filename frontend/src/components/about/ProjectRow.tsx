import { FaChevronDown } from "react-icons/fa";
import { Project } from "../../types/data-manager.types";
import { splitTechnologies, techLabel } from "../../utils/technologies";
import { ProjectCard, typeLabel } from "./ProjectCard";

interface ProjectRowProps {
	project: Project;
	expanded: boolean;
	onToggle: (id: number) => void;
}

// A compact row in the list under the grid: the name and a hint of what it is, opening
// into the full ProjectCard when clicked.
export const ProjectRow = ({ project, expanded, onToggle }: ProjectRowProps) => {
	const techs = splitTechnologies(project.technologies).map(techLabel);
	const preview = techs.slice(0, 2).join(", ");
	const detailsId = `project-row-${project.id}-details`;

	return (
		<div className="project-row-item">
			<button
				type="button"
				className="project-row"
				aria-expanded={expanded}
				aria-controls={expanded ? detailsId : undefined}
				onClick={() => onToggle(project.id)}
			>
				<span className="project-row-name">{project.name}</span>
				<span className="project-row-meta">
					{typeLabel(project.projectType)}
					{preview && ` · ${preview}`}
				</span>
				<span className="project-row-chevron" aria-hidden="true">
					<FaChevronDown />
				</span>
			</button>
			{expanded && (
				<div id={detailsId} className="project-row-details">
					<ProjectCard project={project} expanded onToggle={onToggle} inRow />
				</div>
			)}
		</div>
	);
};