/**
 * Small helpers for turning raw lesson Markdown into presentation-friendly
 * snippets (key takeaways, plain text, etc.).
 */

function stripMarkdown(value: string): string {
  return value
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function firstSentence(value: string): string {
  const sentence = value.match(/^.*?[.!?](?:\s|$)/)?.[0]?.trim() ?? value;
  const normalized =
    sentence.charAt(0) === sentence.charAt(0).toLowerCase() && /[a-z]/i.test(sentence.charAt(0))
      ? sentence.charAt(0).toUpperCase() + sentence.slice(1)
      : sentence;
  return normalized.length > 118
    ? `${normalized.slice(0, 115).trimEnd()}…`
    : normalized;
}

/**
 * Pulls a handful of meaningful bullet points out of a lesson body. We prefer
 * the explicit "key idea" callout when one exists, then the opening sentence of
 * the earliest sections.
 */
export function getLessonTakeaways(
  content: string,
  options: { title: string; module?: string; description?: string },
): string[] {
  const takeaways: string[] = [];
  const push = (value: string) => {
    const text = firstSentence(stripMarkdown(value));
    if (text.length > 18 && !takeaways.includes(text)) takeaways.push(text);
  };

  const keyIdea =
    content.match(/>\s*\*\*Key idea:?\*\*\s*([\s\S]*?)(?:\n\s*\n|$)/i)?.[1] ??
    content.match(/^>\s*([\s\S]*?)(?:\n\s*\n|$)/m)?.[1];
  if (keyIdea) push(keyIdea);

  const sections = content
    .replace(/```[\s\S]*?```/g, "")
    .split(/\n#{2,3}\s+/)
    .map((section) => section.trim())
    .filter(Boolean);

  for (const section of sections) {
    if (takeaways.length >= 3) break;

    const [heading, ...rest] = section.split("\n");
    if (/^(why learn|next up|summary|recap|check your understanding)/i.test(heading)) {
      continue;
    }

    const paragraph = rest
      .join("\n")
      .split(/\n\s*\n/)
      .map((part) => part.trim())
      .find(
        (part) =>
          part.length > 40 &&
          !part.startsWith("|") &&
          !part.startsWith(">") &&
          !part.startsWith("-") &&
          !part.startsWith("#") &&
          !part.startsWith("```"),
      );

    if (paragraph) push(paragraph);
  }

  if (options.description && takeaways.length < 3) push(options.description);

  const fallbacks = [
    `Understand how ${options.title.toLowerCase()} fits into a modern operating system.`,
    options.module
      ? `Connect the idea to the rest of the ${options.module} module.`
      : "Connect the idea to the rest of the curriculum.",
    "Practise the concept with the interactive challenge after the lesson.",
  ];

  for (const fallback of fallbacks) {
    if (takeaways.length >= 3) break;
    push(fallback);
  }

  return takeaways.slice(0, 3);
}

/** "12 min" / "8 min read" -> 12 (used for the media timeline). */
export function parseDurationMinutes(duration: string): number {
  const value = Number.parseInt(duration, 10);
  return Number.isFinite(value) && value > 0 ? value : 10;
}

/** Finds the first YouTube URL in a lesson and returns its video id. */
export function getLessonVideoId(content: string): string | null {
  const match = content.match(
    /https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?[^\s)]*?v=|youtu\.be\/)([A-Za-z0-9_-]{6,32})/,
  );
  return match?.[1] ?? null;
}

/** Finds a local lesson video path (e.g. `/videos/module-1.1-....mp4`) in Markdown. */
export function getLessonLocalVideoUrl(content: string): string | null {
  const match = content.match(
    /\((\/videos\/[^\s)]+\.(?:mp4|webm|ogg|mov)(?:[?#][^\s)]*)?)\)/i,
  );
  return match?.[1] ?? null;
}

/**
 * The lesson body links to its walkthrough video. When the same video is shown
 * in the media panel we drop the duplicated section from the reading column.
 */
export function withoutVideoWalkthrough(content: string): string {
  return content.replace(
    /\n##\s+Video Walkthrough[\s\S]*?(?=\n##\s+|$)/i,
    "\n",
  );
}

/**
 * Lessons ship an ASCII "…Diagram" section that we replace with a rendered SVG
 * diagram. Drop that section from the Markdown so the raw art never shows.
 */
export type LessonDiagramKey =
  | "system"
  | "structure"
  | "syscall"
  | "process"
  | "burst"
  | "queues"
  | "sync"
  | "deadlock"
  | "memory"
  | "vm"
  | "thrashing"
  | "filesystem"
  | "disk"
  | "raid"
  | "network"
  | "hypervisor"
  | "protection"
  | "linux"
  | "windows";

/** Picks the textbook figure that belongs to a lesson slug. */
export function getLessonDiagramKey(slug: string): LessonDiagramKey | null {
  // Overview & structures (Ch 1–2)
  if (/system-calls/i.test(slug)) return "syscall";
  if (/operating-system-structure/i.test(slug)) return "structure";
  if (
    /what-is-an-operating-system|functions-of-operating-system|types-of-operating-systems|kernel-data-structures|computing-environments-and-open-source/i.test(
      slug,
    )
  ) {
    return "system";
  }

  // Process management (Ch 3–5)
  if (/intro-to-cpu-scheduling/i.test(slug)) return "burst";
  if (
    /scheduling-criteria|scheduling-algorithms|thread-scheduling|multiprocessor-and-numa-scheduling/i.test(
      slug,
    )
  ) {
    return "queues";
  }
  if (
    /race-conditions|synchronization-tools|classic-synchronization-problems/i.test(
      slug,
    )
  ) {
    return "sync";
  }
  if (/deadlock|bankers-algorithm/i.test(slug)) return "deadlock";
  if (
    /process-concept|process-operations|^threads$|inter-process-communication|multicore-and-thread-libraries/i.test(
      slug,
    )
  ) {
    return "process";
  }

  // Memory (Ch 9–10)
  if (/^thrashing$/i.test(slug)) return "thrashing";
  if (/virtual-memory|page-replacement|frame-allocation/i.test(slug)) return "vm";
  if (
    /memory-management|contiguous-memory-allocation|^paging$|^segmentation$/i.test(
      slug,
    )
  ) {
    return "memory";
  }

  // Storage & I/O (Ch 11–15)
  if (/raid-and-storage-arrays/i.test(slug)) return "raid";
  if (/disk-structure|disk-scheduling|io-systems/i.test(slug)) return "disk";
  if (
    /file-concepts|directory-structure|file-allocation|free-space-management|file-system|inode/i.test(
      slug,
    )
  ) {
    return "filesystem";
  }

  // Security (Ch 16–17)
  if (/^protection$|^security$/i.test(slug)) return "protection";

  // Advanced topics (Ch 18–19)
  if (
    /virtual-machines|containers-and-os-level-virtualization|virtualization-and-distributed-systems/i.test(
      slug,
    )
  ) {
    return "hypervisor";
  }
  if (
    /intro-to-distributed-systems|remote-communication-rpc|naming-synchronization-and-failure/i.test(
      slug,
    )
  ) {
    return "network";
  }

  // Case studies (Ch 20–21)
  if (/^the-linux-system$/i.test(slug)) return "linux";
  if (/^windows-10$/i.test(slug)) return "windows";

  return null;
}

export function withoutDiagramSection(content: string): string {
  return content
    .replace(
      /\n##\s+[^\n]*?\bDiagram\b[^\n]*\n[\s\S]*?(?=\n##\s+|$)/i,
      "\n",
    )
    .replace(/\n{3,}/g, "\n\n");
}

/** Strips inline `## Hands-On Practice` sections from `/learn` (labs live in `/practice`). */
export function withoutHandsOnPractice(content: string): string {
  return content
    .replace(
      /(?:^|\n)##\s+Hands-On Practice[^\n]*\n[\s\S]*?(?=\n##\s+|$)/gi,
      "\n",
    )
    .replace(/\n{3,}/g, "\n\n");
}

/**
 * Some lessons also contain smaller ASCII-art blocks inside a section. They are
 * redundant once the rendered diagram is on the page, so drop any `text` fence
 * that is clearly box art while keeping short flow lines.
 */
export function withoutAsciiArt(content: string): string {
  return content
    .replace(/```text\r?\n([\s\S]*?)```/g, (block, body: string) =>
      /\+-{2,}|\|\s{2,}\|/.test(body) ? "" : block,
    )
    .replace(/\n{3,}/g, "\n\n");
}

/** Turns a lesson body into clean prose suitable for small previews. */
export function lessonExcerpt(content: string, length = 180): string {
  const text = stripMarkdown(
    content.replace(/^#{1,6}\s+.*$/gm, " ").replace(/^---[\s\S]*?---/, " "),
  );
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;
}
