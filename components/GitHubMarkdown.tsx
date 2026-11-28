"use client";

// components/GitHubMarkdown.tsx — Custom Next.js Engine component for rendering
// GitHub-Flavored Markdown (GFM) cleanly with full image, badge, tilde-fence,
// GFM table, and GitHub Alert (> [!WARNING], > [!NOTE], etc.) support.

import Link from "next/link";
import React, { isValidElement, useMemo, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

export interface GitHubMarkdownProps {
	/** Raw Markdown document text synced from the source repository. */
	markdown: string;
	/** Source repository in "owner/repo" format for resolving relative image paths. */
	repo?: string;
	/** Source branch (e.g. "main-3" or "main") used for raw.githubusercontent.com assets. */
	branch?: string;
	/** Path of the Markdown file inside the repository (e.g. "README.md" or "docs/3/index.md"). */
	sourcePath?: string;
	/** Optional extra class name on the wrapper element. */
	className?: string;
}

type GitHubAlertKind = "note" | "tip" | "important" | "warning" | "caution";

const ALERT_META: Record<GitHubAlertKind, { label: string; icon: string }> = {
	note: { label: "Note", icon: "ℹ" },
	tip: { label: "Tip", icon: "✦" },
	important: { label: "Important", icon: "◆" },
	warning: { label: "Warning", icon: "▲" },
	caution: { label: "Caution", icon: "✕" },
};

const ALERT_MARKER_RE = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i;

/** Produces the same deterministic heading slug used by scripts/sync_docs.py. */
function slugifyHeading(value: string): string {
	return (
		value
			.replace(/[^a-zA-Z0-9\s-]/g, "")
			.trim()
			.toLowerCase()
			.replace(/[\s_-]+/g, "-") || "section"
	);
}

/** Extracts plain text recursively from React children for heading IDs and alert detection. */
function extractText(node: ReactNode): string {
	if (typeof node === "string" || typeof node === "number") return String(node);
	if (Array.isArray(node)) return node.map(extractText).join("");
	if (isValidElement<{ children?: ReactNode }>(node)) {
		return extractText(node.props.children);
	}
	return "";
}

/** Resolves relative POSIX segments (., ..) against a base directory path. */
function resolvePosixPath(baseDir: string, relativePath: string): string {
	const cleaned = relativePath.replace(/\\/g, "/");
	const parts = cleaned.startsWith("/")
		? cleaned.slice(1).split("/")
		: [...(baseDir ? baseDir.split("/") : []), ...cleaned.split("/")];
	const resolved: string[] = [];

	for (const part of parts) {
		if (!part || part === ".") continue;
		if (part === "..") {
			resolved.pop();
		} else {
			resolved.push(part);
		}
	}
	return resolved.join("/");
}

/**
 * Resolves relative repository image paths and GitHub blob URLs to direct raw URLs
 * so images embedded in GitHub READMEs and docs always load cleanly.
 */
function resolveGitHubAssetUrl(
	rawSrc: string,
	repo?: string,
	branch?: string,
	sourcePath?: string,
): { src: string; width?: number; height?: number } {
	let cleaned = rawSrc.trim();
	let width: number | undefined;
	let height: number | undefined;

	// Extract optional author-declared dimensions encoded during HTML <img> normalization.
	const dimMatch = cleaned.match(/#kd-dim=(\d*)x(\d*)$/);
	if (dimMatch) {
		cleaned = cleaned.slice(0, dimMatch.index);
		if (dimMatch[1]) width = Number(dimMatch[1]);
		if (dimMatch[2]) height = Number(dimMatch[2]);
	}

	if (!cleaned) return { src: "", width, height };

	// Convert GitHub blob links to raw.githubusercontent.com so they render as images.
	const blobMatch = cleaned.match(
		/^https?:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/([^/]+)\/(.+)$/i,
	);
	if (blobMatch) {
		return {
			src: `https://raw.githubusercontent.com/${blobMatch[1]}/${blobMatch[2]}/${blobMatch[3]}`,
			width,
			height,
		};
	}

	if (/^(https?:\/\/|data:image\/|\/)/i.test(cleaned)) {
		return { src: cleaned, width, height };
	}

	if (repo) {
		const normalizedSource = (sourcePath ?? "").replace(/\\/g, "/").replace(/^\/+/, "");
		const lastSlash = normalizedSource.lastIndexOf("/");
		const baseDir = lastSlash >= 0 ? normalizedSource.slice(0, lastSlash) : "";
		const targetPath = resolvePosixPath(baseDir, cleaned);
		const safeBranch = branch?.trim() || "main";
		return {
			src: `https://raw.githubusercontent.com/${repo}/${safeBranch}/${targetPath}`,
			width,
			height,
		};
	}

	return { src: cleaned, width, height };
}

/** Extracts an HTML attribute value from a single tag string. */
function readHtmlAttr(tag: string, name: string): string {
	const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
	return match?.[1] ?? match?.[2] ?? match?.[3] ?? "";
}

/**
 * Safely normalizes common GitHub README HTML image snippets (<img ...>, <a><img ...></a>,
 * and centered wrapper divs/paragraphs) into standard Markdown outside fenced code blocks.
 */
function normalizeGitHubHtmlOutsideFences(markdown: string): string {
	const lines = markdown.split(/\r?\n/);
	const output: string[] = [];
	let activeFenceChar: "`" | "~" | null = null;
	let activeFenceLen = 0;

	const convertImgTag = (tag: string): string => {
		const src = readHtmlAttr(tag, "src");
		if (!src) return tag;
		const alt = readHtmlAttr(tag, "alt").replace(/[\[\]]/g, "");
		const width = readHtmlAttr(tag, "width").replace(/[^0-9]/g, "");
		const height = readHtmlAttr(tag, "height").replace(/[^0-9]/g, "");
		const suffix = width || height ? `#kd-dim=${width}x${height}` : "";
		return `![${alt}](${src}${suffix})`;
	};

	for (const line of lines) {
		const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
		if (fenceMatch) {
			const marker = fenceMatch[1];
			const char = marker[0] as "`" | "~";
			if (!activeFenceChar) {
				activeFenceChar = char;
				activeFenceLen = marker.length;
			} else if (char === activeFenceChar && marker.length >= activeFenceLen && /^\s*(`{3,}|~{3,})\s*$/.test(line)) {
				activeFenceChar = null;
				activeFenceLen = 0;
			}
			output.push(line);
			continue;
		}

		if (activeFenceChar) {
			output.push(line);
			continue;
		}

		let processed = line;

		// Convert linked HTML images: <a href="..."><img src="..." /></a>
		processed = processed.replace(
			/<a\b([^>]*)>\s*(<img\b[^>]*\/?>)\s*<\/a>/gi,
			(_match, aAttrs: string, imgTag: string) => {
				const href = readHtmlAttr(aAttrs, "href");
				const mdImg = convertImgTag(imgTag);
				return href ? `[${mdImg}](${href})` : mdImg;
			},
		);

		// Convert standalone HTML <img> tags into Markdown images.
		processed = processed.replace(/<img\b[^>]*\/?>/gi, (imgTag) => convertImgTag(imgTag));

		// Strip simple alignment wrapper tags often used around badges and QR codes in GitHub READMEs.
		processed = processed.replace(/<\/?(?:p|div)\b[^>]*align\s*=\s*["']?(?:center|left|right)["']?[^>]*>/gi, "");
		processed = processed.replace(/<br\s*\/?>/gi, "  \n");

		output.push(processed);
	}

	return output.join("\n");
}

/** Detects whether a URL points to a compact status badge (shields.io, GitHub badges, etc.). */
function isBadgeImageUrl(src: string): boolean {
	return /shields\.io|badgen\.net|badge\.svg|buymeacoffee\.com\/buttons|github\.com\/.*\/badge\.svg/i.test(
		src,
	);
}

/** Strips the leading [!KIND] marker from the first text node of a GitHub Alert paragraph. */
function stripAlertMarker(node: ReactNode): ReactNode {
	if (typeof node === "string") {
		return node.replace(ALERT_MARKER_RE, "");
	}
	if (Array.isArray(node)) {
		let stripped = false;
		return node.map((child, index) => {
			if (!stripped && typeof child === "string" && ALERT_MARKER_RE.test(child)) {
				stripped = true;
				return child.replace(ALERT_MARKER_RE, "");
			}
			if (!stripped && isValidElement<{ children?: ReactNode }>(child)) {
				const text = extractText(child);
				if (ALERT_MARKER_RE.test(text)) {
					stripped = true;
					return React.cloneElement(child, {
						key: child.key ?? index,
						children: stripAlertMarker(child.props.children),
					});
				}
			}
			return child;
		});
	}
	if (isValidElement<{ children?: ReactNode }>(node)) {
		return React.cloneElement(node, {
			children: stripAlertMarker(node.props.children),
		});
	}
	return node;
}

/**
 * Custom Next.js Engine component for clean GitHub Markdown rendering.
 * Handles GFM tables, tilde/backtick code fences with copy buttons, inline & relative
 * repository images, linked badges, and GitHub Alert callouts.
 */
export default function GitHubMarkdown({
	markdown,
	repo,
	branch,
	sourcePath,
	className = "",
}: GitHubMarkdownProps) {
	const normalizedMarkdown = useMemo(
		() => normalizeGitHubHtmlOutsideFences(markdown),
		[markdown],
	);

	const components = useMemo<Components>(() => {
		const heading = (Tag: "h1" | "h2" | "h3" | "h4" | "h5" | "h6") => {
			return function MarkdownHeading({ children }: { children?: ReactNode }) {
				const id = slugifyHeading(extractText(children));
				return <Tag id={id}>{children}</Tag>;
			};
		};

		return {
			h1: heading("h1"),
			h2: heading("h2"),
			h3: heading("h3"),
			h4: heading("h4"),
			h5: heading("h5"),
			h6: heading("h6"),

			a({ href, children }) {
				const safeHref = href ?? "";
				if (safeHref.startsWith("http://") || safeHref.startsWith("https://")) {
					return (
						<a href={safeHref} target="_blank" rel="noopener noreferrer">
							{children}
						</a>
					);
				}
				if (safeHref.startsWith("#")) {
					return <a href={safeHref}>{children}</a>;
				}
				return <Link href={safeHref || "#"}>{children}</Link>;
			},

			img({ src, alt, title }) {
				const rawSrc = typeof src === "string" ? src : "";
				const resolved = resolveGitHubAssetUrl(rawSrc, repo, branch, sourcePath);
				if (!resolved.src) return null;
				const badge = isBadgeImageUrl(resolved.src);

				return (
					<img
						src={resolved.src}
						alt={alt ?? ""}
						title={title}
						width={resolved.width}
						height={resolved.height}
						loading="lazy"
						decoding="async"
						className={badge ? "kd-md-badge-img" : "kd-md-image"}
					/>
				);
			},

			pre({ children }) {
				// Extract language tag from the nested <code> className (e.g. "language-tsx").
				let language = "text";
				if (isValidElement<{ className?: string }>(children)) {
					const match = (children.props.className ?? "").match(/language-([\w+-]+)/i);
					if (match?.[1]) language = match[1];
				}

				return (
					<div className="kd-code-wrap">
						<div className="kd-code-head">
							<span>{language}</span>
							<button type="button" className="kd-copy-btn">
								Copy
							</button>
						</div>
						<pre>{children}</pre>
					</div>
				);
			},

			blockquote({ children }) {
				const childList = React.Children.toArray(children).filter(
					(child) => !(typeof child === "string" && child.trim() === ""),
				);
				const firstChild = childList[0];
				const firstText = extractText(firstChild).trim();
				const alertMatch = firstText.match(ALERT_MARKER_RE);

				if (alertMatch) {
					const kind = alertMatch[1].toLowerCase() as GitHubAlertKind;
					const meta = ALERT_META[kind];
					const strippedFirst = stripAlertMarker(firstChild);
					const strippedFirstText = extractText(strippedFirst).trim();
					const remainingChildren = strippedFirstText
						? [strippedFirst, ...childList.slice(1)]
						: childList.slice(1);

					return (
						<aside className={`kd-gh-alert kd-gh-alert-${kind}`} role="note">
							<div className="kd-gh-alert-title">
								<span className="kd-gh-alert-icon" aria-hidden="true">
									{meta.icon}
								</span>
								<span>{meta.label}</span>
							</div>
							<div className="kd-gh-alert-body">{remainingChildren}</div>
						</aside>
					);
				}

				return <blockquote className="kd-callout">{children}</blockquote>;
			},

			table({ children }) {
				return (
					<div className="kd-table-wrap">
						<table>{children}</table>
					</div>
				);
			},
		};
	}, [repo, branch, sourcePath]);

	return (
		<div className={`kd-github-markdown ${className}`.trim()}>
			<ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
				{normalizedMarkdown}
			</ReactMarkdown>
		</div>
	);
}
