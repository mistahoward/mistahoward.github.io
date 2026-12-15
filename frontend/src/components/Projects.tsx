import { ProjectList } from "./about/ProjectList";

export const Projects = () => {
	return (
		<section id="projects" className="projects-section" aria-labelledby="projects-heading">
			<div className="section-shell">
				<header className="section-head">
					<span className="section-kicker">Projects</span>
					<h2 id="projects-heading" className="section-title">
						Things I've built
					</h2>
					<p className="section-sub">At work, at home, and in school.</p>
				</header>
				<ProjectList />
			</div>
		</section>
	);
};