// Verifies Firebase ID tokens with Web Crypto, following
// https://firebase.google.com/docs/auth/admin/verify-id-tokens#verify_id_tokens_using_a_third-party_jwt_library

const KEYS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const SIGNING_ALGORITHM = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
// How far ahead of ours Google's clock may be.
const CLOCK_SKEW_SECONDS = 60;

/** A signed-in user, built only from verified token claims. */
export interface VerifiedUser {
	uid: string;
	/** GitHub's numeric account id. Unlike the name and picture, the user can't edit it. */
	githubId?: string;
	displayName?: string;
	photoURL?: string;
}

/** The token is malformed, forged, expired or meant for another project. */
export class InvalidTokenError extends Error {}

interface KeyCache {
	keys: Map<string, CryptoKey>;
	expiresAt: number;
}

let keyCache: KeyCache | null = null;

const getSigningKeys = async (): Promise<Map<string, CryptoKey>> => {
	if (keyCache && keyCache.expiresAt > Date.now()) return keyCache.keys;

	const response = await fetch(KEYS_URL);
	if (!response.ok) throw new Error(`Couldn't load the Firebase signing keys (${response.status})`);

	const { keys: jwks } = await response.json() as { keys: (JsonWebKey & { kid: string })[] };
	const keys = new Map(await Promise.all(jwks.map(async (jwk) => [
		jwk.kid,
		await crypto.subtle.importKey('jwk', jwk, SIGNING_ALGORITHM, false, ['verify']),
	] as [string, CryptoKey])));

	// Age is how long a shared cache already held the response, so it counts against max-age.
	const maxAge = Number(/max-age=(\d+)/.exec(response.headers.get('Cache-Control') || '')?.[1] || 0);
	const age = Number(response.headers.get('Age')) || 0;
	keyCache = { keys, expiresAt: Date.now() + (maxAge - age) * 1000 };
	return keys;
};

const decodeBase64Url = (text: string): Uint8Array => {
	const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
	return Uint8Array.from(binary, (char) => char.charCodeAt(0));
};

const parseToken = (token: string) => {
	const parts = token.split('.');
	if (parts.length !== 3) throw new InvalidTokenError('Not a JWT');

	try {
		const [header, payload] = parts
			.slice(0, 2)
			.map((part) => JSON.parse(new TextDecoder().decode(decodeBase64Url(part))));
		if (!header || !payload) throw new Error('Empty header or payload');
		return {
			header,
			payload,
			signature: decodeBase64Url(parts[2]),
			signedData: new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
		};
	} catch {
		throw new InvalidTokenError('Malformed JWT');
	}
};

const checkClaims = (payload: any, projectId: string) => {
	const now = Math.floor(Date.now() / 1000);
	const isPast = (time: unknown) => typeof time === 'number' && time <= now + CLOCK_SKEW_SECONDS;

	if (payload.aud !== projectId) throw new InvalidTokenError('Wrong audience');
	if (payload.iss !== `https://securetoken.google.com/${projectId}`) throw new InvalidTokenError('Wrong issuer');
	if (typeof payload.sub !== 'string' || !payload.sub) throw new InvalidTokenError('Missing subject');
	if (typeof payload.exp !== 'number' || payload.exp <= now) throw new InvalidTokenError('Expired');
	if (!isPast(payload.iat) || !isPast(payload.auth_time)) throw new InvalidTokenError('Issued in the future');
};

const textClaim = (value: unknown) => (typeof value === 'string' && value ? value : undefined);

/**
 * Returns the token's user, or throws InvalidTokenError when the token can't be trusted.
 * Any other error means the check itself couldn't run, such as when Google's keys don't load.
 */
export const verifyIdToken = async (token: string, projectId: string): Promise<VerifiedUser> => {
	const {
		header, payload, signature, signedData,
	} = parseToken(token);

	if (header.alg !== 'RS256') throw new InvalidTokenError('Wrong algorithm');
	checkClaims(payload, projectId);

	const key = (await getSigningKeys()).get(header.kid);
	if (!key) throw new InvalidTokenError('Unknown signing key');
	if (!await crypto.subtle.verify(SIGNING_ALGORITHM.name, key, signature, signedData)) {
		throw new InvalidTokenError('Wrong signature');
	}

	const githubId = payload.firebase?.identities?.['github.com']?.[0];
	return {
		uid: payload.sub,
		githubId: githubId === undefined ? undefined : String(githubId),
		displayName: textClaim(payload.name),
		photoURL: textClaim(payload.picture),
	};
};
