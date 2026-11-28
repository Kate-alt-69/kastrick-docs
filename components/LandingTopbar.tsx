"use client";

// components/LandingTopbar.tsx — 3-state Dynamic Acrylic top header for the landing page.
//   1. At top of page (scrollY <= 48): full-width frosted Acrylic header.
//   2. Scrolled down & mouse elsewhere: collapses into a tiny Logo-Only Island at top center.
//   3. Scrolled down & hovering top area: smoothly expands into a floating Acrylic header;
//      leaving the top area collapses it right back into the Logo-Only Island.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EngineWordmark, KastrickWordmark } from "@/components/BrandText";
import HeaderChainCanvas, { type HeaderIslandState } from "@/components/HeaderChainCanvas";
import KastrickBrand from "@/components/KastrickBrand";
import { useStorageConsent } from "@/components/StorageConsentProvider";
import type { LandingProject } from "@/components/LandingHero";

interface LandingTopbarProps {
	/** Retained for interface compatibility with LandingHero. */
	projects?: LandingProject[];
}

const ISLAND_SCROLL_THRESHOLD = 48;

export default function LandingTopbar({ projects: _projects }: LandingTopbarProps) {
	const [isScrolled, setIsScrolled] = useState(false);
	const [isHoveringTop, setIsHoveringTop] = useState(false);
	const headerRef = useRef<HTMLElement | null>(null);
	const { openSettings, offlineEnabled } = useStorageConsent();

	// Track scroll position to toggle between full top bar and collapsed island mode.
	useEffect(() => {
		const onScroll = () => {
			const scrolled = window.scrollY > ISLAND_SCROLL_THRESHOLD;
			setIsScrolled((current) => (current === scrolled ? current : scrolled));
			if (!scrolled) setIsHoveringTop(false);
		};
		onScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => window.removeEventListener("scroll", onScroll);
	}, []);

	const islandState: HeaderIslandState = !isScrolled
		? "full"
		: isHoveringTop
			? "floating-expanded"
			: "logo-island";

	const stateClass =
		islandState === "logo-island"
			? " is-logo-island"
			: islandState === "floating-expanded"
				? " is-floating-expanded"
				: "";

	return (
		<>
			{/* Reserves exact 58px header height so fixed/island morphing causes zero layout shift */}
			<div className="kd-landing-header-spacer" aria-hidden="true" />

			{/* Top hover trigger zone active while scrolled so hovering near top expands the island */}
			{isScrolled && (
				<div
					className="kd-island-hover-zone"
					onMouseEnter={() => setIsHoveringTop(true)}
					onMouseLeave={() => setIsHoveringTop(false)}
					aria-hidden="true"
				/>
			)}

			<header
				ref={headerRef}
				className={`kd-topbar kd-doc-header kd-landing-header kd-acrylic-header${stateClass}`}
				data-sticky-header="true"
				onMouseEnter={() => {
					if (isScrolled) setIsHoveringTop(true);
				}}
				onMouseLeave={() => {
					if (isScrolled) setIsHoveringTop(false);
				}}
			>
				{/* Compact centered logo shown ONLY in collapsed logo-island state */}
				<Link
					href="/"
					className="kd-island-only-logo"
					title="Kastrick (Documentation)"
					aria-label="Kastrick Documentation home"
				>
					<img
						src="/images/kastrick-logo.png"
						alt=""
						width={24}
						height={24}
						className="kd-brand-logo-img"
						aria-hidden="true"
					/>
				</Link>

				<div className="kd-topbar-left kd-landing-bar-content">
					<KastrickBrand size="header" showCompactOnMobile />
				</div>

				<nav className="kd-landing-nav kd-landing-bar-content" aria-label="Landing page sections">
					<a href="#ecosystem">Ecosystem</a>
					<a href="#learn-nextjs-engine">
						<EngineWordmark />
					</a>
					<a href="#workbench">Workbench</a>
					<a href="#library">Library</a>
				</nav>

				<div className="kd-topbar-right kd-landing-bar-content">
					<button
						type="button"
						className="kd-repo-link kd-cookies-trigger"
						onClick={openSettings}
						title="Manage Cookies, Storage, and Opt-In Offline Mode"
					>
						{offlineEnabled ? "Offline · On" : "Cookies"}
					</button>
					<a
						href="https://kastrick.vercel.app"
						target="_blank"
						rel="noopener noreferrer"
						className="kd-repo-link kd-landing-site-link"
					>
						<span>
							<KastrickWordmark /> site ↗
						</span>
					</a>
					<a
						href="https://github.com/Kate-alt-69/kastrick-docs"
						target="_blank"
						rel="noopener noreferrer"
						className="kd-btn-secondary"
					>
						GitHub ↗
					</a>
				</div>
			</header>

			{/* Scroll-driven EngineCanvas logo-outline chain + top-right quarter-circle seal */}
			<HeaderChainCanvas headerRef={headerRef} islandState={islandState} />
		</>
	);
}
