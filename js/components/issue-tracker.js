/* ==========================================================================
   OmniCode Issue Tracker & Project Triage Component
   Dual-mode Kanban + List view, drag-and-drop, AI Root-cause triage
   ========================================================================== */

import { appStore } from '../store/state-manager.js';

export class IssueTracker {
  constructor(container) {
    this.container = container;
    this.viewMode = 'kanban'; // 'kanban' | 'list'
    this.activeFilter = 'all';
    this.init();
  }

  init() {
    this.render();
    appStore.subscribe((state, changeContext) => {
      if (['issue-status', 'issue-create', 'issue-select', 'view', 'repo'].includes(changeContext) || changeContext === 'general') {
        this.render();
      }
    });
  }

  render() {
    const state = appStore.getState();
    const issues = state.issues;

    this.container.innerHTML = `
      <div class="issues-stage-container">
        <!-- Top Toolbar -->
        <div class="issues-top-bar">
          <div style="display:flex; align-items:center; gap:16px;">
            <div style="font-size:16px; font-weight:700; color:var(--text-main); display:flex; align-items:center; gap:8px;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
              <span>Issues & Project Triage</span>
            </div>
            
            <!-- View Mode Toggle -->
            <div class="view-mode-toggle">
              <button class="view-mode-btn ${this.viewMode === 'kanban' ? 'active' : ''}" data-modetoggle="kanban">Kanban</button>
              <button class="view-mode-btn ${this.viewMode === 'list' ? 'active' : ''}" data-modetoggle="list">List</button>
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:10px;">
            <button class="btn btn-primary" id="btn-create-issue">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              <span>New Issue</span>
            </button>
          </div>
        </div>

        <!-- Kanban Board View -->
        ${this.viewMode === 'kanban' ? `
          <div class="kanban-board-scroll">
            ${this.renderKanbanColumn('Backlog', 'backlog', issues)}
            ${this.renderKanbanColumn('In Progress', 'in-progress', issues)}
            ${this.renderKanbanColumn('In Review', 'in-review', issues)}
            ${this.renderKanbanColumn('Done', 'done', issues)}
          </div>
        ` : `
          <!-- List View -->
          <div style="flex:1; overflow-y:auto; padding:24px 32px; max-width:1000px; margin:0 auto; width:100%;">
            <div class="pr-table-card">
              ${issues.map(issue => `
                <div class="pr-row-item issue-row-item" data-issueid="${issue.id}">
                  <div class="pr-main-meta">
                    <div class="pr-title-line">
                      <span>#${issue.number} ${issue.title}</span>
                      <span class="badge ${issue.priority.includes('P0') ? 'badge-danger' : 'badge-warning'}">${issue.priority}</span>
                    </div>
                    <div class="pr-sub-line">
                      <span>Assigned to <strong>${issue.assignee}</strong></span>
                      <span>•</span>
                      <span>${issue.createdAt}</span>
                    </div>
                  </div>
                  <div class="card-labels">
                    ${(issue.labels || []).map(l => `<span class="badge badge-info">${l}</span>`).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `}

        <!-- Issue Detail / AI Triage Modal -->
        <div class="modal-backdrop" id="issue-detail-modal">
          <div class="modal-container" id="issue-modal-inner">
            <!-- Modal dynamically rendered upon selection -->
          </div>
        </div>
      </div>
    `;

    this.attachEvents(issues);
  }

  renderKanbanColumn(title, statusKey, issues) {
    const colIssues = issues.filter(i => i.status === statusKey);
    return `
      <div class="kanban-column" data-colstatus="${statusKey}">
        <div class="kanban-col-header">
          <span>${title}</span>
          <span class="col-card-count">${colIssues.length}</span>
        </div>
        <div class="kanban-cards-container" data-colstatus="${statusKey}">
          ${colIssues.map(issue => `
            <div class="kanban-card" draggable="true" data-issueid="${issue.id}">
              <div class="card-labels">
                ${(issue.labels || []).map(l => `<span class="badge badge-info" style="font-size:10px;">${l}</span>`).join('')}
                <span class="badge ${issue.priority.includes('P0') ? 'badge-danger' : 'badge-warning'}" style="font-size:10px;">${issue.priority}</span>
              </div>
              <div class="card-title">#${issue.number} ${issue.title}</div>
              <div class="card-footer">
                <div style="display:flex; align-items:center; gap:6px;">
                  <div class="presence-avatar" style="width:18px; height:18px; font-size:8px; background:var(--accent-primary);">${issue.assigneeAvatar}</div>
                  <span>${issue.assignee}</span>
                </div>
                ${issue.aiTriage ? `<span style="font-size:10px; color:#c084fc;">✨ AI Triaged</span>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  attachEvents(issues) {
    // Mode toggle
    this.container.querySelectorAll('.view-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.viewMode = btn.dataset.modetoggle;
        this.render();
      });
    });

    // Create Issue
    const createBtn = this.container.querySelector('#btn-create-issue');
    if (createBtn) {
      createBtn.addEventListener('click', () => {
        const title = prompt("Enter Issue Title (e.g. Memory leak in WebSocket pool):");
        if (title) {
          appStore.createIssue(title, "Identified during peak concurrent sync benchmarks.");
          window.dispatchEvent(new CustomEvent('show-toast', { detail: { message: `Issue created and AI triaged!`, type: 'ai' } }));
        }
      });
    }

    // Card click opens AI Triage Modal
    this.container.querySelectorAll('.kanban-card, .issue-row-item').forEach(card => {
      card.addEventListener('click', () => {
        const issueId = card.dataset.issueid;
        const issue = issues.find(i => i.id === issueId);
        if (issue) this.showIssueModal(issue);
      });
    });

    // Drag and Drop between Kanban columns
    this.container.querySelectorAll('.kanban-card').forEach(card => {
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', card.dataset.issueid);
      });
    });

    this.container.querySelectorAll('.kanban-cards-container').forEach(col => {
      col.addEventListener('dragover', (e) => e.preventDefault());
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        const issueId = e.dataTransfer.getData('text/plain');
        const targetStatus = col.dataset.colstatus;
        if (issueId && targetStatus) {
          appStore.updateIssueStatus(issueId, targetStatus);
        }
      });
    });
  }

  showIssueModal(issue) {
    const modalBackdrop = this.container.querySelector('#issue-detail-modal');
    const modalInner = this.container.querySelector('#issue-modal-inner');
    if (!modalBackdrop || !modalInner) return;

    modalInner.innerHTML = `
      <div class="modal-header">
        <div class="modal-title">
          <span>#${issue.number} ${issue.title}</span>
        </div>
        <button class="btn-icon" id="btn-close-modal">&times;</button>
      </div>

      <div class="modal-body">
        <div style="display:flex; align-items:center; gap:10px; margin-bottom:14px;">
          <span class="badge ${issue.priority.includes('P0') ? 'badge-danger' : 'badge-warning'}">${issue.priority}</span>
          <span style="color:var(--text-muted); font-size:12px;">Assigned to <strong>${issue.assignee}</strong> • ${issue.createdAt}</span>
        </div>

        <p style="font-size:13px; line-height:1.5; color:var(--text-main); margin-bottom:16px;">${issue.description}</p>

        <!-- AI Triage Box -->
        <div class="ai-triage-card">
          <div class="ai-triage-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
            <span>Automated AI Root-Cause Triage</span>
          </div>
          <div style="font-size:12px; line-height:1.5; color:var(--text-secondary);">
            <div><strong>Diagnosis:</strong> ${issue.aiTriage?.diagnosis || 'Analyzing execution trace.'}</div>
            <div style="margin-top:4px;"><strong>Target File:</strong> <code>${issue.aiTriage?.targetFile || 'src/index.ts'}</code></div>
            <div style="margin-top:4px;"><strong>Proposed Fix:</strong> ${issue.aiTriage?.proposedFix || 'Automated patch available.'}</div>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn btn-secondary" id="btn-modal-cancel">Close</button>
        <button class="btn btn-ai" id="btn-generate-ai-branch">
          ✨ Create Fix Branch & Open in Cursor AI
        </button>
      </div>
    `;

    modalBackdrop.classList.add('active');

    const closeHandler = () => modalBackdrop.classList.remove('active');
    modalInner.querySelector('#btn-close-modal').addEventListener('click', closeHandler);
    modalInner.querySelector('#btn-modal-cancel').addEventListener('click', closeHandler);
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeHandler();
    });

    modalInner.querySelector('#btn-generate-ai-branch').addEventListener('click', () => {
      closeHandler();
      appStore.setCurrentBranch(issue.aiTriage?.autoBranch || 'fix/ai-patch');
      appStore.selectFile(issue.aiTriage?.targetFile || 'src/core/consensus.rs');
      appStore.setActiveView('code');
      window.dispatchEvent(new CustomEvent('send-ai-prompt', { detail: { prompt: `Solve Issue #${issue.number}: ${issue.title}. Apply proposed fix to @file:${issue.aiTriage?.targetFile}`, mode: 'refactor' } }));
    });
  }
}

