import { useRef, useState } from "preact/hooks";
import { FaChevronDown } from "react-icons/fa";
import { Project } from "../../types/data-manager.types";
import { cardClick } from "../../utils/cardClick";
import { parseHighlights } from "../../utils/highlights";
import { holdScroll } from "../../utils/holdScroll";
import { renderIcon } from "../../utils/iconMap";
import { splitTechnologies, techIconName } from "../../utils/technologies";
import { useReturnOnCollapse } from "../../utils/useReturnOnCollapse";
import { TechChips } from "../shared/TechChips";
import { ProjectBadges } from "./ProjectBadges";
import { splitParagraphs, typeLabel, useIsClamped } from "./ProjectCard";
import { ProjectHighlights } from "./ProjectHighlights";
import { ProjectImage } from "./ProjectImage";

const PREVIEW_TECH_COUNT = 5;
const PANEL_ICON_COUNT = 6;

interface ProjectFeaturedProps {
	project: Project;
}

// The one project that leads the section: its image next to the pitch, links and badges.
// Without an image, its highlights fill that side, or else a panel of its technology icons.
export const ProjectFeatured = ({ project }: ProjectFeaturedProps) => {
	const [expanded, setExpanded] = useState(false);
	const cardRef = useRef<HTMLElement>(null);
	const summaryRef = useRef<HTMLParagraphElement>(null);
	useReturnOnCollapse(cardRef, expanded);
	const clamped = useIsClamped(summaryRef, !expanded);
	const techs = splitTechnologies(project.technologies);
	const previewTechs = techs.slice(0, PREVIEW_TECH_COUNT);
	const hiddenTechCount = techs.length - previewTechs.length;
	const paragraphs = splitParagraphs(project.description);
	const highlights = parseHighlights(project.highlights);
	const panelIcons = techs
		.map(tech => renderIcon(techIconName(tech), 32, ""))
		.filter(Boolean)
		.slice(0, PANEL_ICON_COUNT);
	const hasMore = expanded || clamped || paragraphs.length > 1 || hiddenTechCount > 0;

	// One toggle for the button and for a click anywhere on the card.
	const toggle = () => {
		holdScroll();
		setExpanded(!expanded);
	};

	const withoutImage =
		highlights.length > 0 ? (
			<ProjectHighlights highlights={highlights} variant="hero" />
		) : (
			<div className="project-featured-panel" aria-hidden="true">
				{panelIcons.map((icon, index) => (
					<span key={index} className="project-featured-panel-icon">
						{icon}
					</span>
				))}
			</div>
		);

	return (
		<article
			ref={cardRef}
			className={`project-featured${hasMore ? " is-clickable" : ""}`}
			aria-labelledby="project-featured-title"
			onClick={hasMore ? cardClick(toggle) : undefined}
		>
			{project.imageUrl ? (
				<ProjectImage
					key={project.imageUrl}
					src={project.imageUrl}
					alt=""
					loading="lazy"
					className="project-featured-image"
					fallback={withoutImage}
				/>
			) : (
				withoutImage
			)}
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
						onClick={toggle}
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