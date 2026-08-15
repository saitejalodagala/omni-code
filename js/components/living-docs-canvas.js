/* ==========================================================================
   OmniCode Living Docs & Notion-Style Block Canvas Component
   Living specifications, Slash commands, Stale-doc sync, and AI doc generators
   ========================================================================== */

import { appStore } from '../store/state-manager.js';
import { AIEngine } from '../utils/ai-engine.js';
import { highlightCode } from '../utils/syntax-highlighter.js';

export class LivingDocsCanvas {
  constructor(container) {
    this.container = container;
    this.showSlashMenu = false;
    this.init();
  }

  init() {
    this.render();
    appStore.subscribe((state, changeContext) => {
      if (['doc-select', 'doc-edit', 'doc-sync', 'view', 'repo'].includes(changeContext) || changeContext === 'general') {
        this.render();
      }
    });
  }

  render() {
    const state = appStore.getState();
    const currentRepo = appStore.getCurrentRepo();
    const docs = state.livingDocs.filter(d => d.repoId === state.activeRepoId) || state.livingDocs;
    const activeDoc = state.livingDocs.find(d => d.id === state.selectedDocId) || docs[0];

    this.container.innerHTML = `
      <div class="docs-stage-container">
        <!-- Left Docs Navigation Sidebar -->
        <div class="docs-nav-sidebar">
          <div class="sidebar-header">
            <div class="sidebar-title">Living Specs & Docs</div>
            <div class="sidebar-actions">
              <button class="btn-icon" id="btn-new-doc" title="New Living Document">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              </button>
              <button class="btn-icon" id="btn-ai-gen-doc" title="Auto-Generate Architecture RFC from Codebase">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
              </button>
            </div>
          </div>

          <div class="docs-list-scroll">
            ${docs.map(doc => {
              const isActive = activeDoc?.id === doc.id;
              return `
                <div class="doc-nav-item ${isActive ? 'active' : ''}" data-docid="${doc.id}">
                  <span style="font-size:14px;">${doc.icon || '📄'}</span>
                  <span style="flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${doc.title}</span>
                  ${doc.isStale ? `<span style="font-size:10px; color:var(--color-warning);" title="Code has changed since last doc update">⚠️ Stale</span>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Main Living Document Stage -->
        <div style="flex:1; display:flex; flex-direction:column; overflow:hidden;">
          ${activeDoc?.isStale ? `
            <div class="doc-stale-warning">
              <div style="display:flex; align-items:center; gap:8px;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                <span><strong>Stale Document Warning:</strong> ${activeDoc.staleReason || 'Codebase interfaces modified since last spec review.'}</span>
              </div>
              <button class="btn btn-primary" id="btn-sync-stale-doc" style="padding:4px 10px; font-size:11px;">
                ✨ Update Doc via AI
              </button>
            </div>
          ` : ''}

          <div class="docs-editor-canvas" id="docs-canvas-body">
            <!-- Cover Banner -->
            <div class="doc-cover-banner"></div>

            <!-- Page Title -->
            <input type="text" class="doc-page-title-input" id="doc-title-input" value="${activeDoc?.title || 'Untitled Document'}" />

            <!-- Meta Row -->
            <div class="doc-page-meta-row">
              <span>Category: <strong>${activeDoc?.category || 'Engineering RFC'}</strong></span>
              <span>•</span>
              <span>Updated: ${activeDoc?.updatedAt || 'Recently'}</span>
              <span>•</span>
              <button class="btn btn-secondary" id="btn-export-markdown" style="padding:2px 8px; font-size:11px;">Export Markdown</button>
            </div>

            <!-- Notion Blocks Flow -->
            <div class="doc-blocks-flow" id="doc-blocks-flow">
              ${(activeDoc?.blocks || []).map(block => this.renderBlock(block)).join('')}
            </div>

            <!-- Add Block Trigger / Slash Guide -->
            <div style="margin-top:20px; padding:8px; color:var(--text-faint); font-size:12px; border:1px dashed var(--border-subtle); border-radius:var(--radius-sm); text-align:center; cursor:pointer;" id="btn-add-block-prompt">
              Type <code>/</code> or click here to add blocks (Heading, Code, Callout, Checklists, AI Spec)
            </div>

            <!-- Slash Command Menu Dropdown -->
            <div class="slash-command-menu" id="slash-dropdown-menu" style="display:none;">
              <div style="padding:4px 8px; font-size:10px; text-transform:uppercase; color:var(--text-muted); font-weight:700;">Insert Blocks</div>
              <div class="slash-item" data-blocktype="h1">
                <strong style="width:20px;">H1</strong>
                <span>Heading 1</span>
              </div>
              <div class="slash-item" data-blocktype="h2">
                <strong style="width:20px;">H2</strong>
                <span>Heading 2</span>
              </div>
              <div class="slash-item" data-blocktype="paragraph">
                <span style="width:20px;">¶</span>
                <span>Text Paragraph</span>
              </div>
              <div class="slash-item" data-blocktype="callout">
                <span style="width:20px;">💡</span>
                <span>Callout Box</span>
              </div>
              <div class="slash-item" data-blocktype="todo">
                <span style="width:20px;">☑️</span>
                <span>To-do Checklist</span>
              </div>
              <div class="slash-item" data-blocktype="code-embed">
                <span style="width:20px;">💻</span>
                <span>Live Code Widget</span>
              </div>
              <div class="slash-item" data-blocktype="ai-generate">
                <span style="width:20px;">✨</span>
                <span>AI Auto-Generate Section</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.attachEvents(activeDoc);
  }

  renderBlock(block) {
    switch (block.type) {
      case 'h1':
        return `<div class="doc-block block-h1" contenteditable="true" data-blockid="${block.id}">${block.content}</div>`;
      case 'h2':
        return `<div class="doc-block block-h2" contenteditable="true" data-blockid="${block.id}">${block.content}</div>`;
      case 'h3':
        return `<div class="doc-block block-h3" contenteditable="true" data-blockid="${block.id}">${block.content}</div>`;
      case 'callout':
        return `
          <div class="doc-block block-callout">
            <span>💡</span>
            <div contenteditable="true" style="flex:1;" data-blockid="${block.id}">${block.content}</div>
          </div>
        `;
      case 'todo':
        return `
          <div class="doc-block block-todo">
            <input type="checkbox" ${block.checked ? 'checked' : ''} data-blockid="${block.id}" />
            <span contenteditable="true" style="flex:1; ${block.checked ? 'text-decoration:line-through; opacity:0.6;' : ''}">${block.text || block.content}</span>
          </div>
        `;
      case 'code-embed':
        return `
          <div class="doc-block block-code-embed">
            <div class="code-embed-header">
              <span>Linked File: <strong>${block.fileRef || 'Code snippet'}</strong></span>
              <span class="badge badge-info">${block.language || 'rust'}</span>
            </div>
            <pre style="margin:0; overflow-x:auto;"><code>${highlightCode(block.content, block.language || 'rust')}</code></pre>
          </div>
        `;
      default:
        return `<div class="doc-block block-paragraph" contenteditable="true" data-blockid="${block.id}">${block.content}</div>`;
    }
  }

  attachEvents(activeDoc) {
    // Select Doc
    this.container.querySelectorAll('.doc-nav-item').forEach(item => {
      item.addEventListener('click', () => {
        const docId = item.dataset.docid;
        appStore.selectDoc(docId);
      });
    });

    // Create New Doc
    const newDocBtn = this.container.querySelector('#btn-new-doc');
    if (newDocBtn) {
      newDocBtn.addEventListener('click', () => {
        const title = prompt("Enter Document Title (e.g. RFC-043: Edge Caching Policy):");
        if (title) appStore.createNewDoc(title);
      });
    }

    // Auto-generate AI Doc for repo
    const aiGenDocBtn = this.container.querySelector('#btn-ai-gen-doc');
    if (aiGenDocBtn) {
      aiGenDocBtn.addEventListener('click', () => {
        const currentRepo = appStore.getCurrentRepo();
        const generated = AIEngine.generateDocForRepo(currentRepo);
        const newDoc = {
          id: `doc-${Date.now()}`,
          repoId: currentRepo.id,
          title: generated.title,
          icon: "🧠",
          category: generated.category,
          updatedAt: "Generated just now",
          isStale: false,
          blocks: generated.blocks
        };
        appStore.getState().livingDocs.unshift(newDoc);
        appStore.selectDoc(newDoc.id);
        window.dispatchEvent(new CustomEvent('show-toast', { detail: { message: `Living RFC generated for ${currentRepo.name}!`, type: 'ai' } }));
      });
    }

    // Sync Stale Doc
    const syncStaleBtn = this.container.querySelector('#btn-sync-stale-doc');
    if (syncStaleBtn && activeDoc) {
      syncStaleBtn.addEventListener('click', () => {
        appStore.resolveDocStale(activeDoc.id);
        window.dispatchEvent(new CustomEvent('show-toast', { detail: { message: `Document updated & synced with source code!`, type: 'success' } }));
      });
    }

    // Slash Dropdown Menu Trigger
    const addBlockPrompt = this.container.querySelector('#btn-add-block-prompt');
    const slashMenu = this.container.querySelector('#slash-dropdown-menu');
    if (addBlockPrompt && slashMenu) {
      addBlockPrompt.addEventListener('click', (e) => {
        e.stopPropagation();
        slashMenu.style.display = slashMenu.style.display === 'none' ? 'block' : 'none';
      });

      slashMenu.querySelectorAll('.slash-item').forEach(item => {
        item.addEventListener('click', () => {
          const type = item.dataset.blocktype;
          if (type === 'ai-generate') {
            appStore.addDocBlock(activeDoc.id, 'callout', '✨ AI Insight: Automated verification of quorum states guarantees Byzantine fault tolerance up to f < n/3.');
          } else {
            appStore.addDocBlock(activeDoc.id, type, type.startsWith('h') ? 'New Heading' : 'New block text');
          }
          slashMenu.style.display = 'none';
        });
      });
    }

    // Export Markdown
    const exportBtn = this.container.querySelector('#btn-export-markdown');
    if (exportBtn && activeDoc) {
      exportBtn.addEventListener('click', () => {
        const mdText = `# ${activeDoc.title}\n\n` + activeDoc.blocks.map(b => b.content || b.text || '').join('\n\n');
        navigator.clipboard.writeText(mdText);
        window.dispatchEvent(new CustomEvent('show-toast', { detail: { message: `Markdown copied to clipboard!`, type: 'success' } }));
      });
    }

    // Close slash menu on outside click
    document.addEventListener('click', () => {
      if (slashMenu) slashMenu.style.display = 'none';
    });
  }
}

