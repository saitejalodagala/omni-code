/* ==========================================================================
   OmniCode Code Editor & Diagnostics Stage Component
   Syntax highlighting, live gutter, AST metrics, selection toolbar, and auto-fix
   ========================================================================== */

import { appStore } from '../store/state-manager.js';
import { highlightCode } from '../utils/syntax-highlighter.js';
import { AIEngine } from '../utils/ai-engine.js';

export class CodeEditor {
  constructor(container) {
    this.container = container;
    this.selectedText = "";
    this.init();
  }

  init() {
    this.render();
    appStore.subscribe((state, changeContext) => {
      if (['file', 'tab', 'repo', 'code-edit', 'diff-applied'].includes(changeContext) || changeContext === 'general') {
        this.render();
      }
    });
  }

  render() {
    const state = appStore.getState();
    const currentRepo = appStore.getCurrentRepo();
    const currentFile = appStore.getCurrentFile();
    const filePath = state.activeFilePath;
    const openTabs = state.openFileTabs || [];

    if (!currentFile) {
      this.container.innerHTML = `
        <div class="code-stage-layout" style="display:flex; align-items:center; justify-content:center; color:var(--text-muted);">
          <div style="text-align:center;">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom:12px; opacity:0.4;"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>
            <div style="font-size:14px; font-weight:500;">No file selected</div>
            <div style="font-size:12px; margin-top:4px;">Select a file from the explorer sidebar to begin reviewing or editing code.</div>
          </div>
        </div>
      `;
      return;
    }

    const code = currentFile.content || '';
    const language = currentFile.language || 'typescript';
    const lines = code.split('\n');
    const analysis = AIEngine.analyzeCode(code, language, filePath);

    this.container.innerHTML = `
      <div class="code-stage-layout">
        <!-- Open Tabs Header Bar -->
        <div style="display:flex; align-items:center; background:var(--bg-sidebar); border-bottom:1px solid var(--border-subtle); overflow-x:auto;">
          ${openTabs.map(tabPath => {
            const isActive = tabPath === filePath;
            const tabName = tabPath.split('/').pop();
            return `
              <div class="editor-tab-item ${isActive ? 'active' : ''}" data-tabpath="${tabPath}" style="display:flex; align-items:center; gap:6px; padding:6px 12px; font-size:12px; cursor:pointer; border-right:1px solid var(--border-subtle); background:${isActive ? 'var(--bg-code-editor)' : 'transparent'}; color:${isActive ? 'var(--text-main)' : 'var(--text-muted)'}; font-weight:${isActive ? '500' : '400'};">
                <span>${tabName}</span>
                <span class="tab-close-btn" data-closepath="${tabPath}" style="font-size:14px; opacity:0.6; padding:0 2px;" title="Close tab">&times;</span>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Breadcrumbs & AST Health Metrics Bar -->
        <div class="editor-breadcrumbs-bar">
          <div class="breadcrumbs-path">
            <span class="breadcrumb-segment">${currentRepo.name}</span>
            <span>/</span>
            <span class="breadcrumb-current">${filePath}</span>
          </div>

          <div class="editor-quick-metrics">
            <div class="metric-pill" title="Cyclomatic Complexity Metric">
              <span>Complexity:</span>
              <strong style="color:${analysis.complexityScore > 15 ? 'var(--color-warning)' : 'var(--color-success)'};">${analysis.complexityScore}</strong>
            </div>
            <div class="metric-pill" title="Automated Security Rating">
              <span>Security:</span>
              <strong style="color:var(--color-success);">${analysis.securityGrade}</strong>
            </div>
            <div class="metric-pill" title="Estimated Test Coverage">
              <span>Coverage:</span>
              <strong style="color:var(--accent-primary);">${analysis.testCoverage}</strong>
            </div>
            <button class="btn btn-secondary" id="btn-trigger-ai-review" style="padding:2px 8px; font-size:11px; height:24px;">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4"></path><path d="M12 18v4"></path></svg>
              <span>AI Inspect</span>
            </button>
          </div>
        </div>

        <!-- Code Editor Body -->
        <div class="code-editor-viewport" id="editor-viewport">
          <!-- Line Numbers Gutter -->
          <div class="editor-line-gutter">
            ${lines.map((_, i) => `<div class="gutter-line" data-line="${i+1}">${i+1}</div>`).join('')}
          </div>

          <!-- Code Content Stream -->
          <div class="editor-code-lines" id="code-content-lines" contenteditable="true" spellcheck="false">
            ${lines.map((lineText, i) => {
              const highlighted = highlightCode(lineText, language);
              const lineDiag = analysis.diagnostics.find(d => d.line === i + 1);
              let highlightClass = "";
              if (lineDiag) {
                highlightClass = lineDiag.type === 'danger' ? 'highlight-danger' : 'highlight-warn';
              }
              return `<div class="code-line ${highlightClass}" data-linenum="${i+1}">${highlighted || ' '}</div>`;
            }).join('')}
          </div>

          <!-- Floating Selection AI Action Toolbar -->
          <div class="floating-code-toolbar" id="floating-selection-toolbar" style="display:none;">
            <button class="floating-action-btn" id="float-btn-explain">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
              <span>Explain</span>
            </button>
            <button class="floating-action-btn" id="float-btn-refactor">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4"></path><path d="M12 18v4"></path></svg>
              <span>Refactor</span>
            </button>
            <button class="floating-action-btn" id="float-btn-tests">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m18 16 4-4-4-4"></path><path d="m6 8-4 4 4 4"></path></svg>
              <span>Gen Tests</span>
            </button>
          </div>
        </div>

        <!-- Bottom Diagnostics Drawer -->
        ${analysis.diagnostics.length > 0 ? `
          <div class="code-diagnostics-drawer">
            <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin-bottom:6px; display:flex; align-items:center; justify-content:space-between;">
              <span>AI Code Diagnostics & Quality Checks (${analysis.diagnostics.length})</span>
            </div>
            ${analysis.diagnostics.map(diag => `
              <div class="diagnostic-item ${diag.type}">
                <div class="diagnostic-content">
                  <span style="font-family:var(--font-mono); color:var(--text-faint); margin-right:6px;">Line ${diag.line}:</span>
                  <span>${diag.message}</span>
                </div>
                <button class="diagnostic-fix-btn" data-fixline="${diag.line}" data-msg="${diag.message}">
                  ✨ AI Quick-Fix
                </button>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;

    this.attachEvents();
  }

  attachEvents() {
    // Tab click & close events
    this.container.querySelectorAll('.editor-tab-item').forEach(tab => {
      tab.addEventListener('click', (e) => {
        if (e.target.classList.contains('tab-close-btn')) {
          e.stopPropagation();
          const closePath = e.target.dataset.closepath;
          appStore.closeTab(closePath);
          return;
        }
        const tabPath = tab.dataset.tabpath;
        appStore.selectFile(tabPath);
      });
    });

    // Content Editable changes
    const editor = this.container.querySelector('#code-content-lines');
    if (editor) {
      editor.addEventListener('blur', () => {
        const rawText = editor.innerText;
        appStore.updateFileContent(appStore.getState().activeFilePath, rawText);
      });

      // Handle text selection for floating AI toolbar
      editor.addEventListener('mouseup', () => {
        const selection = window.getSelection();
        const text = selection.toString().trim();
        const toolbar = this.container.querySelector('#floating-selection-toolbar');

        if (text.length > 3 && toolbar) {
          this.selectedText = text;
          const range = selection.getRangeAt(0);
          const rect = range.getBoundingClientRect();
          const editorRect = this.container.querySelector('#editor-viewport').getBoundingClientRect();

          toolbar.style.display = 'flex';
          toolbar.style.left = `${rect.left - editorRect.left + (rect.width / 2) - 80}px`;
          toolbar.style.top = `${rect.top - editorRect.top}px`;
        } else if (toolbar) {
          toolbar.style.display = 'none';
        }
      });
    }

    // Floating action buttons
    const explainBtn = this.container.querySelector('#float-btn-explain');
    const refactorBtn = this.container.querySelector('#float-btn-refactor');
    const testBtn = this.container.querySelector('#float-btn-tests');

    if (explainBtn) {
      explainBtn.addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('send-ai-prompt', { detail: { prompt: `Explain this code snippet:\n\`\`\`\n${this.selectedText}\n\`\`\``, mode: 'explain' } }));
      });
    }
    if (refactorBtn) {
      refactorBtn.addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('send-ai-prompt', { detail: { prompt: `Refactor & optimize this code snippet:\n\`\`\`\n${this.selectedText}\n\`\`\``, mode: 'refactor' } }));
      });
    }
    if (testBtn) {
      testBtn.addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('send-ai-prompt', { detail: { prompt: `Generate unit tests for this code snippet:\n\`\`\`\n${this.selectedText}\n\`\`\``, mode: 'tests' } }));
      });
    }

    // Diagnostic Fix Buttons
    this.container.querySelectorAll('.diagnostic-fix-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const msg = btn.dataset.msg;
        const line = btn.dataset.fixline;
        window.dispatchEvent(new CustomEvent('send-ai-prompt', { detail: { prompt: `Fix diagnostic warning at line ${line} in @file:${appStore.getState().activeFilePath}: "${msg}"`, mode: 'refactor' } }));
      });
    });

    // AI Inspect Button
    const inspectBtn = this.container.querySelector('#btn-trigger-ai-review');
    if (inspectBtn) {
      inspectBtn.addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('send-ai-prompt', { detail: { prompt: `Run a comprehensive architectural and security audit on @file:${appStore.getState().activeFilePath}`, mode: 'security' } }));
      });
    }
  }
}

