import { BlogPost } from "../types/blog-editor.types";

// Posts the Blog section has already downloaded, by slug. The list comes with every post's full
// text, so opening one from it needs no second request and no loading screen.
const postsBySlug = new Map<string, BlogPost>();
let rememberedList: BlogPost[] | null = null;

export const rememberPosts = (posts: BlogPost[]) => {
	postsBySlug.clear();
	posts.forEach(post => postsBySlug.set(post.slug, post));
	rememberedList = posts;
};

export const rememberedPost = (slug?: string): BlogPost | null => (slug && postsBySlug.get(slug)) || null;

// The whole list the Blog section downloaded, for the post number and "Keep reading".
// null when the list was never downloaded.
export const rememberedPostList = (): BlogPost[] | null => rememberedList;
