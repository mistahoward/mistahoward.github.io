import { InvalidTokenError, verifyIdToken } from '../utils/firebase-token';

// The site's Firebase project. It's public: the frontend ships it too.
const FIREBASE_PROJECT_ID = 'portfolio-40a7c';

interface Env {
	DB: D1Database;
	ADMIN_SECRET?: string;
	CORS_ORIGIN?: string;
	FIREBASE_PROJECT_ID?: string;
}

// Admin authentication middleware
export const requireAdmin = (request: Request, env: Env) => {
	const authHeader = request.headers.get('Authorization');
	if (!authHeader || !authHeader.startsWith('Bearer ')) {
		return new Response(JSON.stringify({ error: 'Unauthorized' }), {
			status: 401,
			headers: getCorsHeaders(env, request),
		});
	}

	const token = authHeader.substring(7);
	if (token !== env.ADMIN_SECRET) {
		return new Response(JSON.stringify({ error: 'Invalid token' }), {
			status: 403,
			headers: getCorsHeaders(env, request),
		});
	}

	return null; // Continue to next handler
};

// Firebase authentication middleware for comments. Sets request.user from the verified token.
export const requireAuth = async (request: Request, env: Env) => {
	const authHeader = request.headers.get('Authorization');
	if (!authHeader || !authHeader.startsWith('Bearer ')) {
		return errorResponse('Unauthorized - No token provided', env, 401, request);
	}

	try {
		const projectId = env.FIREBASE_PROJECT_ID || FIREBASE_PROJECT_ID;
		(request as any).user = await verifyIdToken(authHeader.substring(7), projectId);
		return null; // Continue to next handler
	} catch (error) {
		if (error instanceof InvalidTokenError) {
			return errorResponse('Unauthorized - Invalid token', env, 401, request);
		}
		console.error('Could not check a sign-in token:', error);
		return errorResponse('Sign-in can\'t be checked right now. Please try again.', env, 503, request);
	}
};

// CORS headers helper
export const getCorsHeaders = (env: Env, request?: Request) => {
	const origin = request?.headers.get('Origin');
	// CORS_ORIGIN may be a comma-separated list of allowed origins
	const allowedOrigins = (env.CORS_ORIGIN || 'http://localhost:5173')
		.split(',')
		.map((o) => o.trim())
		.filter(Boolean);
	const isLocal = origin && (origin.includes('localhost') || origin.includes('127.0.0.1'));
	const allowedOrigin = origin && (isLocal || allowedOrigins.includes(origin))
		? origin
		: allowedOrigins[0];

	return {
		'Content-Type': 'application/json',
		'Access-Control-Allow-Origin': allowedOrigin,
		'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
		'Access-Control-Allow-Headers': 'Content-Type, Authorization',
	};
};

// Legacy corsHeaders for backward compatibility (deprecated)
export const corsHeaders = {
	'Content-Type': 'application/json',
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
	'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// Error response helper
export const errorResponse = (message: string, env?: Env, status: number = 500, request?: Request) => {
	const headers = env ? getCorsHeaders(env, request) : corsHeaders;
	return new Response(JSON.stringify({ error: message }), {
		status,
		headers,
	});
};

// Success response helper
export const successResponse = (data: any, env?: Env, status: number = 200, request?: Request) => {
	const headers = env ? getCorsHeaders(env, request) : corsHeaders;
	return new Response(JSON.stringify(data), {
		status,
		headers,
	});
};
