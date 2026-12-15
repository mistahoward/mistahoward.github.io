import { useEffect, useLayoutEffect, useState } from "preact/hooks";
import { BlogPost } from "../types/blog-editor.types";
import { YakShaverSpinner } from "./shared/YakShaverSpinner";
import { format } from "date-fns";
import { route } from "preact-router";
import { markdownToHtml } from "../utils/markdown";
import { API_URL } from "../utils/api";
import { rememberedPost } from "../utils/blogPostCache";
import { updatePageTitle } from "../utils/title";
import { CommentsSection } from "./comments/CommentsSection";

const BlogPostPage = (props: { slug?: string }) => {
	const { slug } = props;
	const [post, setPost] = useState<BlogPost | null>(() => rememberedPost(slug));
	const [loading, setLoading] = useState(!post);
	const [error, setError] = useState("");

	// Start at the top, not at the scroll position the list was left at. "instant" skips the
	// site's smooth scrolling.
	useLayoutEffect(() => {
		window.scrollTo({ top: 0, behavior: "instant" });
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

		setLoading(true);
		fetch(`${API_URL}/api/blog/${encodeURIComponent(slug)}`)
			.then(res => (res.ok ? res.json() : Promise.reject(res)))
			.then(data => {
				setPost(data);
				// Update page title with blog post title
				updatePageTitle(undefined, data.title);
				setLoading(false);
			})
			.catch(err => {
				console.error("Error fetching blog post:", err);
				setError("Blog post not found.");
				// Reset title on error
				updatePageTitle();
				setLoading(false);
			});
	}, [slug]);

	// Reset title when component unmounts
	useEffect(() => {
		return () => {
			updatePageTitle();
		};
	}, []);

	const scrollToComments = () => {
		const commentsSection = document.getElementById("comments-section");
		if (commentsSection) {
			commentsSection.scrollIntoView({ behavior: "smooth" });
		}
	};

	// Opened from a link: hold the page's shape while it loads, so the footer doesn't jump.
	if (loading) {
		return (
			<div className="blog-post-layout" style={{ paddingTop: "6rem", minHeight: "100vh" }} aria-busy="true">
				<YakShaverSpinner />
			</div>
		);
	}
	if (error) return <div className="container my-5 text-center text-danger">{error}</div>;
	if (!post) return null;

	return (
		<div className="blog-post-layout" style={{ paddingTop: "6rem", minHeight: "100vh" }}>
			<div className="container-fluid">
				<div className="row">
					{/* Blog Post Content - Left Column */}
					<div className="col-lg-7 col-xl-8">
						<div className="blog-post-content-wrapper">
							<article className="blog-post">
								<header className="blog-post-header mb-4">
									<div className="d-flex align-items-center justify-content-between mb-3">
										<button
											className="btn btn-link text-decoration-none p-0"
											onClick={() => {
												console.log("Back button clicked!");
												route("/blogs");
											}}
											style={{ fontSize: "0.9rem", color: "#6c757d" }}
										>
											← Back to Blogs
										</button>
										<button
											className="btn btn-link text-decoration-none p-0 jump-to-comments-btn d-lg-none"
											onClick={scrollToComments}
											style={{ fontSize: "0.9rem", color: "#6c757d" }}
										>
											Jump to Comments ↓
										</button>
									</div>
									<h1 className="display-4 fw-bold mb-3">{post.title}</h1>
									<div className="d-flex align-items-center gap-3 text-secondary">
										<span className="fw-medium">Author: Jay Howard</span>
										<span>•</span>
										<span>{post.publishedAt ? format(new Date(post.publishedAt), "PPP") : ""}</span>
									</div>
								</header>

								{post.excerpt && (
									<div className="blog-excerpt mb-4">
										<p className="lead text-muted">{post.excerpt}</p>
									</div>
								)}

								<div className="blog-post-body" dangerouslySetInnerHTML={{ __html: markdownToHtml(post.content) }} />
							</article>
						</div>
					</div>

					{/* Comments Section - Right Column */}
					<div className="col-lg-5 col-xl-4">
						<div className="comments-sidebar" id="comments-section">
							{slug && <CommentsSection blogSlug={slug} />}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};

export default BlogPostPage;
