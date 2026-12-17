import { badTokens, keysResponse, makeToken, PROJECT_ID } from "../../setup/firebase-tokens";

let fetchMock: jest.SpyInstance;
let tokens: typeof import("@backend/utils/firebase-token");

beforeEach(() => {
	// A fresh copy of the module starts with no cached keys.
	jest.resetModules();
	tokens = require("@backend/utils/firebase-token");
	fetchMock = jest.spyOn(global, "fetch").mockImplementation(async () => keysResponse());
});

afterEach(() => {
	jest.useRealTimers();
	jest.restoreAllMocks();
});

describe("verifyIdToken", () => {
	it("returns the user from a valid token", async () => {
		await expect(tokens.verifyIdToken(makeToken(), PROJECT_ID)).resolves.toEqual({
			uid: "user-1",
			githubId: "1001",
			displayName: "Zoë Example",
			photoURL: "https://avatars.githubusercontent.com/u/1001?v=4",
		});
	});

	it("leaves out the GitHub id for other sign-in methods", async () => {
		const token = makeToken({ claims: { firebase: { identities: {}, sign_in_provider: "anonymous" } } });
		expect((await tokens.verifyIdToken(token, PROJECT_ID)).githubId).toBeUndefined();
	});

	it.each(Object.keys(badTokens))("refuses a token %s", async name => {
		await expect(tokens.verifyIdToken(badTokens[name](), PROJECT_ID)).rejects.toBeInstanceOf(tokens.InvalidTokenError);
	});

	it("keeps Google's keys for as long as their cache headers say", async () => {
		jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });
		const token = makeToken();

		await tokens.verifyIdToken(token, PROJECT_ID);
		jest.setSystemTime(Date.now() + 599_000);
		await tokens.verifyIdToken(token, PROJECT_ID);
		expect(fetchMock).toHaveBeenCalledTimes(1);

		jest.setSystemTime(Date.now() + 2_000);
		await tokens.verifyIdToken(token, PROJECT_ID);
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it("doesn't blame the token when the keys can't be loaded", async () => {
		fetchMock.mockResolvedValue(new Response("", { status: 500 }));
		const error = await tokens.verifyIdToken(makeToken(), PROJECT_ID).catch(e => e);
		expect(error).toBeInstanceOf(Error);
		expect(error).not.toBeInstanceOf(tokens.InvalidTokenError);
	});
});
