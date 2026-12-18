import { Comment } from "../types/comment-list.types";

/** The fields an edit changes, as `PUT /api/comments/:id` returns them. */
export type CommentEdit = Pick<Comment, "id" | "content" | "isEdited" | "updatedAt">;

/**
 * Puts an edit into the comment it belongs to, at any depth, and keeps everything else
 * on it (author, votes, replies). Comments that aren't on the path keep their identity.
 */
export const mergeCommentEdit = (tree: Comment[], edit: CommentEdit): Comment[] => {
	let changed = false;
	const next = tree.map(comment => {
		if (comment.id === edit.id) {
			changed = true;
			return { ...comment, content: edit.content, isEdited: edit.isEdited, updatedAt: edit.updatedAt };
		}
		if (comment.replies?.length) {
			const replies = mergeCommentEdit(comment.replies, edit);
			if (replies !== comment.replies) {
				changed = true;
				return { ...comment, replies };
			}
		}
		return comment;
	});
	return changed ? next : tree;
};
