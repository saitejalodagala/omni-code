/* ==========================================================================
   OmniCode Main Application Entry & Controller
   Initializes design system, components, event bus, and status bar
   ========================================================================== */

import { appStore } from './store/state-manager.js';
import { GlobalHeader } from './components/global-header.js';
import { FileExplorer } from './components/file-explorer.js';
import { CodeEditor } from './components/code-editor.js';
import { PRReviewSuite } from './components/pr-review-suite.js';
import { LivingDocsCanvas } from './components/living-docs-canvas.js';
import { IssueTracker } from './components/issue-tracker.js';
import { CursorAIPanel } from './components/cursor-ai-panel.js';
import { SemanticSearch } from './components/semantic-search.js';

class OmniCodeApp {
  constructor() {
    this.header = null;
    this.explorer = null;
    this.codeEditor = null;
    this.prReview = null;
    this.livingDocs = null;
    this.issueTracker = null;
    this.aiPanel = null;
    this.semanticSearch = null;
    this.init();
  }

  init() {
    // Mount Header
    const headerContainer = document.getElementById('header-mount');
    if (headerContainer) this.header = new GlobalHeader(headerContainer);

    // Mount Explorer
    const explorerContainer = document.getElementById('sidebar-mount');
    if (explorerContainer) this.explorer = new FileExplorer(explorerContainer);

    // Mount AI Sidecar
    const aiContainer = document.getElementById('ai-sidecar-mount');
    if (aiContainer) this.aiPanel = new CursorAIPanel(aiContainer);

    // Mount Semantic Search Modal
    const searchContainer = document.getElementById('search-modal-mount');
    if (searchContainer) this.semanticSearch = new SemanticSearch(searchContainer);

    // Mount & Render Active Main View Stage
    this.renderActiveStage();

    // Subscribe to state changes for view switching & layout
    appStore.subscribe((state, changeContext) => {
      if (changeContext === 'view') {
        this.renderActiveStage();
      }
      this.updateLayoutToggles(state);
      this.updateStatusBar(state);
    });

    this.attachGlobalShortcuts();
    this.attachToastListener();
    this.updateStatusBar(appStore.getState());
  }

  renderActiveStage() {
    const stageContainer = document.getElementById('stage-mount');
    if (!stageContainer) return;

    const state = appStore.getState();
    stageContainer.innerHTML = ""; // Clear active stage

    switch (state.activeView) {
      case 'code':
        this.codeEditor = new CodeEditor(stageContainer);
        break;
      case 'prs':
        this.prReview = new PRReviewSuite(stageContainer);
        break;
      case 'docs':
        this.livingDocs = new LivingDocsCanvas(stageContainer);
        break;
      case 'issues':
        this.issueTracker = new IssueTracker(stageContainer);
        break;
      default:
        this.codeEditor = new CodeEditor(stageContainer);
    }
  }

  updateLayoutToggles(state) {
    const sidebarEl = document.querySelector('.workspace-sidebar');
    const aiSidecarEl = document.querySelector('.workspace-ai-sidecar');

    if (sidebarEl) {
      if (state.sidebarCollapsed) {
        sidebarEl.classList.add('collapsed');
      } else {
        sidebarEl.classList.remove('collapsed');
      }
    }

    if (aiSidecarEl) {
      if (state.aiSidecarCollapsed) {
        aiSidecarEl.classList.add('collapsed');
      } else {
        aiSidecarEl.classList.remove('collapsed');
      }
    }
  }

  updateStatusBar(state) {
    const branchEl = document.getElementById('status-branch');
    const langEl = document.getElementById('status-language');
    const aiStatusEl = document.getElementById('status-ai-agent');

    const currentFile = appStore.getCurrentFile();

    if (branchEl) branchEl.textContent = `git:(${state.activeBranch || 'main'})`;
    if (langEl) langEl.textContent = currentFile ? (currentFile.language || 'text').toUpperCase() : 'UTF-8';
    if (aiStatusEl) aiStatusEl.innerHTML = `<span style="color:var(--color-success);">●</span> Cursor AI Online (v3.5)`;
  }

  attachGlobalShortcuts() {
    window.addEventListener('keydown', (e) => {
      // Ctrl+B / Cmd+B -> Toggle Sidebar
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        appStore.toggleSidebar();
      }
      // Ctrl+J / Cmd+J -> Toggle AI Sidecar
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        appStore.toggleAiSidecar();
      }
    });

    // Reset button in status bar
    const resetBtn = document.getElementById('status-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (confirm("Reset workspace to original starter repositories & specs?")) {
          appStore.resetToDefaults();
          window.location.reload();
        }
      });
    }
  }

  attachToastListener() {
    const toastContainer = document.getElementById('toast-container');
    window.addEventListener('show-toast', (e) => {
      const { message, type } = e.detail || {};
      if (!toastContainer) return;

      const toast = document.createElement('div');
      toast.className = `toast toast-${type || 'success'}`;
      toast.innerHTML = `
        <div style="font-weight:600;">${type === 'ai' ? '✨' : '✓'}</div>
        <div>${message}</div>
      `;
      toastContainer.appendChild(toast);

      setTimeout(() => toast.classList.add('show'), 10);
      setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
      }, 3500);
    });
  }
}

// Boot application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.__OMNICODE_APP__ = new OmniCodeApp();
});

