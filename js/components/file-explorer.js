/* ==========================================================================
   OmniCode File Explorer Sidebar Component
   Hierarchical file tree, syntax icons, file uploads, and repo ingestion
   ========================================================================== */

import { appStore } from '../store/state-manager.js';
import { FileLoader } from '../utils/file-loader.js';

export class FileExplorer {
  constructor(container) {
    this.container = container;
    this.init();
  }

  init() {
    this.render();
    appStore.subscribe((state, changeContext) => {
      if (['repo', 'file', 'code-edit', 'tab'].includes(changeContext) || changeContext === 'general') {
        this.render();
      }
    });
  }

  getFileIcon(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    switch (ext) {
      case 'ts':
      case 'tsx':
        return `<span style="color:#38bdf8; font-weight:700; font-size:10px;">TS</span>`;
      case 'js':
      case 'jsx':
        return `<span style="color:#facc15; font-weight:700; font-size:10px;">JS</span>`;
      case 'rs':
        return `<span style="color:#f97316; font-weight:700; font-size:10px;">🦀</span>`;
      case 'py':
        return `<span style="color:#34d399; font-weight:700; font-size:10px;">PY</span>`;
      case 'sql':
        return `<span style="color:#c084fc; font-weight:700; font-size:10px;">🗄️</span>`;
      case 'json':
        return `<span style="color:#fbbf24; font-weight:700; font-size:10px;">{}</span>`;
      case 'md':
        return `<span style="color:#94a3b8; font-weight:700; font-size:10px;">MD</span>`;
      default:
        return `<span style="color:#94a3b8; font-size:10px;">📄</span>`;
    }
  }

  render() {
    const state = appStore.getState();
    const currentRepo = appStore.getCurrentRepo();
    if (!currentRepo) {
      this.container.innerHTML = `<div style="padding:20px; color:var(--text-muted);">No repository loaded.</div>`;
      return;
    }

    const files = currentRepo.files || {};
    const filePaths = Object.keys(files).sort();

    this.container.innerHTML = `
      <div class="file-explorer-container">
        <!-- Sidebar Header -->
        <div class="sidebar-header">
          <div class="sidebar-title">Explorer</div>
          <div class="sidebar-actions">
            <button class="btn-icon" id="btn-new-file" title="New File">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            </button>
            <button class="btn-icon" id="btn-upload-trigger" title="Upload Code / Repo">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
            </button>
            <input type="file" id="hidden-file-input" multiple style="display:none;" />
          </div>
        </div>

        <!-- File Tree List -->
        <div class="file-tree-scroll">
          <div style="padding: 4px 10px; font-size: 11px; color: var(--text-faint); font-weight: 600; text-transform: uppercase;">
            ${currentRepo.name}
          </div>

          ${filePaths.map(filePath => {
            const isActive = state.activeFilePath === filePath;
            const hasDiag = filePath.includes('consensus.rs') || filePath.includes('auth.service.ts');
            return `
              <div class="tree-item ${isActive ? 'active' : ''} ${hasDiag ? 'has-diagnostic' : ''}" data-filepath="${filePath}" title="${filePath}">
                <div class="tree-item-icon">${this.getFileIcon(filePath)}</div>
                <div class="tree-item-name">${filePath}</div>
                ${hasDiag ? `<span class="tree-item-badge" title="AI Code Diagnostics active">AI</span>` : ''}
              </div>
            `;
          }).join('')}
        </div>

        <!-- Upload Dropzone -->
        <div class="sidebar-upload-dropzone" id="file-dropzone" title="Drag & drop any files or code folders here">
          <div class="dropzone-label">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
            <span><strong>Drop files or folder</strong></span>
            <span style="font-size:10px; color:var(--text-muted);">or click to upload codebase</span>
          </div>
        </div>
      </div>
    `;

    this.attachEvents();
  }

  attachEvents() {
    // Select File on click
    this.container.querySelectorAll('.tree-item').forEach(item => {
      item.addEventListener('click', () => {
        const filePath = item.dataset.filepath;
        appStore.selectFile(filePath);
        if (appStore.getState().activeView !== 'code') {
          appStore.setActiveView('code');
        }
      });
    });

    // New File Button
    const newFileBtn = this.container.querySelector('#btn-new-file');
    if (newFileBtn) {
      newFileBtn.addEventListener('click', () => {
        const fileName = prompt("Enter new file path (e.g. src/utils/cache.ts):");
        if (fileName && fileName.trim()) {
          const lang = FileLoader.getLanguageFromFilename(fileName.trim());
          appStore.createFile(fileName.trim(), `// New module ${fileName}\n\nexport function init() {\n  console.log("Initialized ${fileName}");\n}\n`, lang);
        }
      });
    }

    // Upload Trigger Button
    const uploadBtn = this.container.querySelector('#btn-upload-trigger');
    const fileInput = this.container.querySelector('#hidden-file-input');
    const dropzone = this.container.querySelector('#file-dropzone');

    if (uploadBtn && fileInput) {
      uploadBtn.addEventListener('click', () => fileInput.click());
      if (dropzone) dropzone.addEventListener('click', () => fileInput.click());

      fileInput.addEventListener('change', async (e) => {
        if (e.target.files && e.target.files.length > 0) {
          const filesMap = await FileLoader.processFileList(e.target.files);
          if (Object.keys(filesMap).length > 0) {
            appStore.ingestUploadedRepo(`uploaded-repo-${Date.now().toString().slice(-4)}`, filesMap);
            window.dispatchEvent(new CustomEvent('show-toast', { detail: { message: `Uploaded ${Object.keys(filesMap).length} files successfully!`, type: 'success' } }));
          }
        }
      });
    }

    // Drag and drop events on dropzone
    if (dropzone) {
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
      });

      dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('dragover');
      });

      dropzone.addEventListener('drop', async (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer && e.dataTransfer.files.length > 0) {
          const filesMap = await FileLoader.processFileList(e.dataTransfer.files);
          if (Object.keys(filesMap).length > 0) {
            appStore.ingestUploadedRepo(`imported-workspace-${Date.now().toString().slice(-4)}`, filesMap);
            window.dispatchEvent(new CustomEvent('show-toast', { detail: { message: `Imported ${Object.keys(filesMap).length} files!`, type: 'success' } }));
          }
        }
      });
    }
  }
}

