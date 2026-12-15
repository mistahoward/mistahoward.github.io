import { BlogPost } from "../types/blog-editor.types";

// Posts the Blog section has already downloaded, by slug. The list comes with every post's full
// text, so opening one from it needs no second request and no loading screen.
const postsBySlug = new Map<string, BlogPost>();

export const rememberPosts = (posts: BlogPost[]) => {
	postsBySlug.clear();
	posts.forEach(post => postsBySlug.set(post.slug, post));
};

export const rememberedPost = (slug?: string): BlogPost | null => (slug && postsBySlug.get(slug)) || null;
