import { RefObject } from "preact";
import { useEffect } from "preact/hooks";

// Fills the bar as the article is read: 0 while the top of the text is at the top of the window,
// 1 when the end of the text reaches the bottom of the window. Writes the bar's width directly,
// with no state, at most one requestAnimationFrame per scroll (and on resize). Re-runs when
// `key` changes, which is how it reattaches when a new post renders its body.
export const useReadingProgress = (bodyRef: RefObject<HTMLDivElement | null>, barRef: RefObject<HTMLSpanElement | null>, key: string) => {
	useEffect(() => {
		const body = bodyRef.current;
		const bar = barRef.current;
		if (!body || !bar) return;

		let frame = 0;

		const update = () => {
			frame = 0;
			const rect = body.getBoundingClientRect();
			const docTop = rect.top + window.scrollY;
			const scrollable = rect.height - window.innerHeight;
			// A text shorter than the window is read as soon as it's reached.
			const progress = scrollable > 0 ? (window.scrollY - docTop) / scrollable : Number(window.scrollY >= docTop);
			bar.style.width = `${Math.min(1, Math.max(0, progress)) * 100}%`;
		};

		const onScroll = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};

		update();
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onScroll);

		return () => {
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", onScroll);
			if (frame) cancelAnimationFrame(frame);
		};
	}, [bodyRef, barRef, key]);
};
