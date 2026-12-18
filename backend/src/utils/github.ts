// Jay's GitHub account id (github.com/mistahoward). It stays the same if the username changes.
const ADMIN_GITHUB_ID = '32844142';

export const isAdminGitHubId = (githubId?: string) => githubId === ADMIN_GITHUB_ID;

export interface GitHubProfile {
	login: string;
	/** The name on the GitHub profile, which can be blank. */
	name?: string;
}

/** The current profile for a GitHub account id, or undefined when GitHub doesn't answer. */
export const getGitHubProfile = async (githubId?: string): Promise<GitHubProfile | undefined> => {
	if (!githubId || !/^\d+$/.test(githubId)) return undefined;

	try {
		const response = await fetch(`https://api.github.com/user/${githubId}`, {
			headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-backend' },
			signal: AbortSignal.timeout(3000),
		});
		if (!response.ok) return undefined;
		const { login, name } = await response.json() as { login?: string; name?: string | null };
		if (!login) return undefined;
		return { login, name: name?.trim() || undefined };
	} catch {
		return undefined;
	}
};
