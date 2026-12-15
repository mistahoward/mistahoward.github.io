import { useRef, useState } from "preact/hooks";
import { FaChevronDown } from "react-icons/fa";
import { Project } from "../../types/data-manager.types";
import { splitTechnologies } from "../../utils/technologies";
import { TechChips } from "../shared/TechChips";
import { ProjectBadges } from "./ProjectBadges";
import { splitParagraphs, typeLabel, useIsClamped } from "./ProjectCard";

const PREVIEW_TECH_COUNT = 5;

interface ProjectFeaturedProps {
	project: Project;
}

// The one project that leads the section: its image next to the pitch, links and badges.
export const ProjectFeatured = ({ project }: ProjectFeaturedProps) => {
	const [expanded, setExpanded] = useState(false);
	const summaryRef = useRef<HTMLParagraphElement>(null);
	const clamped = useIsClamped(summaryRef, !expanded);
	const techs = splitTechnologies(project.technologies);
	const previewTechs = techs.slice(0, PREVIEW_TECH_COUNT);
	const hiddenTechCount = techs.length - previewTechs.length;
	const paragraphs = splitParagraphs(project.description);
	const hasMore = expanded || clamped || paragraphs.length > 1 || hiddenTechCount > 0;

	return (
		<article className="project-featured" aria-labelledby="project-featured-title">
			<img src={project.imageUrl} alt="" loading="lazy" className="project-featured-image" />
			<div className="project-featured-text">
				<p className="project-featured-kicker">
					Featured · {typeLabel(project.projectType)}
				</p>
				<h3 id="project-featured-title" className="project-featured-title">
					{project.name}
				</h3>
				{paragraphs.length > 0 && (
					<div id="project-featured-details" className={`project-featured-description${expanded ? " is-expanded" : ""}`}>
						{(expanded ? paragraphs : paragraphs.slice(0, 1)).map((paragraph, index) => (
							<p key={index} ref={index === 0 ? summaryRef : undefined}>
								{paragraph}
							</p>
						))}
					</div>
				)}
				{techs.length > 0 && (
					<TechChips techs={expanded ? techs : previewTechs} hiddenCount={expanded ? 0 : hiddenTechCount} label="Built with" />
				)}
				{hasMore && (
					<button
						type="button"
						className="project-toggle"
						aria-expanded={expanded}
						aria-controls="project-featured-details"
						onClick={() => setExpanded(!expanded)}
					>
						{expanded ? "Show less" : "Read more"}
						<span className="visually-hidden"> about {project.name}</span>
						<span className="project-toggle-icon" aria-hidden="true">
							<FaChevronDown />
						</span>
					</button>
				)}
				<div className="project-featured-links">
					{project.liveUrl && (
						<a
							href={project.liveUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="project-featured-link project-featured-link--primary"
						>
							Live demo
							<span className="visually-hidden">: {project.name}, opens in a new tab</span>
						</a>
					)}
					{project.githubUrl && (
						<a
							href={project.githubUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="project-featured-link project-featured-link--outline"
						>
							GitHub
							<span className="visually-hidden">: {project.name}, opens in a new tab</span>
						</a>
					)}
					<ProjectBadges githubUrl={project.githubUrl} nugetPackageId={project.nugetPackageId} />
				</div>
			</div>
		</article>
	);
};