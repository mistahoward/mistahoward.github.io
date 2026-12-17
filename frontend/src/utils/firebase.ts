import { initializeApp } from "firebase/app";
import { getAuth, GithubAuthProvider, signInWithPopup, signOut, onAuthStateChanged, type Auth, type User } from "firebase/auth";

// Firebase configuration - these will come from environment variables
const firebaseConfig = {
	apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
	authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
	projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
	storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
	messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
	appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Firebase is only used for GitHub sign-in on blog comments. Start it only when its settings are present,
// so a missing or malformed setting (a preview build, a typo) turns off comment sign-in instead of
// crashing the whole site at load.
const startAuth = (): Auth | null => {
	const { apiKey, authDomain, projectId, appId } = firebaseConfig;
	if (!apiKey || !authDomain || !projectId || !appId) return null;
	try {
		return getAuth(initializeApp(firebaseConfig));
	} catch (error) {
		console.warn("Comment sign-in is off: Firebase couldn't start.", error);
		return null;
	}
};

const auth = startAuth();

/** Whether comment sign-in can work on this build. */
export const isAuthAvailable = auth !== null;

const SIGN_IN_UNAVAILABLE = "Comment sign-in isn't available on this copy of the site.";

// GitHub auth provider
const githubProvider = new GithubAuthProvider();
githubProvider.addScope("read:user");
githubProvider.addScope("user:email");

// Authentication functions
export const signInWithGitHub = async () => {
	if (!auth) throw new Error(SIGN_IN_UNAVAILABLE);
	try {
		const result = await signInWithPopup(auth, githubProvider);
		return result.user;
	} catch (error) {
		console.error("Error signing in with GitHub:", error);
		throw error;
	}
};

export const signOutUser = async () => {
	if (!auth) return;
	try {
		await signOut(auth);
	} catch (error) {
		console.error("Error signing out:", error);
		throw error;
	}
};

export const getCurrentUser = (): User | null => {
	return auth?.currentUser ?? null;
};

/** Without Firebase, reports "signed out" once and never again. */
export const onAuthStateChange = (callback: (user: User | null) => void) => {
	if (!auth) {
		callback(null);
		return () => {};
	}
	return onAuthStateChanged(auth, callback);
};

// Get ID token for API requests
export const getIdToken = async (): Promise<string | null> => {
	const user = auth?.currentUser;
	if (!user) return null;

	try {
		return await user.getIdToken();
	} catch (error) {
		console.error("Error getting ID token:", error);
		return null;
	}
};
