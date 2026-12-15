export interface Highlight {
	value: string;
	label: string;
}

const MAX_HIGHLIGHTS = 3;

// Projects store highlights as one string, one per line: "90% | performance increase".
// Only the first "|" splits, and a line without one is a value with no label.
export const parseHighlights = (text?: string | null): Highlight[] =>
	(text ?? "")
		.split(/\r?\n/)
		.map(line => {
			const [value, ...label] = line.split("|");
			return { value: value.trim(), label: label.join("|").trim() };
		})
		.filter(({ value }) => value)
		.slice(0, MAX_HIGHLIGHTS);
