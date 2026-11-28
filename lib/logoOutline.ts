// lib/logoOutline.ts — Exact normalized vector silhouette of the Kastrick logo.
// Traced from public/images/kastrick-logo.png so EngineCanvas chains and outlines
// render the authentic tilted rounded-corner logo geometry at any scale.

export interface LogoPoint {
	x: number;
	y: number;
}

/**
 * Normalized closed polygon vertices of the Kastrick logo body, centered at (0, 0)
 * within [-1, 1]. Traced clockwise starting from the rounded top apex.
 */
export const KASTRICK_LOGO_OUTLINE: readonly LogoPoint[] = [
	{ x: -0.18, y: -0.84 }, // Top apex
	{ x: 0.86, y: -0.22 }, // Upper-right tip
	{ x: 0.60, y: 0.24 }, // Lower-right tip
	{ x: -0.04, y: -0.10 }, // Inner notch corner
	{ x: -0.18, y: 0.84 }, // Bottom-inner foot
	{ x: -0.68, y: 0.78 }, // Bottom-outer foot
	{ x: -0.52, y: -0.44 }, // Left shoulder
];

/**
 * Draws a crisp, rounded-corner outline of the Kastrick logo on a 2D canvas.
 * Includes an optional subtle dark backing pass so tiny chain links remain sharp
 * over both translucent Acrylic glass and dark page surfaces.
 */
export function drawKastrickLogoOutline(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	size: number,
	rotationRad: number,
	strokeStyle: string,
	lineWidth = 1.25,
	fillStyle?: string,
	backingColor?: string,
): void {
	const pts = KASTRICK_LOGO_OUTLINE;
	const count = pts.length;
	const half = size * 0.5;
	const cornerRadius = size * 0.14;

	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(rotationRad);

	ctx.beginPath();
	// Start at the midpoint between the last and first vertices so every corner rounds smoothly.
	const last = pts[count - 1];
	const first = pts[0];
	ctx.moveTo(((last.x + first.x) * 0.5) * half, ((last.y + first.y) * 0.5) * half);

	for (let i = 0; i < count; i++) {
		const curr = pts[i];
		const next = pts[(i + 1) % count];
		ctx.arcTo(
			curr.x * half,
			curr.y * half,
			next.x * half,
			next.y * half,
			cornerRadius,
		);
	}
	ctx.closePath();

	if (backingColor) {
		ctx.fillStyle = backingColor;
		ctx.fill();
	}

	if (fillStyle) {
		ctx.fillStyle = fillStyle;
		ctx.fill();
	}

	ctx.strokeStyle = strokeStyle;
	ctx.lineWidth = lineWidth;
	ctx.lineJoin = "round";
	ctx.lineCap = "round";
	ctx.stroke();
	ctx.restore();
}
