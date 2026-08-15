# OmniCode — AI Code Collaboration Platform

> **GitHub × Notion × Cursor AI**  
> An autonomous, context-aware engineering workspace integrating code management, visual pull request reviews, living architecture specifications, issue triage, and conversational LLM intelligence.

---

## 🌟 Core Architecture & Features

### 1. 🐙 GitHub Pillar (Code & Source Control)
- **Multi-Repository Hub**: Switch between distributed consensus engines, fintech payment webhooks, or upload your own files and repositories.
- **Hierarchical File Explorer**: Real file tree with syntax-based icon badges, folder expansion, new file generator, and drag-and-drop file/ZIP ingestion.
- **Code Editor & AST Diagnostics**: Line gutter numbers, active line indicator, breadcrumbs, cyclomatic complexity counter, security ratings (`A+`), and inline linter warnings.
- **Selection Quick-Action Toolbar**: Highlight any code snippet to instantly trigger **"Explain"**, **"Refactor"**, or **"Generate Unit Tests"**.

### 2. 🔀 Pull Request Review & Visual Diff Suite
- **Side-by-Side & Unified Diffs**: Green additions, red deletions, and syntax-highlighted code chunks.
- **Automated AI Review Assistant**: Instant executive PR summary, breaking changes audit, and security risk assessment.
- **Inline Multi-User Discussion Threads**: Leave line-by-line review comments with teammate avatars and timestamps.
- **1-Click Squash & Merge**: Merge status checks with CI pipeline indicator.

### 3. 📝 Notion Pillar (Living Docs & Architecture RFCs)
- **Notion-Style Block Canvas**: Interactive document canvas supporting Headings (H1, H2), Callout boxes, Checklists, and Code embed widgets.
- **Slash Commands (`/`)**: Type `/` to insert blocks quickly.
- **Stale Documentation Detection**: Detects when underlying code files change and offers a 1-click **"Update Doc via AI"** sync button.
- **AI Auto-Doc Generator**: 1-click generation of Architecture RFCs and API references directly from repository files.
- **Markdown Export**: Export living specifications directly to standard Markdown.

### 4. ⚡ Cursor AI Pillar (Context-Aware LLM Intelligence)
- **Context Injection (`@file`, `@symbol`, `@docs`, `@pr`)**: Ground AI prompts with exact files and documents.
- **Streaming Token Effect**: Real-time interactive AI responses with multi-turn conversation memory.
- **Executable Code Diff Proposals**: AI suggests actionable diffs with a 1-click **"Apply Fix to File"** button that directly modifies the file in the repository.
- **Specialized AI Modes**: `Agent`, `Explain`, `Refactor`, `Tests`, and `Security Audit`.

### 5. 🔍 Semantic Natural Language Code Search (`Ctrl+K`)
- Natural language query parser (e.g., *"Where is the auth token refreshed?"*, *"Raft heartbeat split brain"*).
- Relevance matching percentage, matched file headers, and jump-to-line links.

### 6. 📋 Issue Tracker & Automated AI Triage
- **Dual-Mode View**: Kanban Board with drag-and-drop columns (`Backlog`, `In Progress`, `In Review`, `Done`) and searchable List view.
- **AI Root-Cause Solver**: Click any issue to see automated diagnosis, target files, and 1-click **"Create Fix Branch & Open in Cursor AI"**.

---

## 🚀 How to Run Locally

Start a lightweight local server from the project directory:

```bash
git clone https://github.com/saitejalodagala/omni-code.git
cd omni-code
python -m http.server 3000
```

Then open your browser at `http://localhost:3000`.

---

## ⌨️ Keyboard Shortcuts
- `Ctrl + K` / `Cmd + K`: Open Semantic Code & Docs Search
- `Ctrl + B` / `Cmd + B`: Toggle File Explorer Sidebar
- `Ctrl + J` / `Cmd + J`: Toggle Cursor AI Sidecar Panel
- `Esc`: Close Modals & Palettes

