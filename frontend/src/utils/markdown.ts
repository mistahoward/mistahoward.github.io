import DOMPurify from "dompurify";
import { measureTime } from "./performance";

// Cache for markdown conversions to avoid repeated processing
const markdownCache = new Map<string, string>();

const escapeHtml = (text: string): string =>
	text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Simple markdown to HTML converter with sanitization
// This prevents XSS attacks by sanitizing HTML before rendering
// Examples of blocked attacks:
// - <script>alert('xss')</script> -> removed
// - <img src="x" onerror="alert('xss')"> -> onerror attribute removed
// - <a href="javascript:alert('xss')">link</a> -> javascript: protocol blocked
export const markdownToHtml = (markdown: string): string => {
	return measureTime("markdownToHtml", () => {
		// Check cache first
		if (markdownCache.has(markdown)) {
			return markdownCache.get(markdown)!;
		}

		// Limit cache size to prevent memory issues
		if (markdownCache.size > 100) {
			const firstKey = markdownCache.keys().next().value;
			markdownCache.delete(firstKey);
		}

		// Code comes out first and goes back in last, so nothing inside it is read as Markdown or HTML.
		// Each piece leaves a numbered marker between private-use characters, which text never contains:
		// \uE000 around inline code and \uE001 around blocks.
		const codeHtml: string[] = [];
		const stash = (html: string, edge: string): string => `${edge}${codeHtml.push(html) - 1}${edge}`;

		const html = markdown
			// Fenced code blocks
			.replace(/^```[^`\n]*\n([\s\S]*?)\n?^```[ \t]*$/gm, (_, code) =>
				stash(`<pre><code>${escapeHtml(code)}</code></pre>`, "\uE001")
			)
			// Inline code: closed by the same number of backticks that opened it
			.replace(/(^|[^`])(`+)([^`\n]|[^`\n][^\n]*?[^`\n])\2(?!`)/gm, (_, before, _ticks, code) =>
				before + stash(`<code>${escapeHtml(code)}</code>`, "\uE000")
			)
			// Quotes: neighbouring "> " lines make one quote. The tags get their own lines so
			// headings and rules in and around the quote still start a line.
			.replace(/(?:^>.*(?:\n|$))+/gm, lines =>
				`<blockquote>\n${lines.trimEnd().replace(/^>[ \t]?/gm, "")}\n</blockquote>\n`
			)
			// Handle horizontal rules first (before other transformations)
			.replace(/^(\s*[-*_]{3,}\s*)$/gm, "<hr />")
			// Headers
			.replace(/^### (.*$)/gim, "<h3>$1</h3>")
			.replace(/^## (.*$)/gim, "<h2>$1</h2>")
			.replace(/^# (.*$)/gim, "<h1>$1</h1>")
			// Bold text - use non-greedy matching and ensure it doesn't cross line boundaries
			.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
			// Italic text - use non-greedy matching and ensure it doesn't cross line boundaries
			.replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
			// The underscore forms, only around whole words, so snake_case and URLs are left alone
			.replace(/(^|[\s("'“‘>])__([^_\n]+)__(?=$|[\s.,;:!?)"'”’<-])/gm, "$1<strong>$2</strong>")
			.replace(/(^|[\s("'“‘>])_([^_\n]+)_(?=$|[\s.,;:!?)"'”’<-])/gm, "$1<em>$2</em>")
			// Images
			.replace(/!\[([^\]]*)\]\(([^)]+)\)/gim, "<img src=\"$2\" alt=\"$1\" class=\"img-fluid\" />")
			// Links
			.replace(/\[([^\]]*)\]\(([^)]+)\)/gim, "<a href=\"$2\">$1</a>")
			// Quotes and code blocks bring their own spacing, so the blank lines around them go
			.replace(/\n*(<\/?blockquote>|\uE001\d+\uE001)\n*/g, "$1")
			// Line breaks
			.replace(/\n/gim, "<br />")
			.replace(/([\uE000\uE001])(\d+)\1/g, (_, _edge, index) => codeHtml[Number(index)] ?? "");

		// Sanitize the HTML to prevent XSS attacks
		const sanitizedHtml = DOMPurify.sanitize(html, {
			ALLOWED_TAGS: [
				"h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "strong", "em",
				"a", "img", "ul", "ol", "li", "blockquote", "code", "pre", "hr"
			],
			ALLOWED_ATTR: ["href", "src", "alt", "class"],
			ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|cid|xmpp):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i
		});

		// Cache the result
		markdownCache.set(markdown, sanitizedHtml);
		return sanitizedHtml;
	});
};

// Debounced version for better performance
export const createDebouncedMarkdownConverter = (delay: number = 300) => {
	let timeoutId: number | null = null;
	let lastValue = "";
	let lastResult = "";
	let isProcessing = false;

	const converter = async (markdown: string): Promise<string> => {
		// Return cached result immediately if value hasn't changed
		if (markdown === lastValue && lastResult) {
			return lastResult;
		}

		// Clear existing timeout
		if (timeoutId) {
			clearTimeout(timeoutId);
			timeoutId = null;
		}

		// For very short content, process immediately
		if (markdown.length < 100) {
			lastValue = markdown;
			lastResult = markdownToHtml(markdown);
			return lastResult;
		}

		// For longer content, debounce the processing
		return new Promise<string>((resolve) => {
			timeoutId = window.setTimeout(async () => {
				if (isProcessing) {
					// If already processing, wait for it to complete
					resolve(lastResult || markdownToHtml(markdown));
					return;
				}

				isProcessing = true;
				try {
					lastValue = markdown;
					lastResult = markdownToHtml(markdown);
					resolve(lastResult);
				} catch (error) {
					console.error("Error in debounced markdown conversion:", error);
					resolve(markdownToHtml(markdown));
				} finally {
					isProcessing = false;
				}
			}, delay);
		});
	};

	// Add cleanup method to prevent memory leaks
	converter.cleanup = () => {
		if (timeoutId) {
			clearTimeout(timeoutId);
			timeoutId = null;
		}
		lastValue = "";
		lastResult = "";
		isProcessing = false;
	};

	return converter;
};

// Cleanup function to clear cache when needed
export const clearMarkdownCache = () => {
	markdownCache.clear();
}; 