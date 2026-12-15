import { BlogPost } from "../types/blog-editor.types";
import { FilterOption } from "../components/shared/FilterGroup";
import { parseDate, toIsoTimestamp } from "./ui";

// Pure helpers for the public Blog section's list, so they stay easy to test.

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

// The posts to offer after the current one: the next OLDER ones, newest first. When there are
// fewer than `count` of those (the current post is among the newest), the gap fills with NEWER
// posts, closest first. The current post never appears. Published posts only.
export const keepReading = (posts: BlogPost[], currentId: number, count = 2): BlogPost[] => {
	const published = posts.filter(post => post.published);
	const newestFirst = [...published].sort((a, b) => postTime(b) - postTime(a) || b.id - a.id);
	const index = newestFirst.findIndex(post => post.id === currentId);
	if (index === -1) return [];
	const older = newestFirst.slice(index + 1);
	if (older.length >= count) return older.slice(0, count);
	const closerNewerFirst = newestFirst.slice(0, index).reverse();
	return [...older, ...closerNewerFirst].slice(0, count);
};

// Two digits at least: 5 -> "05", 12 -> "12".
export const padNumber = (n: number): string => String(n).padStart(2, "0");
