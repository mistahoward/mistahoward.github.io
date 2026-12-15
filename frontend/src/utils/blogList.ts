import { BlogPost } from "../types/blog-editor.types";
import { FilterOption } from "../components/shared/FilterGroup";
import { parseDate } from "./ui";

// Pure helpers for the public Blog section's list, so they stay easy to test.

// D1 timestamps ("2026-10-23 08:11:46") need a "T" first, same as formatMonthYear in ui.ts,
// because Safari can't parse the space form.
const toIsoTimestamp = (text: string): string => text.replace(/^(\d{4}-\d{2}-\d{2}) /, "$1T");

// Milliseconds of publishedAt, falling back to createdAt. 0 when there's nothing usable.
export const postTime = (post: BlogPost): number => {
	const text = post.publishedAt || post.createdAt;
	if (!text) return 0;
	const time = parseDate(toIsoTimestamp(text)).getTime();
	return Number.isNaN(time) ? 0 : time;
};

// Reading time at ~230 words per minute, never less than a minute.
export const readingMinutes = (content: string): number => {
	const words = (content || "").split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.ceil(words / 230));
};

// Rough Markdown strip: links become their text, images and markup characters go away.
const stripMarkdown = (text: string): string =>
	text
		.replace(/!\[[^\]]*\]\([^)]*\)/g, "")
		.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/[#*_`>]/g, "");

// The excerpt, or the content stripped of Markdown when there isn't one. Cut on a word
// boundary past `max` characters, with trailing punctuation trimmed and an ellipsis added.
export const shortExcerpt = (post: BlogPost, max = 160): string => {
	const source = (post.excerpt || stripMarkdown(post.content || "")).replace(/\s+/g, " ").trim();
	if (source.length <= max) return source;
	const head = source.slice(0, max + 1);
	const lastSpace = head.lastIndexOf(" ");
	const end = lastSpace > 0 ? lastSpace : max;
	return source.slice(0, end).replace(/[\s.,;:!?-]+$/, "") + "…";
};

// Stable post number per id: 1 is the OLDEST post by postTime (ties by id ascending),
// so a post's number never changes when the list is filtered.
export const postNumbers = (posts: BlogPost[]): Map<number, number> => {
	const oldestFirst = [...posts].sort((a, b) => postTime(a) - postTime(b) || a.id - b.id);
	const numbers = new Map<number, number>();
	oldestFirst.forEach((post, index) => numbers.set(post.id, index + 1));
	return numbers;
};

// A tag becomes a topic tab once this many posts share it, and only the biggest few do.
// The rest still show on their posts and still match the search box.
const MIN_TOPIC_POSTS = 2;
const MAX_TOPICS = 6;

// "All" plus the shared tags with their post counts: most posts first,
// then alphabetical by label, case-insensitive.
export const topicOptions = (posts: BlogPost[]): FilterOption[] => {
	const counts = new Map<string, number>();
	posts.forEach(post => {
		(post.tags ?? []).forEach(tag => counts.set(tag, (counts.get(tag) ?? 0) + 1));
	});
	return [
		{ value: "all", label: "All", count: posts.length },
		...[...counts.entries()]
			.filter(([, count]) => count >= MIN_TOPIC_POSTS)
			.map(([label, count]) => ({ value: label, label, count }))
			.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, undefined, { sensitivity: "base" }))
			.slice(0, MAX_TOPICS),
	];
};

// Two digits at least: 5 -> "05", 12 -> "12".
export const padNumber = (n: number): string => String(n).padStart(2, "0");
