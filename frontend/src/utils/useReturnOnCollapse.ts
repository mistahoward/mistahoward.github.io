import { useEffect, useRef } from "preact/hooks";

// After something tall closes, bring its top back into view if it scrolled off the screen,
// instead of leaving the reader wherever the shorter page happens to land.
export const useReturnOnCollapse = (ref: { current: HTMLElement | null }, expanded: boolean) => {
	const wasExpanded = useRef(expanded);

	useEffect(() => {
		const collapsed = wasExpanded.current && !expanded;
		wasExpanded.current = expanded;
		const element = ref.current;
		if (!collapsed || !element) return;
		// scroll-margin-top clears the fixed navbar, so a top tucked under it counts as off-screen too.
		if (element.getBoundingClientRect().top >= parseFloat(getComputedStyle(element).scrollMarginTop)) return;
		const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		element.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
	}, [expanded]);
};
