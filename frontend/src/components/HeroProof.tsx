import { FaRegEnvelope } from "react-icons/fa";
import { LuFileUser, LuGithub, LuLinkedin } from "react-icons/lu";
import { Testimonial } from "../types/testimonials-list.types";
import { initials } from "./about/Testimonials";
import { ResumeLink } from "./shared/ResumeLink";

// Smooth-scrolls to a section id, but jumps instantly for people who asked for reduced motion.
export const scrollToSection = (id: string) => {
	const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	document.getElementById(id)?.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
};

// How many overlapping avatar bubbles the proof line shows.
const AVATAR_COUNT = 3;

// A single line under the hero buttons: the newest coworkers' avatars and a "vouched for"
// link into the testimonials (passed in newest first), plus quick links to GitHub, LinkedIn, email and the resume.
export const HeroProof = ({ testimonials }: { testimonials: Testimonial[] }) => {
	const newest = testimonials.slice(0, AVATAR_COUNT);

	return (
		<div className="hero-proof">
			{newest.length > 0 && (
				<a
					href="#testimonials"
					className="hero-proof-vouched"
					onClick={e => {
						e.preventDefault();
						scrollToSection("testimonials");
					}}
				>
					<span className="hero-proof-avatars" aria-hidden="true">
						{newest.map(t => (
							<span key={t.id} className="hero-proof-avatar">
								{initials(t.clientName)}
							</span>
						))}
					</span>
					<span className="hero-proof-vouched-text">
						Vouched for by{" "}
						<strong>
							{testimonials.length} {testimonials.length === 1 ? "coworker" : "coworkers"}
						</strong>{" "}
						<span className="hero-proof-arrow" aria-hidden="true">
							&rarr;
						</span>
					</span>
				</a>
			)}
			<div className="hero-proof-links">
				<a
					href="https://github.com/mistahoward"
					target="_blank"
					rel="noopener noreferrer"
					aria-label="GitHub"
					className="hero-proof-link"
				>
					<LuGithub />
				</a>
				<a
					href="https://linkedin.com/in/jalexhoward"
					target="_blank"
					rel="noopener noreferrer"
					aria-label="LinkedIn"
					className="hero-proof-link"
				>
					<LuLinkedin />
				</a>
				<a href="mailto:me@jayhoward.dev" aria-label="Email" className="hero-proof-link">
					<FaRegEnvelope />
				</a>
				<ResumeLink aria-label="Resume (PDF)" className="hero-proof-link">
					<LuFileUser />
				</ResumeLink>
			</div>
		</div>
	);
};
