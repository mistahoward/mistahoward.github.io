export const Footer = () => {
	const year = new Date().getFullYear();

	return (
		<>
			<section id="contact" className="footer-contact" aria-labelledby="contact-heading">
				<div className="footer-contact-inner">
					<div className="footer-contact-text">
						<h2 id="contact-heading">Let&apos;s build something good.</h2>
						<p>Open to full-stack and front-end roles. I answer every email.</p>
					</div>
					<div className="footer-contact-links">
						<a className="footer-pill footer-pill-filled" href="mailto:me@jayhoward.dev">
							Email me
						</a>
						<a
							className="footer-pill"
							href="https://linkedin.com/in/jalexhoward"
							target="_blank"
							rel="noopener noreferrer"
						>
							LinkedIn
						</a>
						<a className="footer-pill" href="/resume.pdf" download="Jay-Howard-Resume.pdf">
							Resume (PDF)
						</a>
					</div>
				</div>
			</section>

			<footer className="footer-bar">
				<div className="footer-bar-inner">
					<div className="footer-bar-left">
						<span className="footer-bar-brand">J.H</span>
						<span className="footer-bar-copy">
							&copy; {year} Jay Howard &middot; Built with Preact on Cloudflare
						</span>
					</div>
					<nav className="footer-bar-links" aria-label="Footer">
						<a href="https://github.com/mistahoward" target="_blank" rel="noopener noreferrer">
							GitHub
						</a>
						<a href="https://linkedin.com/in/jalexhoward" target="_blank" rel="noopener noreferrer">
							LinkedIn
						</a>
						<a href="mailto:me@jayhoward.dev">Email</a>
						<a href="/blogs">Blog</a>
					</nav>
				</div>
			</footer>
		</>
	);
};
