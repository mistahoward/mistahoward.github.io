import { describe, it, expect } from "@jest/globals";
import { mergeCommentEdit } from "../../../frontend/src/utils/commentTree";
import { Comment } from "../../../frontend/src/types/comment-list.types";

const comment = (id: string, replies: Comment[] = []): Comment => ({
	id,
	blogSlug: "post",
	userId: "user-1",
	content: `text of ${id}`,
	createdAt: "2026-01-01 00:00:00",
	updatedAt: "2026-01-01 00:00:00",
	isEdited: false,
	isDeleted: false,
	voteCount: 3,
	userVote: 1,
	user: { id: "user-1", displayName: "One", githubUsername: "one" },
	replies,
});

const edit = (id: string) => ({ id, content: "changed", isEdited: true, updatedAt: "2026-02-02 00:00:00" });

describe("mergeCommentEdit", () => {
	it("keeps the author, votes and replies of an edited comment", () => {
		const tree = [comment("a", [comment("a1")]), comment("b")];
		const [a, b] = mergeCommentEdit(tree, edit("a"));
		expect(a).toEqual({ ...tree[0], content: "changed", isEdited: true, updatedAt: "2026-02-02 00:00:00" });
		expect(b).toBe(tree[1]);
	});

	it("updates a nested reply in place", () => {
		const tree = [comment("a", [comment("a1", [comment("a1x")])]), comment("b")];
		const next = mergeCommentEdit(tree, edit("a1x"));
		expect(next[0].replies![0].replies![0]).toMatchObject({ id: "a1x", content: "changed", isEdited: true, voteCount: 3 });
		expect(next[0].replies![0].user.displayName).toBe("One");
		expect(next[1]).toBe(tree[1]);
	});

	it("ignores fields the server sends beyond the edit", () => {
		const [a] = mergeCommentEdit([comment("a")], { ...edit("a"), user: undefined, replies: [] } as any);
		expect(a.user.displayName).toBe("One");
	});

	it("returns the same list when the comment isn't there", () => {
		const tree = [comment("a", [comment("a1")])];
		expect(mergeCommentEdit(tree, edit("zzz"))).toBe(tree);
	});
});
