// Call before opening or closing something tall. Browsers scroll to keep whatever they picked as an
// anchor in place, which can be the content below it, carrying the reader past what they opened.
export const holdScroll = () => {
	const root = document.documentElement;
	root.style.setProperty("overflow-anchor", "none");
	// Two frames: one for the new layout, one for the browser to settle its scroll position.
	requestAnimationFrame(() => requestAnimationFrame(() => root.style.removeProperty("overflow-anchor")));
};
