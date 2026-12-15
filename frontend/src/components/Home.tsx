import { route } from "preact-router";
import { FiArrowRight } from "react-icons/fi";
import { Hero } from "./Hero";
import { HeroProof, scrollToSection } from "./HeroProof";

export const Home = () => {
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
					<HeroProof />
				</div>
				<div className="home-visual">
					<Hero />
					<figure className="home-quote">
						<blockquote>&ldquo;One of the brightest engineers I have ever known.&rdquo;</blockquote>
						<figcaption>Jaime Castillo III, Compyl</figcaption>
					</figure>
				</div>
			</div>
		</section>
	);
};