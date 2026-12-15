// Builds a project's card image in the site's one style. The rules are in CLAUDE.md, "Project images".
//
//   node scripts/project-image/make.mjs --front today.png --back card.png --out project.png
//   node scripts/project-image/make.mjs --desktop board.png --front phone.png --out project.png
//
// Playwright comes from testing/ (run `npm install` there once).
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { parseArgs } from "node:util";

const { chromium } = createRequire(new URL("../../testing/package.json", import.meta.url))("@playwright/test");

const CANVAS = { width: 1600, height: 1000 };
const PHONE_SHOT = { width: 390, height: 756 };
const DESKTOP_SHOT = { width: 1280, height: 756 };

const { values: options } = parseArgs({
	options: {
		front: { type: "string" },
		back: { type: "string" },
		desktop: { type: "string" },
		out: { type: "string" },
		time: { type: "string", default: "9:41" },
	},
});

const isPhonePair = options.front && options.back && !options.desktop;
const isDesktop = options.desktop && !options.back;
if (!options.out?.endsWith(".png") || !(isPhonePair || isDesktop)) {
	throw new Error("Give --front and --back (two phones), or --desktop with an optional --front, plus --out <name>.png.");
}

const readShot = (path, expected) => {
	const png = readFileSync(path);
	if (png.toString("latin1", 1, 4) !== "PNG") throw new Error(`${path} isn't a PNG.`);
	const width = png.readUInt32BE(16);
	const height = png.readUInt32BE(20);
	const hasRightShape = Math.abs(width / height - expected.width / expected.height) < 0.005;
	const isSharpEnough = width >= expected.width * 2;
	if (!hasRightShape || !isSharpEnough) {
		throw new Error(
			`${path} is ${width}x${height}. Capture it with a ${expected.width}x${expected.height} viewport at 2x or 3x, so it isn't stretched or blurry.`
		);
	}
	return `data:image/png;base64,${png.toString("base64")}`;
};

const phone = (path, place) => `
	<div class="phone ${place}">
		<i class="button action"></i><i class="button up"></i><i class="button down"></i><i class="button power"></i>
		<div class="metal"><div class="bezel"><div class="screen">
			<div class="status"><b>${options.time}</b><span class="island"></span><span class="icons">
				<svg width="18" height="12" viewBox="0 0 18 12"><rect y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" width="3" height="12" rx="1"/></svg>
				<svg width="17" height="12" viewBox="0 0 17 12"><path d="M8.5 2.3c2.4 0 4.6.9 6.2 2.5l1.2-1.2A10.5 10.5 0 0 0 1.1 3.6l1.2 1.2A8.8 8.8 0 0 1 8.5 2.3zm0 3.8c1.4 0 2.7.5 3.6 1.4l1.2-1.2a6.8 6.8 0 0 0-9.6 0l1.2 1.2c.9-.9 2.2-1.4 3.6-1.4zm2.2 2.8a3.1 3.1 0 0 0-4.4 0l2.2 2.3z"/></svg>
				<svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.8" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="18" height="9" rx="2.5"/><path d="M25 4.5v4c.9-.3 1.5-1.1 1.5-2s-.6-1.7-1.5-2z" opacity=".5"/></svg>
			</span></div>
			<img class="shot" src="${readShot(path, PHONE_SHOT)}">
			<div class="home"><i></i></div>
		</div></div></div>
	</div>`;

const browserWindow = path => `
	<div class="window"><div class="toolbar"><i></i><i></i><i></i></div><img src="${readShot(path, DESKTOP_SHOT)}"></div>`;

const body = isPhonePair
	? phone(options.back, "back") + phone(options.front, "front")
	: browserWindow(options.desktop) + (options.front ? phone(options.front, "beside") : "");

const html = `<!doctype html><meta charset="utf-8"><style>
* { box-sizing: border-box; margin: 0; }
body {
	position: relative; overflow: hidden; width: ${CANVAS.width}px; height: ${CANVAS.height}px;
	font-family: Inter, "Segoe UI", system-ui, sans-serif;
	background: radial-gradient(circle at 62% 45%, #fdba74 0, #f97316 75%, #ea6a0c 100%);
}
img { display: block; }

/* Sizes are in the phone's own points: a 390x844 screen, a 9pt bezel and a 5pt metal rim.
   Each radius is the one inside it plus the gap, so every corner is concentric. */
.phone {
	position: absolute; width: 418px; height: 872px; border-radius: 69px;
	box-shadow: 0 50px 70px -18px rgb(67 20 7 / 55%), 0 18px 30px -8px rgb(67 20 7 / 40%);
}
.metal {
	position: relative; padding: 5px; border-radius: 69px;
	background: linear-gradient(100deg, #b4b6bc 0, #74767c 2%, #45474d 8%, #505258 50%, #404247 92%, #85878d 98%, #c0c2c8 100%);
	box-shadow: inset 0 0 1px 1px rgb(255 255 255 / 28%), inset 0 0 3px 2px rgb(0 0 0 / 45%);
}
.bezel { padding: 9px; border-radius: 64px; background: #000; box-shadow: 0 0 0 0.75px rgb(0 0 0 / 80%); }
.screen { position: relative; overflow: hidden; width: 390px; height: 844px; border-radius: 55px; background: #000; }
/* The 1px shadow in the bar's own color covers the hairline a tilted edge would show. */
.status { position: relative; z-index: 1; height: 54px; box-shadow: 0 1px 0 var(--bar); }
.status b { position: absolute; left: 32px; top: 19px; width: 72px; text-align: center; font-size: 17px; line-height: 22px; font-weight: 600; }
.icons { position: absolute; right: 31px; top: 23px; display: flex; gap: 6px; align-items: center; }
.icons svg { fill: currentColor; }
.island { position: absolute; left: 50%; top: 12px; width: 120px; height: 35px; margin-left: -60px; border-radius: 18px; background: #000; }
.island::after {
	content: ""; position: absolute; right: 11px; top: 11px; width: 13px; height: 13px; border-radius: 50%;
	background: radial-gradient(circle at 40% 40%, #27345a 0, #10162a 45%, #05070d 75%);
}
.shot { width: 390px; height: 756px; }
.home { position: relative; box-shadow: 0 -1px 0 var(--bar); display: flex; align-items: flex-end; justify-content: center; height: 34px; padding-bottom: 8px; }
.home i { width: 139px; height: 5px; border-radius: 3px; background: currentColor; }
.button { position: absolute; width: 5px; background: linear-gradient(90deg, #8d8f95, #3a3c41 55%, #232529); border-radius: 2px 0 0 2px; left: -3px; }
.action { top: 158px; height: 33px; }
.up { top: 220px; height: 64px; }
.down { top: 300px; height: 64px; }
.power { top: 248px; height: 102px; left: auto; right: -3px; transform: scaleX(-1); }

.front { left: 282px; top: 58px; z-index: 2; transform-origin: 50% 0; transform: scale(1.22) rotate(-3deg); }
.back { left: 900px; top: 44px; transform-origin: 50% 0; transform: scale(1.22) rotate(5deg); }
.beside { left: 1120px; top: 250px; z-index: 2; transform-origin: 50% 0; transform: scale(0.98) rotate(4deg); }

.window {
	position: absolute; left: 90px; top: 110px; overflow: hidden; width: 1280px; border-radius: 14px; background: #1f2937;
	box-shadow: 0 0 0 1px rgb(0 0 0 / 35%), 0 50px 70px -18px rgb(67 20 7 / 55%), 0 18px 30px -8px rgb(67 20 7 / 40%);
}
.window:only-child { left: 160px; top: 100px; }
.toolbar { display: flex; align-items: center; gap: 9px; height: 44px; padding: 0 18px; }
.toolbar i { width: 13px; height: 13px; border-radius: 50%; background: #4b5563; }
.window img { width: 1280px; height: 756px; }
</style>${body}`;

const browser = await chromium.launch();
try {
	const page = await browser.newPage({ viewport: CANVAS, deviceScaleFactor: 2 });
	await page.setContent(html, { waitUntil: "load" });

	// The status bar and the home bar carry on the app's own edge colors, the way an installed app looks.
	await page.evaluate(async () => {
		for (const screen of document.querySelectorAll(".screen")) {
			const shot = screen.querySelector(".shot");
			await shot.decode();
			const canvas = new OffscreenCanvas(shot.naturalWidth, shot.naturalHeight);
			const context = canvas.getContext("2d");
			context.drawImage(shot, 0, 0);
			const paint = (bar, y) => {
				const [r, g, b] = context.getImageData(4, y, 1, 1).data;
				bar.style.setProperty("--bar", `rgb(${r} ${g} ${b})`);
				bar.style.background = "var(--bar)";
				bar.style.color = 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#111" : "#fff";
			};
			paint(screen.querySelector(".status"), 4);
			paint(screen.querySelector(".home"), shot.naturalHeight - 5);
		}
	});

	// Drawn at twice the size and scaled down once, so small text stays crisp on the tilted screens.
	const large = (await page.screenshot()).toString("base64");
	const small = await page.evaluate(
		async ([source, { width, height }]) => {
			const image = new Image();
			image.src = `data:image/png;base64,${source}`;
			await image.decode();
			const canvas = document.createElement("canvas");
			Object.assign(canvas, { width, height });
			const context = canvas.getContext("2d");
			context.imageSmoothingQuality = "high";
			context.drawImage(image, 0, 0, width, height);
			return canvas.toDataURL("image/png").split(",")[1];
		},
		[large, CANVAS]
	);
	writeFileSync(options.out, Buffer.from(small, "base64"));
	console.log(`${options.out}: ${CANVAS.width}x${CANVAS.height}`);
} finally {
	await browser.close();
}
