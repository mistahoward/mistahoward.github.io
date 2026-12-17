import { generateKeyPairSync, sign } from "node:crypto";

// Signs Firebase-style ID tokens with a throwaway key pair, made fresh on every run.

export const PROJECT_ID = "test-project";
const KEY_ID = "test-key";

const google = generateKeyPairSync("rsa", { modulusLength: 2048 });
const stranger = generateKeyPairSync("rsa", { modulusLength: 2048 });

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const now = () => Math.floor(Date.now() / 1000);

interface TokenOptions {
	claims?: Record<string, unknown>;
	header?: Record<string, unknown>;
	/** Signs with a key Google never published. */
	forged?: boolean;
}

export const makeToken = ({ claims, header, forged }: TokenOptions = {}) => {
	const data = [
		{ alg: "RS256", kid: KEY_ID, typ: "JWT", ...header },
		{
			iss: `https://securetoken.google.com/${PROJECT_ID}`,
			aud: PROJECT_ID,
			sub: "user-1",
			iat: now() - 10,
			auth_time: now() - 10,
			exp: now() + 3600,
			name: "Zoë Example",
			picture: "https://avatars.githubusercontent.com/u/1001?v=4",
			firebase: { identities: { "github.com": ["1001"] }, sign_in_provider: "github.com" },
			...claims,
		},
	]
		.map(encode)
		.join(".");
	const key = forged ? stranger.privateKey : google.privateKey;
	return `${data}.${sign("sha256", Buffer.from(data), key).toString("base64url")}`;
};

/** Tokens that have to be refused, by what's wrong with them. */
export const badTokens: Record<string, () => string> = {
	"signed with another key": () => makeToken({ forged: true }),
	"unsigned": () => `${makeToken({ header: { alg: "none" } }).split(".").slice(0, 2).join(".")}.`,
	"without a signature": () => `${makeToken().split(".").slice(0, 2).join(".")}.`,
	"changed after signing": () => {
		const [header, , signature] = makeToken().split(".");
		return [header, makeToken({ claims: { sub: "user-2" } }).split(".")[1], signature].join(".");
	},
	"using another algorithm": () => makeToken({ header: { alg: "HS256" } }),
	"with an unknown key id": () => makeToken({ header: { kid: "other-key" } }),
	"expired": () => makeToken({ claims: { exp: now() - 1 } }),
	"without an expiry": () => makeToken({ claims: { exp: undefined } }),
	"issued in the future": () => makeToken({ claims: { iat: now() + 600 } }),
	"with a future sign-in time": () => makeToken({ claims: { auth_time: now() + 600 } }),
	"for another audience": () => makeToken({ claims: { aud: "other-project" } }),
	"from another issuer": () => makeToken({ claims: { iss: "https://securetoken.google.com/other-project" } }),
	"without a subject": () => makeToken({ claims: { sub: "" } }),
	"not a JWT": () => "nope",
	"malformed": () => "a.b.c",
};

export const keysResponse = () =>
	new Response(JSON.stringify({ keys: [{ ...google.publicKey.export({ format: "jwk" }), kid: KEY_ID }] }), {
		headers: { "Cache-Control": "public, max-age=1000", Age: "400" },
	});
