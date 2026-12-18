// Jay's GitHub account id (github.com/mistahoward). It stays the same if the username changes.
const ADMIN_GITHUB_ID = '32844142';

export const isAdminGitHubId = (githubId?: string) => githubId === ADMIN_GITHUB_ID;

/** The username for a GitHub account id, or undefined when GitHub doesn't answer. */
export const getGitHubUsername = async (githubId?: string): Promise<string | undefined> => {
	if (!githubId || !/^\d+$/.test(githubId)) return undefined;

	try {
		const response = await fetch(`https://api.github.com/user/${githubId}`, {
			headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-backend' },
			signal: AbortSignal.timeout(3000),
		});
		if (!response.ok) return undefined;
		const { login } = await response.json() as { login?: string };
		return login || undefined;
	} catch {
		return undefined;
	}
};
