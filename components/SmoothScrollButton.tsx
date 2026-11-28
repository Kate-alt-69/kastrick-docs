"use client";

// components/SmoothScrollButton.tsx — Client anchor button powered by Gen 3 EngineScroll.
// Smoothly navigates to an in-page section ID without breaking static export or server rendering.

import type { MouseEvent, ReactNode } from "react";
import { EngineScroll } from "@/engine";

export interface SmoothScrollButtonProps {
	/** Target hash selector (e.g. "#learn-nextjs-engine"). */
	target: `#${string}`;
	/** Sticky header clearance offset in pixels (negative scrolls slightly above target). */
	offset?: number;
	/** Animation duration in milliseconds. */
	duration?: number;
	/** CSS classes for button styling. */
	className?: string;
	/** Button label content. */
	children: ReactNode;
}

/**
 * Renders an anchor that delegates smooth scrolling to EngineScroll.move()
 * with graceful fallback if the target element is not yet mounted.
 */
export default function SmoothScrollButton({
	target,
	offset = -72,
	duration = 720,
	className = "",
	children,
}: SmoothScrollButtonProps) {
	const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
		event.preventDefault();
		const moved = EngineScroll.move(target, {
			offset,
			duration,
			easing: "easeOutCubic",
		});

		if (!moved) {
			const element = document.getElementById(target.slice(1));
			element?.scrollIntoView({ behavior: "smooth", block: "start" });
		}

		if (typeof window !== "undefined" && window.history?.replaceState) {
			window.history.replaceState(null, "", target);
		}
	};

	return (
		<a href={target} className={className} onClick={handleClick}>
			{children}
		</a>
	);
}
