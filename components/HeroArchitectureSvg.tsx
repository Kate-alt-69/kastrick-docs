"use client";

// components/HeroArchitectureSvg.tsx — Frameless self-building illustrative SVG
// for the Kastrick Documentation landing hero. Renders directly on the page canvas
// without a boxed card container, drawing the Git -> Engine -> Docs pipeline cleanly.

import { useState } from "react";

export default function HeroArchitectureSvg() {
	const [buildKey, setBuildKey] = useState(0);

	return (
		<aside className="kd-hero-svg-open" aria-label="Kastrick documentation pipeline schematic">
			<svg
				key={buildKey}
				viewBox="0 0 540 310"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
				className="kd-arch-svg"
				role="img"
				aria-label="Schematic showing Kastrick repositories compiling into static documentation pages"
			>
				<defs>
					<linearGradient id="kd-arch-accent" x1="0%" y1="0%" x2="100%" y2="0%">
						<stop offset="0%" stopColor="#38bdf8" />
						<stop offset="100%" stopColor="#facc15" />
					</linearGradient>
				</defs>

				{/* ── Stage 1: Source Repositories (left) ─────────────────────── */}
				<g className="kd-draw-group kd-stage-1">
					<text x="20" y="28" className="kd-arch-label kd-draw-fade">01 / SOURCES</text>

					{/* Repo 1 */}
					<rect
						x="20"
						y="44"
						width="116"
						height="54"
						rx="8"
						className="kd-draw-stroke kd-stroke-panel"
						pathLength={1}
					/>
					<circle cx="36" cy="63" r="3.5" className="kd-draw-fade" fill="#f97316" />
					<line x1="48" y1="63" x2="98" y2="63" className="kd-draw-stroke kd-stroke-bright" pathLength={1} />
					<line x1="34" y1="79" x2="116" y2="79" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />

					{/* Repo 2 */}
					<rect
						x="20"
						y="124"
						width="116"
						height="54"
						rx="8"
						className="kd-draw-stroke kd-stroke-accent"
						pathLength={1}
					/>
					<circle cx="36" cy="143" r="3.5" className="kd-draw-fade" fill="#38bdf8" />
					<line x1="48" y1="143" x2="112" y2="143" className="kd-draw-stroke kd-stroke-bright" pathLength={1} />
					<line x1="34" y1="159" x2="104" y2="159" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />

					{/* Repo 3 */}
					<rect
						x="20"
						y="204"
						width="116"
						height="54"
						rx="8"
						className="kd-draw-stroke kd-stroke-panel"
						pathLength={1}
					/>
					<circle cx="36" cy="223" r="3.5" className="kd-draw-fade" fill="#facc15" />
					<line x1="48" y1="223" x2="102" y2="223" className="kd-draw-stroke kd-stroke-bright" pathLength={1} />
					<line x1="34" y1="239" x2="110" y2="239" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />
				</g>

				{/* ── Connector Bus: Sources -> Compiler Hub ──────────────────── */}
				<g className="kd-draw-group kd-stage-2">
					<path
						d="M 136 71 L 172 71 Q 184 71 184 83 L 184 139 Q 184 151 196 151 L 210 151"
						className="kd-draw-stroke kd-stroke-wire"
						pathLength={1}
					/>
					<path
						d="M 136 151 L 210 151"
						className="kd-draw-stroke kd-stroke-wire-accent"
						pathLength={1}
					/>
					<path
						d="M 136 231 L 172 231 Q 184 231 184 219 L 184 163 Q 184 151 196 151 L 210 151"
						className="kd-draw-stroke kd-stroke-wire"
						pathLength={1}
					/>
				</g>

				{/* ── Stage 2: Central Kastrick Engine Hub ────────────────────── */}
				<g className="kd-draw-group kd-stage-3">
					<path
						d="M 228 104 L 270 104 L 288 122 L 288 180 L 270 198 L 228 198 L 210 180 L 210 122 Z"
						className="kd-draw-stroke kd-stroke-hub"
						pathLength={1}
					/>
					<circle
						cx="249"
						cy="151"
						r="31"
						className="kd-draw-stroke kd-stroke-muted"
						strokeDasharray="3 5"
						pathLength={1}
					/>
					<path
						d="M 244 130 L 269 145 Q 272 147 270 150 L 264 159 Q 262 162 259 160 L 247 153 L 244 173 Q 243 176 240 176 L 231 174 Q 228 173 229 170 L 234 138 Q 235 134 238 131 Q 241 128 244 130 Z"
						className="kd-draw-stroke kd-stroke-gold"
						pathLength={1}
					/>
					<text x="249" y="222" textAnchor="middle" className="kd-arch-label kd-draw-fade">
						02 / ENGINE
					</text>
				</g>

				{/* ── Connector Bus: Compiler Hub -> 3-Column Docs Shell ──────── */}
				<g className="kd-draw-group kd-stage-4">
					<path
						d="M 288 151 L 342 151"
						className="kd-draw-stroke kd-stroke-wire-accent"
						pathLength={1}
					/>
					<circle cx="342" cy="151" r="3.5" className="kd-draw-fade" fill="#38bdf8" />
				</g>

				{/* ── Stage 3: Compiled 3-Column Docs Shell (right) ───────────── */}
				<g className="kd-draw-group kd-stage-5">
					<text x="344" y="28" className="kd-arch-label kd-draw-fade">03 / DOCS</text>

					<rect
						x="344"
						y="44"
						width="174"
						height="214"
						rx="10"
						className="kd-draw-stroke kd-stroke-panel"
						pathLength={1}
					/>
					<line x1="344" y1="68" x2="518" y2="68" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />
					<circle cx="358" cy="56" r="3" className="kd-draw-fade" fill="#facc15" />
					<line x1="368" y1="56" x2="412" y2="56" className="kd-draw-stroke kd-stroke-bright" pathLength={1} />
					<rect x="472" y="51" width="34" height="10" rx="4" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />

					<line x1="386" y1="68" x2="386" y2="258" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />
					<line x1="352" y1="84" x2="378" y2="84" className="kd-draw-stroke kd-stroke-accent" pathLength={1} />
					<line x1="352" y1="98" x2="375" y2="98" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />
					<line x1="352" y1="112" x2="379" y2="112" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />
					<line x1="352" y1="126" x2="372" y2="126" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />

					<line x1="398" y1="86" x2="468" y2="86" className="kd-draw-stroke kd-stroke-bright" pathLength={1} />
					<line x1="398" y1="102" x2="476" y2="102" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />
					<line x1="398" y1="114" x2="470" y2="114" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />

					<rect x="398" y="130" width="80" height="54" rx="6" className="kd-draw-stroke kd-stroke-accent" pathLength={1} />
					<line x1="406" y1="146" x2="448" y2="146" className="kd-draw-stroke kd-stroke-gold" pathLength={1} />
					<line x1="406" y1="158" x2="466" y2="158" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />
					<line x1="406" y1="170" x2="440" y2="170" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />

					<line x1="398" y1="200" x2="474" y2="200" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />
					<line x1="398" y1="214" x2="458" y2="214" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />
					<line x1="398" y1="228" x2="466" y2="228" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />

					<line x1="488" y1="68" x2="488" y2="258" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />
					<line x1="495" y1="84" x2="510" y2="84" className="kd-draw-stroke kd-stroke-accent" pathLength={1} />
					<line x1="495" y1="96" x2="508" y2="96" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />
					<line x1="495" y1="108" x2="511" y2="108" className="kd-draw-stroke kd-stroke-muted" pathLength={1} />
				</g>
			</svg>

			<button
				type="button"
				className="kd-hero-svg-replay kd-hero-svg-replay-float"
				onClick={() => setBuildKey((k) => k + 1)}
				title="Replay blueprint draw animation"
			>
				Replay ↻
			</button>
		</aside>
	);
}
