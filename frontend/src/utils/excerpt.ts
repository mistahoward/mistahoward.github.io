// The opening of a longer text, for small spaces: whole sentences for as long as they fit in
// maxLength. An opening sentence that's too long by itself is cut at a word, with an ellipsis.
export const openingSentences = (text: string, maxLength = 110): string => {
	const clean = text.replace(/\s+/g, " ").trim();
	const sentences = clean.split(/(?<=[.!?]["”’']?) /);

	let excerpt = sentences[0];
	for (const sentence of sentences.slice(1)) {
		if (excerpt.length + 1 + sentence.length > maxLength) break;
		excerpt += ` ${sentence}`;
	}
	if (excerpt.length <= maxLength) return excerpt;

	const cut = excerpt.slice(0, maxLength);
	const lastSpace = cut.lastIndexOf(" ");
	return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:–—-]+$/, "")}…`;
};
