import { useEffect, useMemo, useState } from "preact/hooks";
import { FaMagnifyingGlass } from "react-icons/fa6";
import { BlogPost } from "../types/blog-editor.types";
import { YakShaverSpinner } from "./shared/YakShaverSpinner";
import { FilterGroup } from "./shared/FilterGroup";
import { API_URL } from "../utils/api";
import { formatMonthYear } from "../utils/ui";
import { rememberPosts } from "../utils/blogPostCache";
import { padNumber, postNumbers, postTime, readingMinutes, shortExcerpt, topicOptions } from "../utils/blogList";

// Posts shown before "Show all" kicks in.
const PREVIEW = 4;

export const Blogs = () => {
	const [posts, setPosts] = useState<BlogPost[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [search, setSearch] = useState("");
	const [topic, setTopic] = useState("all");
	const [showAll, setShowAll] = useState(false);

	useEffect(() => {
		setLoading(true);
		fetch(`${API_URL}/api/blog`)
			.then(res => res.json())
			.then(data => {
				const postsData = Array.isArray(data) ? data : data.data || [];
				setPosts(postsData);
				rememberPosts(postsData);
				setLoading(false);
			})
			.catch(() => {
				setError("Failed to load blog posts.");
				setLoading(false);
			});
	}, []);

	// Handle scrolling to blogs section when navigating to /blogs
	useEffect(() => {
		if (!loading && window.location.pathname === "/blogs") {
			// Small delay to ensure DOM is ready
			setTimeout(() => {
				const element = document.getElementById("blogs");
				const navbar = document.querySelector<HTMLElement>(".custom-navbar");
				if (element) {
					const navbarHeight = navbar ? navbar.offsetHeight : 0;
					const offset = navbarHeight + 8;
					const rect = element.getBoundingClientRect();
					const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
					const top = rect.top + scrollTop - offset;
					window.scrollTo({ top, behavior: "smooth" });
				}
			}, 100);
		}
	}, [loading]);

	const publishedPosts = useMemo(() => posts.filter(post => post.published), [posts]);

	// Newest first by postTime.
	const newestFirst = useMemo(() => [...publishedPosts].sort((a, b) => postTime(b) - postTime(a)), [publishedPosts]);

	// Numbers count from the oldest published post, so they don't shift while filtering.
	const numbers = useMemo(() => postNumbers(publishedPosts), [publishedPosts]);
	const topics = useMemo(() => topicOptions(publishedPosts), [publishedPosts]);

	const filteredPosts = useMemo(() => {
		const query = search.trim().toLowerCase();
		return newestFirst.filter(post => {
			if (topic !== "all" && !post.tags?.includes(topic)) return false;
			if (!query) return true;
			return (
				post.title.toLowerCase().includes(query) ||
				(post.excerpt ?? "").toLowerCase().includes(query) ||
				(post.tags ?? []).some(tag => tag.toLowerCase().includes(query))
			);
		});
	}, [newestFirst, topic, search]);

	const shownPosts = showAll ? filteredPosts : filteredPosts.slice(0, PREVIEW);
	const latestId = newestFirst.length > 0 ? newestFirst[0].id : null;
	const hasFilters = topic !== "all" || search.trim() !== "";
	const hasMore = filteredPosts.length > shownPosts.length || (showAll && filteredPosts.length > PREVIEW);

	const handleTopicSelect = (value: string) => {
		setTopic(value);
		setShowAll(false);
	};

	const handleSearch = (value: string) => {
		setSearch(value);
		setShowAll(false);
	};

	const clearFilters = () => {
		setTopic("all");
		setSearch("");
		setShowAll(false);
	};

	if (loading) return <YakShaverSpinner />;
	if (error) return <div className="text-danger text-center my-5">{error}</div>;

	return (
		<section id="blogs" className="blogs-section">
			<div className="blogs-wrap">
				<header className="blogs-head">
					<div className="blogs-head-text">
						<p className="blogs-kicker">Blog</p>
						<h2 className="blogs-title">Things I&rsquo;ve written</h2>
						<p className="blogs-sub">AI, ADHD, engineering, and life at home. Newest first.</p>
					</div>
					<label className="blogs-search">
						<span className="visually-hidden">Search posts</span>
						<FaMagnifyingGlass aria-hidden="true" />
						<input
							type="search"
							placeholder="Search posts"
							value={search}
							onInput={e => handleSearch((e.target as HTMLInputElement).value)}
						/>
					</label>
				</header>

				<FilterGroup
					name="blog-topic"
					legend="Topic"
					noun={["post", "posts"]}
					options={topics}
					selected={topic}
					onSelect={handleTopicSelect}
					variant="tabs"
				/>

				{hasFilters && (
					<p className="blogs-status" role="status">
						{filteredPosts.length} {filteredPosts.length === 1 ? "post" : "posts"}
						{topic !== "all" ? ` about ${topic}` : ""}
						{search.trim() !== "" ? ` matching “${search.trim()}”` : ""}
						<button type="button" className="blogs-clear" onClick={clearFilters}>
							Clear
						</button>
					</p>
				)}

				{filteredPosts.length === 0 ? (
					<div className="blogs-empty">
						<p>No posts match.</p>
						<button type="button" className="blogs-clear" onClick={clearFilters}>
							Clear
						</button>
					</div>
				) : (
					<>
						<ol className="blogs-list">
							{shownPosts.map((post, index) => {
								const isLatest = post.id === latestId;
								return (
									<li key={post.id} className={`blogs-item${index === 0 ? " blogs-item--lead" : ""}`}>
										<article className="blogs-post">
											<div className={`blogs-num${isLatest ? " blogs-num--latest" : ""}`} aria-hidden="true">
												<span className="blogs-num-label">Post no.</span>
												<span className="blogs-num-value">{padNumber(numbers.get(post.id) ?? 0)}</span>
											</div>
											<div className="blogs-body">
												<p className="blogs-meta">
													{isLatest && <span className="blogs-latest">Latest</span>}
													<span className="blogs-date">
														{formatMonthYear(post.publishedAt || post.createdAt)}
													</span>
													<span className="blogs-read"> · {readingMinutes(post.content)} min read</span>
												</p>
												<h3 className="blogs-post-title">
													<a href={`/blog/${post.slug}`} className="blogs-link">
														{post.title}
													</a>
												</h3>
												<p className="blogs-excerpt">{shortExcerpt(post)}</p>
												{post.tags?.length > 0 && (
													<ul className="topic-list blogs-tags" aria-label="Topics">
														{post.tags.map(tag => (
															<li key={tag} className={tag === topic ? "topic-match" : undefined}>
																{tag}
															</li>
														))}
													</ul>
												)}
												<span className="blogs-readmore" aria-hidden="true">
													Read the post →
												</span>
											</div>
											<span className="blogs-arrow" aria-hidden="true">
												→
											</span>
										</article>
									</li>
								);
							})}
						</ol>

						{hasMore && (
							<div className="show-all">
								<button
									type="button"
									className="show-all-button"
									aria-expanded={showAll}
									onClick={() => setShowAll(!showAll)}
								>
									{showAll
										? "Show fewer"
										: `Show all ${filteredPosts.length} posts${topic !== "all" ? ` about ${topic}` : ""}`}
								</button>
							</div>
						)}
					</>
				)}
			</div>
		</section>
	);
};
