import type { MDXComponents } from "mdx/types";

/**
 * Global MDX component overrides for `.mdx` pages handled by @next/mdx.
 * Lesson content lives in `content/lessons` and is rendered with
 * next-mdx-remote; its overrides live in `components/mdx-content.tsx`.
 */
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return { ...components };
}
