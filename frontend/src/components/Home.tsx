import { useEffect, useMemo, useState } from "preact/hooks";
import { route } from "preact-router";
import { FiArrowRight } from "react-icons/fi";
import { Hero } from "./Hero";
import { HeroProof, scrollToSection } from "./HeroProof";
import { HeroQuote } from "./HeroQuote";
import { timestamp } from "./about/Testimonials";
import { Testimonial } from "../types/testimonials-list.types";
import { fetchItems } from "../utils/crud";

export const Home = () => {
	// Shared by the proof line and the quote card.
	const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

	useEffect(() => {
		fetchItems<Testimonial>({ endpoint: "/api/testimonials", onSuccess: setTestimonials });
	}, []);

	// Newest first, the same way Testimonials.tsx sorts its list.
	const newestFirst = useMemo(
		() => [...testimonials].sort((a, b) => timestamp(b.createdAt) - timestamp(a.createdAt)),
		[testimonials]
	);

	return (
		<section id="home" className="home">
			<div className="home-inner">
				<div className="home-copy">
					<span className="home-chip">
						<span className="home-chip-dot" aria-hidden="true"></span>
						Full-stack engineer, front-end perfectionist
					</span>
					<h1 className="home-title">Hey, I&apos;m Jay.</h1>
					<p className="home-lede">
						I build products that feel good to use and stay a joy to maintain. Most recently I was a{" "}
						<strong>Software Engineer III and team lead</strong> at Compyl.
					</p>
					<div className="home-actions">
						<button type="button" className="home-button home-button--primary" onClick={() => route("/projects")}>
							See my work
							<FiArrowRight aria-hidden="true" />
						</button>
						<a
							href="#contact"
							className="home-button"
							onClick={e => {
								e.preventDefault();
								scrollToSection("contact");
							}}
						>
							Get in touch
						</a>
					</div>
					<HeroProof testimonials={newestFirst} />
				</div>
				<div className="home-visual">
					<Hero />
					{newestFirst.length > 0 && <HeroQuote testimonials={newestFirst} />}
				</div>
			</div>
		</section>
	);
};