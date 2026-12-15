import { useState, useEffect, useCallback } from "preact/hooks";
import { useAuth } from "../../contexts/AuthContext";
import { CommentForm } from "./CommentForm";
import { CommentList } from "./CommentList";
import { LoginButton } from "./LoginButton";
import { LoadingSpinner } from "../../utils/ui";
import { API_URL } from "../../utils/api";
import { getIdToken } from "../../utils/firebase";
import { getGitHubUsername } from "../../utils/firebase";
import { Comment } from "../../types/comment-list.types";
import { CommentsSectionProps } from "../../types/comments-section.types";

export const CommentsSection = ({ blogSlug }: CommentsSectionProps) => {
	const { user, loading, available: signInAvailable } = useAuth();
	const [comments, setComments] = useState<Comment[]>([]);
	const [loadingComments, setLoadingComments] = useState(true);
	const [loadingMore, setLoadingMore] = useState(false);
	const [error, setError] = useState("");
	const [showCommentForm, setShowCommentForm] = useState(false);
	const [sortBy, setSortBy] = useState<"newest" | "oldest" | "most-voted">("newest");
	const [hasMore, setHasMore] = useState(true);

	// Real-time polling state
	const [lastCommentCount, setLastCommentCount] = useState(0);
	const [isPolling, setIsPolling] = useState(false);
	const [userActivity, setUserActivity] = useState(false);
	const [newCommentsFetched, setNewCommentsFetched] = useState(false);

	useEffect(() => {
		fetchComments();
	}, [blogSlug, user]);

	const fetchComments = useCallback(
		async (page = 1, append = false) => {
			try {
				if (page === 1) {
					setLoadingComments(true);
				} else {
					setLoadingMore(true);
				}

				const url = new URL(`${API_URL}/api/comments/${encodeURIComponent(blogSlug)}`);
				url.searchParams.set("page", page.toString());
				url.searchParams.set("limit", "10");

				if (user?.uid) {
					url.searchParams.set("userId", user.uid);
				}

				const response = await fetch(url.toString());
				if (!response.ok) throw new Error("Failed to fetch comments");

				const data = await response.json();

				if (append) {
					setComments(prev => [...prev, ...data]);
				} else {
					setComments(data);
				}

				// Check if there are more comments
				setHasMore(data.length === 10);
			} catch (err) {
				console.error("Error fetching comments:", err);
				setError("Failed to load comments");
			} finally {
				setLoadingComments(false);
				setLoadingMore(false);
			}
		},
		[blogSlug, user?.uid]
	);

	const loadMoreComments = useCallback(
		async (page: number) => {
			await fetchComments(page, true);
		},
		[fetchComments]
	);

	// Update last comment count when comments change
	useEffect(() => {
		setLastCommentCount(comments.length);
	}, [comments]);

	// User activity detection - pause polling when user is active
	useEffect(() => {
		let activityTimeout: number;

		const handleUserActivity = () => {
			// Only update state if we're not already in user activity mode
			if (!userActivity) {
				setUserActivity(true);
			}
			clearTimeout(activityTimeout);
			activityTimeout = window.setTimeout(() => {
				setUserActivity(false);
			}, 10000); // Resume polling after 10 seconds of inactivity (increased from 5)
		};

		// Listen for user interactions, but be more selective
		const events = ["mousedown", "keypress", "scroll", "touchstart"]; // Removed mousemove as it's too frequent
		events.forEach(event => {
			document.addEventListener(event, handleUserActivity, { passive: true });
		});

		return () => {
			events.forEach(event => {
				document.removeEventListener(event, handleUserActivity);
			});
			clearTimeout(activityTimeout);
		};
	}, [userActivity]);

	// Real-time polling effect
	useEffect(() => {
		if (!user || userActivity || isPolling) return;

		const pollInterval = setInterval(async () => {
			if (userActivity) return; // Skip if user is active

			setIsPolling(true);
			try {
				const url = new URL(`${API_URL}/api/comments/${encodeURIComponent(blogSlug)}`);
				url.searchParams.set("page", "1");
				url.searchParams.set("limit", "10");
				if (user?.uid) {
					url.searchParams.set("userId", user.uid);
				}

				const response = await fetch(url.toString());
				if (response.ok) {
					const data = await response.json();

					// Check if there are new comments and auto-refresh
					if (data.length > lastCommentCount) {
						// Auto-fetch new comments
						await fetchComments();
						// Show brief flash indicator
						setNewCommentsFetched(true);
						setTimeout(() => setNewCommentsFetched(false), 2000);
					}
				}
			} catch (err) {
				console.error("Error polling for new comments:", err);
			} finally {
				setIsPolling(false);
			}
		}, 10000); // Poll every 10 seconds

		return () => clearInterval(pollInterval);
	}, [blogSlug, user, userActivity, isPolling, lastCommentCount, fetchComments]);

	const sortComments = useCallback(
		(commentsToSort: Comment[]): Comment[] => {
			const sortCommentTree = (commentTree: Comment[]): Comment[] => {
				return commentTree
					.sort((a, b) => {
						let comparison = 0;

						switch (sortBy) {
							case "newest":
								comparison = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
								break;
							case "oldest":
								comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
								break;
							case "most-voted": {
								const aVotes = a.voteCount || 0;
								const bVotes = b.voteCount || 0;
								comparison = bVotes - aVotes;
								// If votes are equal, sort by newest
								if (comparison === 0) {
									comparison = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
								}
								break;
							}
						}

						return comparison;
					})
					.map(comment => ({
						...comment,
						replies: comment.replies ? sortCommentTree(comment.replies) : undefined,
					}));
			};

			return sortCommentTree(commentsToSort);
		},
		[sortBy]
	);

	const sortedComments = sortComments(comments);

	const addComment = useCallback(
		async (content: string, parentId?: string) => {
			try {
				const token = await getIdToken();
				if (!token) throw new Error("Not authenticated");

				// Extract GitHub username from current user with API fallback
				const githubUsername = user ? await getGitHubUsername(user) : "";

				const response = await fetch(`${API_URL}/api/comments`, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`,
					},
					body: JSON.stringify({
						blogSlug,
						content,
						parentId,
						githubUsername,
					}),
				});

				if (!response.ok) throw new Error("Failed to create comment");

				await response.json(); // Response is not used since we refresh comments

				// Refresh comments to get the complete data with user info
				await fetchComments();
			} catch (err) {
				console.error("Error creating comment:", err);
				throw err;
			}
		},
		[blogSlug, user, fetchComments]
	);

	const updateComment = useCallback(async (commentId: string, content: string) => {
		try {
			const token = await getIdToken();
			if (!token) throw new Error("Not authenticated");

			const response = await fetch(`${API_URL}/api/comments/${commentId}`, {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({ content }),
			});

			if (!response.ok) throw new Error("Failed to update comment");

			const updatedComment = await response.json();
			setComments(prev => prev.map(comment => (comment.id === commentId ? updatedComment : comment)));
		} catch (err) {
			console.error("Error updating comment:", err);
			throw err;
		}
	}, []);

	const deleteComment = useCallback(async (commentId: string) => {
		try {
			const token = await getIdToken();
			if (!token) throw new Error("Not authenticated");

			const response = await fetch(`${API_URL}/api/comments/${commentId}`, {
				method: "DELETE",
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});

			if (!response.ok) throw new Error("Failed to delete comment");

			setComments(prev => prev.filter(comment => comment.id !== commentId));
		} catch (err) {
			console.error("Error deleting comment:", err);
			throw err;
		}
	}, []);

	const voteComment = useCallback(
		async (commentId: string, voteType: number) => {
			try {
				const token = await getIdToken();
				if (!token) throw new Error("Not authenticated");

				// Recursive function to update nested comments
				const updateCommentInTree = (commentTree: Comment[]): Comment[] => {
					return commentTree.map(comment => {
						if (comment.id === commentId) {
							// Ensure voteCount is a number
							const currentVoteCount = Number(comment.voteCount) || 0;
							const currentUserVote = Number(comment.userVote) || 0;

							// Calculate new vote count based on previous vote
							let newVoteCount = currentVoteCount;
							if (currentUserVote === 0) {
								// No previous vote, add the new vote
								newVoteCount = voteType === 1 ? currentVoteCount + 1 : currentVoteCount - 1;
							} else if (currentUserVote === voteType) {
								// Same vote type, remove the vote
								newVoteCount = voteType === 1 ? currentVoteCount - 1 : currentVoteCount + 1;
							} else {
								// Different vote type, change the vote (add 2 to the difference)
								newVoteCount = voteType === 1 ? currentVoteCount + 2 : currentVoteCount - 2;
							}

							// Update user vote state
							const newUserVote = currentUserVote === voteType ? 0 : voteType;

							return {
								...comment,
								voteCount: newVoteCount,
								userVote: newUserVote,
							};
						}

						// Recursively update replies if they exist
						if (comment.replies && comment.replies.length > 0) {
							return {
								...comment,
								replies: updateCommentInTree(comment.replies),
							};
						}

						return comment;
					});
				};

				// Optimistically update the vote count and user vote state
				setComments(prev => updateCommentInTree(prev));

				const response = await fetch(`${API_URL}/api/comments/${commentId}/vote`, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${token}`,
					},
					body: JSON.stringify({ voteType }),
				});

				if (!response.ok) throw new Error("Failed to vote on comment");

				// Don't refetch on success - optimistic update is sufficient
				// Only refetch on error to revert optimistic update
			} catch (err) {
				console.error("Error voting on comment:", err);
				// Revert optimistic update on error
				await fetchComments();
				throw err;
			}
		},
		[fetchComments]
	);

	const isEmpty = !loadingComments && !error && comments.length === 0;
	const canComment = user || signInAvailable;
	const promptText = [
		isEmpty && (canComment ? "No comments yet. Be the first." : "No comments yet."),
		!isEmpty && !user && signInAvailable && "Sign in to leave a comment.",
		!canComment && "Sign-in isn't available on this copy of the site, so comments are read-only.",
	]
		.filter(Boolean)
		.join(" ");

	return (
		<section className="post-section comments-section" aria-label="Comments">
			<header className="comments-head">
				<h2 id="comments" className="post-section-title" tabIndex={-1}>
					Comments
				</h2>
				{comments.length >= 2 && (
					<select
						className="form-select form-select-sm comments-sort"
						aria-label="Sort comments"
						value={sortBy}
						onChange={e => setSortBy((e.target as HTMLSelectElement).value as "newest" | "oldest" | "most-voted")}
					>
						<option value="newest">Newest</option>
						<option value="oldest">Oldest</option>
						<option value="most-voted">Most Voted</option>
					</select>
				)}
				{isPolling && (
					<span className="text-muted small">
						<i className="fas fa-sync-alt fa-spin me-1" aria-hidden="true"></i>
						Live
					</span>
				)}
			</header>

			<div className="comments-main">
				{loading ? (
					<div className="loading-comments">
						<LoadingSpinner />
					</div>
				) : (
					<>
						<div className="comments-prompt">
							{!showCommentForm && <p className="comments-prompt-text">{promptText}</p>}
							{!user && signInAvailable && <LoginButton />}
							{user && !showCommentForm && (
								<button type="button" className="post-pill" onClick={() => setShowCommentForm(true)}>
									Post Comment
								</button>
							)}
						</div>
						{user && showCommentForm && <CommentForm onSubmit={addComment} onCancel={() => setShowCommentForm(false)} />}

						<div className={`comments-list-wrapper ${newCommentsFetched ? "new-comments-flash" : ""}`}>
							{loadingComments ? (
								<div className="loading-comments">
									<LoadingSpinner />
									<p className="text-muted mt-2">Loading comments...</p>
								</div>
							) : error ? (
								<p className="comments-error text-danger">{error}</p>
							) : (
								<CommentList
									comments={sortedComments}
									onUpdate={updateComment}
									onDelete={deleteComment}
									onVote={voteComment}
									onAddComment={addComment}
									currentUserId={user?.uid}
									hasMore={hasMore}
									onLoadMore={loadMoreComments}
									loading={loadingMore}
								/>
							)}
						</div>
					</>
				)}
			</div>
		</section>
	);
};
