# Contributing to OS.learn

We welcome contributions—from fixing a typo or adding a kernel diagram to building new interactive features.

> [!TIP]
> Check [ARCHITECTURE.md](ARCHITECTURE.md) first to see how the Vite frontend and Express backend fit together.

---

## 1. Local Setup

```bash
git clone https://github.com/JEEVANANTHAMP12/OperatingSystemweb.git
cd OperatingSystemweb
npm install
npm run dev
```

---

## 2. Pre-PR Verification

> [!IMPORTANT]
> Every pull request must pass all four checks below before merging:

```bash
npm run typecheck
npm run lint
npm run build
npm run build:backend
```

---

## 3. Authoring Lessons & Diagrams

Lessons live in `frontend/content/lessons/` as Markdown/MDX files:

<details>
<summary><strong>Formatting Guidelines (Click to expand)</strong></summary>

- **Diagrams**: Use fenced ` ```text ` blocks with clean ASCII/Unicode box-and-arrow diagrams.
- **Videos**: Add a standard Markdown YouTube link (`[▶ Watch: Title](https://www.youtube.com/watch?v=...)`)—`mdx-content.tsx` automatically renders it as a responsive `16:9` embedded player.
- **Code**: Include realistic C, Rust, or Linux CLI examples with clear explanations.

</details>

---

## 4. Code Standards

- **Strict TypeScript**: Avoid `any`; type all props, API responses, and state.
- **Responsive UI**: Test changes in both **light** and **dark** modes on mobile and desktop viewports.
- **UI Components**: Reuse existing `shadcn/ui` primitives in `frontend/components/ui/`.
