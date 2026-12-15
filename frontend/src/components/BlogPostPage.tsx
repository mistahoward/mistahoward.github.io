import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { BlogPost } from "../types/blog-editor.types";
import { YakShaverSpinner } from "./shared/YakShaverSpinner";
import { markdownToHtml } from "../utils/markdown";
import { API_URL } from "../utils/api";
import { rememberPosts, rememberedPost, rememberedPostList } from "../utils/blogPostCache";
import { formatLongDate, toIsoTimestamp } from "../utils/ui";
import { padNumber, postNumbers, readingMinutes } from "../utils/blogList";
import { updatePageTitle } from "../utils/title";
import { CommentsSection } from "./comments/CommentsSection";
import { PostKeepReading } from "./blog/PostKeepReading";
import { useReadingProgress } from "../utils/useReadingProgress";

const BlogPostPage = (props: { slug?: string }) => {
	const { slug } = props;
	const [post, setPost] = useState<BlogPost | null>(() => rememberedPost(slug));
	const [loading, setLoading] = useState(!post);
	const [error, setError] = useState("");
	// The whole list, for the post number and "Keep reading". null until it's known.
	const [posts, setPosts] = useState<BlogPost[] | null>(() => rememberedPostList());
	const [listFailed, setListFailed] = useState(false);

	const bodyRef = useRef<HTMLDivElement>(null);
	const barRef = useRef<HTMLSpanElement>(null);

	// Start at the top, not at the scroll position the list was left at. "instant" skips the
	// site's smooth scrolling. The second call, a frame later, undoes the few pixels a smooth
	// scroll on the list can still add when the link is clicked just as it starts.
	useLayoutEffect(() => {
		const toTop = () => window.scrollTo({ top: 0, behavior: "instant" });
		toTop();
		const frame = requestAnimationFrame(toTop);
		return () => cancelAnimationFrame(frame);
	}, [slug]);

	useEffect(() => {
		if (!slug) {
			setError("No blog post specified.");
			setLoading(false);
			return;
		}

		// Opened from the list: the full post is already here.
		const remembered = rememberedPost(slug);
		if (remembered) {
			setPost(remembered);
			setError("");
			setLoading(false);
			updatePageTitle(undefined, remembered.title);
			return;
		}

		// A slow reply for an old slug must never replace the new post.
		let cancelled = false;
		setLoading(true);
		setError("");
		fetch(`${API_URL}/api/blog/${encodeURIComponent(slug)}`)
			.then(res => (res.ok ? res.json() : Promise.reject(res)))
			.then(data => {
				if (cancelled) return;
				setPost(data);
				// Update page title with blog post title
				updatePageTitle(undefined, data.title);
				setLoading(false);
			})
			.catch(err => {
				if (cancelled) return;
				console.error("Error fetching blog post:", err);
				setError("Blog post not found.");
				// Reset title on error
				updatePageTitle();
				setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [slug]);

	// The post number and "Keep reading" need the whole list. It never blocks the post: the
	// post shows without waiting, and a failed list only leaves out the number and Keep reading.
	useEffect(() => {
		const cached = rememberedPostList();
		if (cached) {
			setPosts(cached);
			return;
		}
		let cancelled = false;
		setListFailed(false);
		fetch(`${API_URL}/api/blog`)
			.then(res => (res.ok ? res.json() : Promise.reject(res)))
			.then(data => {
				const postsData = Array.isArray(data) ? data : data.data || [];
				rememberPosts(postsData);
				if (!cancelled) setPosts(postsData);
			})
			.catch(() => {
				if (!cancelled) setListFailed(true);
			});
		return () => {
			cancelled = true;
		};
	}, [slug]);

	// Reset title when component unmounts
	useEffect(() => {
		return () => {
			updatePageTitle();
		};
	}, []);

	// Only published posts get a number, and the post must be in the list to have one.
	const numbers = useMemo(() => (posts ? postNumbers(posts.filter(item => item.published)) : null), [posts]);

	useReadingProgress(bodyRef, barRef, `${slug ?? ""}-${post ? post.id : "none"}`);

	const scrollToComments = () => {
		const heading = document.getElementById("comments");
		if (!heading) return;
		const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		heading.scrollIntoView({ behavior: smooth ? "smooth" : "instant", block: "start" });
		heading.focus({ preventScroll: true });
	};

	if (loading) {
		return (
			<div className="post-page" aria-busy="true">
				<YakShaverSpinner />
			</div>
		);
	}
	if (error) {
		return (
			<div className="post-page">
				<div className="post-wrap">
					<a className="post-back" href="/blogs">
						← All posts
					</a>
					<p className="post-error text-danger">{error}</p>
				</div>
			</div>
		);
	}
	if (!post) return null;

	const dateText = post.publishedAt || post.createdAt;
	// While the list loads, the number's space is held so nothing jumps. A failed list, or a post
	// that isn't in it, leaves the number out.
	const number = numbers?.get(post.id);
	const listLoading = posts === null && !listFailed;
	const showNumber = number !== undefined || listLoading;

	return (
		<div className="post-page">
			<div className="post-wrap">
				<a className="post-back" href="/blogs">
					← All posts
				</a>
				<article className="post">
					<header className={`post-head${showNumber ? "" : " post-head--plain"}`}>
						{showNumber && (
							<div className={`post-num${number === undefined ? " post-num--loading" : ""}`} aria-hidden="true">
								<span className="post-num-label">Post no.</span>
								<span className="post-num-value">{padNumber(number ?? 0)}</span>
							</div>
						)}
						<div className="post-head-text">
							<h1 className={`post-title${post.title.length > 40 ? " post-title--long" : ""}`}>{post.title}</h1>
							{post.excerpt && <p className="post-lede">{post.excerpt}</p>}
						</div>
					</header>
					<aside className="post-rail" aria-label="About this post">
						<div className="post-progress" aria-hidden="true">
							<span ref={barRef} />
						</div>
						<dl className="post-facts">
							<dt>Published</dt>
							<dd>
								<time dateTime={toIsoTimestamp(dateText)}>{formatLongDate(dateText)}</time>
							</dd>
							<dt>Reading time</dt>
							<dd>
								<span className="post-facts-sep" aria-hidden="true">
									·
								</span>
								{readingMinutes(post.content)} min<span className="post-facts-read"> read</span>
							</dd>
						</dl>
						{(post.tags?.length ?? 0) > 0 && (
							<ul className="topic-list" aria-label="Topics">
								{post.tags.map(tag => (
									<li key={tag}>{tag}</li>
								))}
							</ul>
						)}
						<button type="button" className="post-jump" onClick={scrollToComments}>
							Jump to comments ↓
						</button>
					</aside>
					<div className="blog-post-body" ref={bodyRef} dangerouslySetInnerHTML={{ __html: markdownToHtml(post.content) }} />
				</article>
				<PostKeepReading posts={posts} currentId={post.id} />
				<CommentsSection key={slug} blogSlug={slug!} />
			</div>
		</div>
	);
};

export default BlogPostPage;
