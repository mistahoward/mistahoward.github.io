import { DatabaseSync } from "node:sqlite";
import { badTokens, keysResponse, makeToken, PROJECT_ID } from "../../setup/firebase-tokens";
import { mergeCommentEdit } from "../../../frontend/src/utils/commentTree";

// Runs the real comment routes against an in-memory SQLite database, through the part of D1's API that Drizzle uses.

const ADMIN_GITHUB_ID = "32844142";

const createDb = () => {
	const sqlite = new DatabaseSync(":memory:");
	sqlite.exec(`
		CREATE TABLE Users (id TEXT PRIMARY KEY, display_name TEXT NOT NULL, photo_url TEXT, github_username TEXT,
			role TEXT DEFAULT 'user', created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
		CREATE TABLE Comments (id TEXT PRIMARY KEY, blog_slug TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES Users(id),
			parent_id TEXT, content TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP,
			updated_at TEXT DEFAULT CURRENT_TIMESTAMP, is_edited INTEGER DEFAULT 0, is_deleted INTEGER DEFAULT 0);
		CREATE TABLE Votes (id TEXT PRIMARY KEY, comment_id TEXT NOT NULL REFERENCES Comments(id),
			user_id TEXT NOT NULL REFERENCES Users(id), vote_type INTEGER NOT NULL,
			created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
		INSERT INTO Users (id, display_name, github_username) VALUES ('user-1', 'One', 'saved-name'), ('user-2', 'Two', 'two');
		INSERT INTO Comments (id, blog_slug, user_id, content) VALUES ('c1', 'post', 'user-1', 'first'), ('c2', 'post', 'user-2', 'second');
		INSERT INTO Votes (id, comment_id, user_id, vote_type) VALUES ('v1', 'c1', 'user-1', 1), ('v2', 'c1', 'user-2', 1);
	`);

	const prepare = (query: string) => {
		const bound = (params: any[]) => ({
			run: async () => sqlite.prepare(query).run(...params),
			all: async () => ({ results: sqlite.prepare(query).all(...params) }),
			raw: async () => {
				const statement = sqlite.prepare(query);
				statement.setReturnArrays(true);
				return statement.all(...params);
			},
		});
		return { ...bound([]), bind: (...params: any[]) => bound(params) };
	};
	return { sqlite, d1: { prepare } };
};

let db: ReturnType<typeof createDb>;
let routes: any;
let githubProfile: { login: string; name: string | null } | null;
let keysWork: boolean;

const dump = () => ["Users", "Comments", "Votes"].map(table => db.sqlite.prepare(`SELECT * FROM ${table}`).all());
const row = (query: string) => db.sqlite.prepare(query).get() as any;

const send = (method: string, path: string, token?: string, body?: unknown, ip = "203.0.113.1"): Promise<Response> =>
	routes.handle(
		new Request(`https://api.test/api/comments${path}`, {
			method,
			headers: {
				Origin: "https://site.test",
				"cf-connecting-ip": ip,
				...(token !== undefined && { Authorization: `Bearer ${token}` }),
			},
			body: body && JSON.stringify(body),
		}),
		{ DB: db.d1, FIREBASE_PROJECT_ID: PROJECT_ID, CORS_ORIGIN: "https://other.test,https://site.test" },
		{}
	);

beforeEach(() => {
	// A fresh copy of the routes starts with empty rate limits and no cached keys.
	jest.resetModules();
	routes = require("@backend/routes/comments").default;
	db = createDb();
	githubProfile = { login: "octo-example", name: "Zoë Example" };
	keysWork = true;
	jest.spyOn(global, "fetch").mockImplementation(async input => {
		const url = String(input);
		if (url.startsWith("https://www.googleapis.com/")) return keysWork ? keysResponse() : new Response("", { status: 500 });
		if (url === "https://api.github.com/user/1001" || url === `https://api.github.com/user/${ADMIN_GITHUB_ID}`) {
			return githubProfile ? new Response(JSON.stringify(githubProfile)) : new Response("", { status: 403 });
		}
		throw new Error(`Unexpected request to ${url}`);
	});
});

afterEach(() => jest.restoreAllMocks());

const writes: [string, string, string, unknown?][] = [
	["creating", "POST", "", { blogSlug: "post", content: "hello" }],
	["editing", "PUT", "/c1", { content: "changed" }],
	["deleting", "DELETE", "/c1"],
	["voting", "POST", "/c1/vote", { voteType: -1 }],
	["removing a vote", "DELETE", "/c1/vote"],
];

describe.each(writes)("%s", (_name, method, path, body) => {
	it("needs a token", async () => {
		const before = dump();
		const response = await send(method, path, undefined, body);
		expect(response.status).toBe(401);
		// Without this header the browser hides the 401 from the site.
		expect(response.headers.get("Access-Control-Allow-Origin")).toBe("https://site.test");
		expect(dump()).toEqual(before);
	});

	it.each(Object.keys(badTokens))("refuses a token %s", async name => {
		const before = dump();
		expect((await send(method, path, badTokens[name](), body)).status).toBe(401);
		expect(dump()).toEqual(before);
	});

	it("is refused while tokens can't be checked", async () => {
		keysWork = false;
		const before = dump();
		expect((await send(method, path, makeToken(), body)).status).toBe(503);
		expect(dump()).toEqual(before);
	});

	it("works with a valid token", async () => {
		expect((await send(method, path, makeToken(), body)).ok).toBe(true);
	});
});

describe("ownership", () => {
	it("stops people editing or deleting someone else's comment", async () => {
		const before = dump();
		expect((await send("PUT", "/c2", makeToken(), { content: "changed", userId: "user-2" })).status).toBe(403);
		expect((await send("DELETE", "/c2", makeToken())).status).toBe(403);
		expect(dump()).toEqual(before);
	});

	it("only touches the signed-in user's vote", async () => {
		await send("DELETE", "/c1/vote", makeToken());
		expect(db.sqlite.prepare("SELECT id FROM Votes").all()).toEqual([expect.objectContaining({ id: "v2" })]);
	});
});

describe("the commenter's profile", () => {
	const github = (id: string) => ({ firebase: { identities: { "github.com": [id] }, sign_in_provider: "github.com" } });
	const comment = async (claims: Record<string, unknown>, extra = {}) => {
		const token = makeToken({ claims: { sub: "user-3", ...claims } });
		const response = await send("POST", "", token, { blogSlug: "post", content: "hello", ...extra });
		expect(response.status).toBe(201);
		return (await response.json()) as any;
	};

	it("ignores identity fields in the request body", async () => {
		const extra = { githubUsername: "mistahoward", role: "admin", userId: "user-2", user: { uid: "user-2" } };
		expect(await comment({}, extra)).toMatchObject({
			userId: "user-3",
			user: { id: "user-3", role: "user", githubUsername: "octo-example", displayName: "Zoë Example" },
		});
	});

	it("doesn't give the admin badge for a matching name, email or picture", async () => {
		const claims = {
			name: "mistahoward",
			email: "mistahoward@example.com",
			picture: `https://avatars.githubusercontent.com/u/${ADMIN_GITHUB_ID}`,
		};
		expect((await comment(claims)).user.role).toBe("user");
	});

	it("gives the admin badge to Jay's GitHub account", async () => {
		expect((await comment(github(ADMIN_GITHUB_ID))).user.role).toBe("admin");
	});

	it("takes the badge away from a saved user who isn't the admin", async () => {
		db.sqlite.exec("UPDATE Users SET role = 'admin' WHERE id = 'user-1'");
		await comment({ sub: "user-1" });
		expect(row("SELECT role FROM Users WHERE id = 'user-1'").role).toBe("user");
	});

	it("still posts when GitHub doesn't answer, keeping what's saved", async () => {
		githubProfile = null;
		expect((await comment({})).user).toMatchObject({ githubUsername: null, displayName: "Zoë Example" });
		expect((await comment({ sub: "user-1", name: "Old Name" })).user).toMatchObject({
			githubUsername: "saved-name",
			displayName: "One",
		});
	});

	it("uses the current GitHub name over the one Firebase saved", async () => {
		githubProfile = { login: "octo-example", name: "New Name" };
		expect((await comment({ name: "Old Name" })).user.displayName).toBe("New Name");
		expect((await comment({ sub: "user-1", name: "Old Name" })).user.displayName).toBe("New Name");
	});

	it("falls back to the token's name, then the username, when GitHub has no name", async () => {
		githubProfile = { login: "octo-example", name: null };
		expect((await comment({})).user.displayName).toBe("Zoë Example");
		expect((await comment({ sub: "user-4", name: undefined })).user.displayName).toBe("octo-example");
	});
});

describe("voting", () => {
	it("works for someone who has never commented, and saves their profile", async () => {
		const token = makeToken({ claims: { sub: "user-3" } });
		expect((await send("POST", "/c1/vote", token, { voteType: 1 })).ok).toBe(true);
		expect(row("SELECT vote_type FROM Votes WHERE user_id = 'user-3'").vote_type).toBe(1);
		expect(row("SELECT display_name, github_username, role FROM Users WHERE id = 'user-3'")).toEqual({
			display_name: "Zoë Example",
			github_username: "octo-example",
			role: "user",
		});
	});

	it("leaves a saved profile alone", async () => {
		const before = row("SELECT * FROM Users WHERE id = 'user-1'");
		expect((await send("POST", "/c2/vote", makeToken(), { voteType: 1 })).ok).toBe(true);
		expect(row("SELECT * FROM Users WHERE id = 'user-1'")).toEqual(before);
	});
});

describe("rate limits", () => {
	const post = (sub: string, ip?: string) =>
		send("POST", "", makeToken({ claims: { sub } }), { blogSlug: "post", content: "hello" }, ip);
	const vote = (sub: string) => send("POST", "/c1/vote", makeToken({ claims: { sub } }), { voteType: 1 });

	it("counts comments per user, not for everyone at once", async () => {
		for (let i = 0; i < 5; i++) expect((await post("user-3")).status).toBe(201);
		expect((await post("user-3")).status).toBe(429);
		expect((await post("user-3", "198.51.100.7")).status).toBe(429);
		expect((await post("user-4")).status).toBe(201);
	});

	it("counts votes per user, not for everyone at once", async () => {
		for (let i = 0; i < 20; i++) expect((await vote("user-3")).ok).toBe(true);
		expect((await vote("user-3")).status).toBe(429);
		expect((await vote("user-4")).ok).toBe(true);
	});

	it("counts requests without a valid token by IP", async () => {
		const body = { blogSlug: "post", content: "hello" };
		for (let i = 0; i < 5; i++) expect((await send("POST", "", makeToken({ forged: true }), body)).status).toBe(401);
		expect((await send("POST", "", undefined, body)).status).toBe(429);
		expect((await send("POST", "", undefined, body, "198.51.100.7")).status).toBe(401);
		expect((await post("user-3")).status).toBe(201);
	});
});

describe("editing", () => {
	it("returns what the page needs to update the comment in place, replies included", async () => {
		db.sqlite.exec("INSERT INTO Comments (id, blog_slug, user_id, parent_id, content) VALUES ('r1', 'post', 'user-1', 'c1', 'reply')");
		const loaded = await (await send("GET", "/post")).json();
		const edit = await (await send("PUT", "/r1", makeToken(), { content: "changed" })).json();

		const reply = mergeCommentEdit(loaded, edit).find((c: any) => c.id === "c1")!.replies![0];
		expect(reply).toMatchObject({ id: "r1", content: "changed", isEdited: true, user: { displayName: "One" } });
		const top = mergeCommentEdit(loaded, { ...edit, id: "c1" }).find((c: any) => c.id === "c1")!;
		expect(top).toMatchObject({ content: "changed", voteCount: loaded.find((c: any) => c.id === "c1").voteCount, replies: [expect.objectContaining({ id: "r1" })] });
	});
});
