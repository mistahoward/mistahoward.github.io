import { BlogPost } from "../../types/blog-editor.types";
import { formatMonthYear } from "../../utils/ui";
import { keepReading, padNumber, postNumbers, readingMinutes } from "../../utils/blogList";

// "Keep reading": what to read next, under the post. Renders nothing when there's nothing to offer.
export const PostKeepReading = ({ posts, currentId }: { posts: BlogPost[] | null; currentId: number }) => {
	if (!posts) return null;
	const published = posts.filter(post => post.published);
	const next = keepReading(published, currentId);
	if (next.length === 0) return null;

	const numbers = postNumbers(published);

	return (
		<section className="post-section" aria-label="Keep reading">
			<h2 className="post-section-title">Keep reading</h2>
			<ul className="post-keep-list">
				{next.map(post => (
					<li key={post.id} className="post-keep-item">
						<span className="post-keep-num" aria-hidden="true">
							{padNumber(numbers.get(post.id) ?? 0)}
						</span>
						<h3 className="post-keep-post-title">
							<a href={`/blog/${post.slug}`} className="post-keep-link">
								{post.title}
							</a>
						</h3>
						<span className="post-keep-meta">
							{formatMonthYear(post.publishedAt || post.createdAt)} · {readingMinutes(post.content)} min read
						</span>
						<span className="post-keep-arrow" aria-hidden="true">
							→
						</span>
					</li>
				))}
			</ul>
		</section>
	);
};
