// The Read more / Show less button carries the card's keyboard and screen-reader behaviour.
// This handler is the extra mouse-and-touch shortcut for clicking anywhere on the card: it
// stays out of the way of links and buttons inside, of dragging out a text selection, and of
// the second click of a double-click, so a card only toggles for a deliberate plain click.
export const cardClick = (toggle: () => void) => (event: MouseEvent) => {
	if (event.detail > 1) return;
	if (event.target instanceof Element && event.target.closest("a, button, input, select, textarea, label")) return;
	const selection = window.getSelection();
	if (selection && !selection.isCollapsed) return;
	toggle();
};
