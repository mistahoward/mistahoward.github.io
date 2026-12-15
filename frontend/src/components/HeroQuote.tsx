import { useEffect, useState } from "preact/hooks";
import { FiPause, FiPlay } from "react-icons/fi";
import { Testimonial } from "../types/testimonials-list.types";
import { openingSentences } from "../utils/excerpt";

// How long each quote stays up.
const ROTATE_MS = 7000;

// The id of the last quote this browser showed, so the next page load starts on the one after it.
const LAST_SHOWN_KEY = "heroQuoteLastShown";

// Storage can be blocked; then every load starts on the newest. So does a first visit, or one
// whose last quote is gone: findIndex gives -1.
const startIndex = (testimonials: Testimonial[]) => {
	try {
		const lastShown = localStorage.getItem(LAST_SHOWN_KEY);
		return (testimonials.findIndex(t => String(t.id) === lastShown) + 1) % testimonials.length;
	} catch {
		return 0;
	}
};

// The floating card by the portrait: the opening of each testimonial, one at a time. It holds still
// while hovered or focused, and starts paused for people who asked for reduced motion.
// Render it once there are testimonials: the starting quote is picked on mount.
export const HeroQuote = ({ testimonials }: { testimonials: Testimonial[] }) => {
	const [index, setIndex] = useState(() => startIndex(testimonials));
	const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
	const [held, setHeld] = useState(false);

	const count = testimonials.length;
	const rotating = count > 1 && !paused && !held;

	useEffect(() => {
		if (!rotating) return;
		const timer = setInterval(() => setIndex(i => (i + 1) % count), ROTATE_MS);
		return () => clearInterval(timer);
	}, [rotating, count]);

	const shownId = testimonials[index]?.id;
	useEffect(() => {
		if (shownId === undefined) return;
		try {
			localStorage.setItem(LAST_SHOWN_KEY, String(shownId));
		} catch {
			// Blocked storage only means the next load starts on the newest quote.
		}
	}, [shownId]);

	return (
		<div
			className="home-quote"
			onMouseEnter={() => setHeld(true)}
			onMouseLeave={() => setHeld(false)}
			onFocusIn={() => setHeld(true)}
			onFocusOut={() => setHeld(false)}
		>
			{/* Every quote shares one grid cell, so the card is always as tall as the longest one. */}
			<div className="home-quote-stack">
				{testimonials.map((t, i) => (
					<figure key={t.id} className={`home-quote-item${i === index ? " is-active" : ""}`} aria-hidden={i !== index}>
						<blockquote>&ldquo;{openingSentences(t.content)}&rdquo;</blockquote>
						<figcaption>{[t.clientName, t.clientCompany].filter(Boolean).join(", ")}</figcaption>
					</figure>
				))}
			</div>
			{count > 1 && (
				<button
					type="button"
					className="home-quote-toggle"
					aria-label={paused ? "Play testimonials" : "Pause testimonials"}
					onClick={() => setPaused(!paused)}
				>
					{paused ? <FiPlay aria-hidden="true" /> : <FiPause aria-hidden="true" />}
				</button>
			)}
		</div>
	);
};
