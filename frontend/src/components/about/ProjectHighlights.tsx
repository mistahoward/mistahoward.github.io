import { Highlight } from "../../utils/highlights";

// A first result longer than this ("JavaScript to TypeScript") gets a smaller size in the hero.
const SHORT_VALUE_LENGTH = 8;

interface ProjectHighlightsProps {
	highlights: Highlight[];
	// "hero" fills the featured card's image side; "inline" is a row inside an opened card.
	variant: "hero" | "inline";
}

// A project's results in large type, for work that can't be shown in a screenshot.
export const ProjectHighlights = ({ highlights, variant }: ProjectHighlightsProps) => (
	<ul className={`project-highlights project-highlights--${variant}`} aria-label="Results">
		{highlights.map(({ value, label }, index) => (
			<li key={index} className={`project-highlight${value.length > SHORT_VALUE_LENGTH ? " project-highlight--long" : ""}`}>
				<span className="project-highlight-value">{value}</span>{" "}
				{label && <span className="project-highlight-label">{label}</span>}
			</li>
		))}
	</ul>
);
