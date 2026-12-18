// .cjs because .gitignore skips *.js, which would leave this file out of the repo.
/** @type {import('jest').Config} */
module.exports = {
	testEnvironment: "node",
	roots: ["<rootDir>/unit/backend"],
	setupFiles: ["<rootDir>/setup/setup.backend.ts"],
	moduleNameMapper: { "^@backend/(.*)$": "<rootDir>/../backend/src/$1" },
	transform: {
		"^.+\\.ts$": [
			"ts-jest",
			{
				diagnostics: false,
				tsconfig: {
					target: "ES2022",
					module: "CommonJS",
					moduleResolution: "node",
					esModuleInterop: true,
					isolatedModules: true,
				},
			},
		],
	},
	coverageDirectory: "<rootDir>/coverage/backend",
};
