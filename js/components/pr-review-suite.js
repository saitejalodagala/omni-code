/* ==========================================================================
   OmniCode Pull Request & Visual Diff Review Component
   Side-by-Side and Unified Diffs, Inline Discussions, AI Automated PR Review
   ========================================================================== */

import { appStore } from '../store/state-manager.js';
import { formatSideBySideRows } from '../utils/diff-engine.js';
import { highlightCode } from '../utils/syntax-highlighter.js';

export class PRReviewSuite {
  constructor(container) {
    this.container = container;
    this.viewMode = 'list'; // 'list' | 'detail'
    this.init();
  }

  init() {
    this.render();
    appStore.subscribe((state, changeContext) => {
      if (['pr-select', 'pr-comment', 'pr-merge', 'diff-mode', 'view'].includes(changeContext) || changeContext === 'general') {
        this.render();
      }
    });
  }

  render() {
    const state = appStore.getState();
    const currentPR = state.pullRequests.find(p => p.id === state.selectedPRId);

    if (this.viewMode === 'detail' && currentPR) {
      this.renderDetail(currentPR, state);
    } else {
      this.renderList(state);
    }
  }

  renderList(state) {
    const prs = state.pullRequests;

    this.container.innerHTML = `
      <div class="pr-stage-container">
        <div class="pr-list-view">
          <div class="pr-view-header">
            <div class="pr-view-title">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="2"><circle cx="18" cy="18" r="3"></circle><circle cx="6" cy="6" r="3"></circle><path d="M13 6h3a2 2 0 0 1 2 2v7"></path><line x1="6" y1="9" x2="6" y2="21"></line></svg>
              <span>Pull Requests</span>
            </div>
            <button class="btn btn-primary" id="btn-create-new-pr">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              <span>New Pull Request</span>
            </button>
          </div>

          <div class="pr-filter-bar">
            <div style="font-weight:600; font-size:12px; display:flex; gap:16px;">
              <span style="color:var(--text-main); cursor:pointer;">Open (${prs.filter(p => p.status === 'open').length})</span>
              <span style="color:var(--text-muted); cursor:pointer;">Merged (${prs.filter(p => p.status === 'merged').length})</span>
            </div>
          </div>

          <div class="pr-table-card">
            ${prs.map(pr => `
              <div class="pr-row-item" data-prid="${pr.id}">
                <div class="pr-status-icon">
                  ${pr.status === 'open' 
                    ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-success)" stroke-width="2"><circle cx="18" cy="18" r="3"></circle><circle cx="6" cy="6" r="3"></circle><path d="M13 6h3a2 2 0 0 1 2 2v7"></path><line x1="6" y1="9" x2="6" y2="21"></line></svg>`
                    : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-ai)" stroke-width="2"><circle cx="18" cy="18" r="3"></circle><circle cx="6" cy="6" r="3"></circle><path d="M6 9a9 9 0 0 1 9 9"></path></svg>`
                  }
                </div>
                <div class="pr-main-meta">
                  <div class="pr-title-line">
                    <span>${pr.title}</span>
                    <span class="badge ${pr.status === 'open' ? 'badge-success' : 'badge-ai'}">${pr.status}</span>
                  </div>
                  <div class="pr-sub-line">
                    <span>#${pr.number} by <strong>${pr.author}</strong></span>
                    <span>•</span>
                    <span>${pr.createdAt}</span>
                    <span>•</span>
                    <span style="color:var(--git-added);">+${pr.additions}</span>
                    <span style="color:var(--git-deleted);">-${pr.deletions}</span>
                  </div>
                </div>
                <div class="pr-review-status-col">
                  ${pr.ciStatus ? `
                    <span class="badge badge-info" title="CI / CD Pipeline Status">✓ ${pr.ciStatus.testsCount} tests OK</span>
                  ` : ''}
                  <span class="badge badge-ai" title="AI Review Available">✨ AI Reviewed</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    this.attachListEvents();
  }

  renderDetail(pr, state) {
    const diffMode = state.diffViewMode || 'split';

    this.container.innerHTML = `
      <div class="pr-stage-container">
        <div class="pr-detail-view">
          <!-- Top Detail Header -->
          <div class="pr-detail-header">
            <div class="pr-back-btn" id="btn-back-to-pr-list">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"></path></svg>
              <span>Back to Pull Requests</span>
            </div>

            <div class="pr-headline">
              <span>${pr.title}</span>
              <span style="color:var(--text-muted); font-weight:400;">#${pr.number}</span>
              <span class="badge ${pr.status === 'open' ? 'badge-success' : 'badge-ai'}">${pr.status.toUpperCase()}</span>
            </div>

            <div class="pr-meta-tags">
              <div class="presence-avatar" style="background:${pr.authorColor}; width:22px; height:22px; font-size:9px;">${pr.authorAvatar}</div>
              <span><strong>${pr.author}</strong> wants to merge into <code style="font-family:var(--font-mono); background:var(--bg-panel-secondary); padding:2px 6px; border-radius:var(--radius-xs);">${pr.branchTarget}</code> from <code style="font-family:var(--font-mono); background:var(--bg-panel-secondary); padding:2px 6px; border-radius:var(--radius-xs);">${pr.branchSource}</code></span>
              <span>•</span>
              <span style="color:var(--git-added); font-weight:600;">+${pr.additions}</span>
              <span style="color:var(--git-deleted); font-weight:600;">-${pr.deletions}</span>
            </div>
          </div>

          <!-- Automated AI Review Insight Banner -->
          <div class="pr-ai-insight-banner">
            <div class="ai-banner-header">
              <div class="ai-banner-title">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                <span>Automated AI PR Review & Security Insights</span>
              </div>
              <button class="btn btn-ai" id="btn-apply-ai-review-rec" style="padding:4px 10px; font-size:11px;">
                ✨ Accept AI Recommendation
              </button>
            </div>
            <p style="font-size:13px; color:var(--text-main); line-height:1.5;">${pr.aiReview?.summary || 'AI Review completed with zero critical vulnerabilities.'}</p>
            <ul class="ai-summary-bullets">
              <li><strong>Breaking Changes:</strong> ${pr.aiReview?.breakingChanges || 'None detected.'}</li>
              <li><strong>Recommendation:</strong> ${pr.aiReview?.recommendation || 'Ready to merge.'}</li>
            </ul>
          </div>

          <!-- Diff View Mode Controls -->
          <div class="diff-view-controls">
            <div style="font-size:12px; font-weight:600; color:var(--text-main); display:flex; align-items:center; gap:8px;">
              <span>Changed Files (1)</span>
            </div>
            <div class="diff-mode-toggle">
              <button class="diff-mode-btn ${diffMode === 'unified' ? 'active' : ''}" data-diffmode="unified">Unified</button>
              <button class="diff-mode-btn ${diffMode === 'split' ? 'active' : ''}" data-diffmode="split">Split</button>
            </div>
          </div>

          <!-- Diff File Content -->
          ${(pr.diffs || []).map(diffFile => {
            const lines = diffFile.hunks[0]?.lines || [];
            return `
              <div class="diff-file-card">
                <div class="diff-file-header">
                  <span>${diffFile.filename}</span>
                  <span style="font-size:11px; color:var(--text-muted);">+${pr.additions} -${pr.deletions}</span>
                </div>

                ${diffMode === 'unified' ? `
                  <div class="diff-table">
                    ${lines.map(line => `
                      <div class="diff-row ${line.type}">
                        <div class="diff-num">${line.oldNum || ''}</div>
                        <div class="diff-num">${line.newNum || ''}</div>
                        <div class="diff-sign">${line.type === 'addition' ? '+' : line.type === 'deletion' ? '-' : ' '}</div>
                        <div class="diff-code-text">${highlightCode(line.text.substring(1), 'rust')}</div>
                      </div>
                    `).join('')}
                  </div>
                ` : `
                  <div class="split-diff-container">
                    ${(() => {
                      const { leftRows, rightRows } = formatSideBySideRows(lines);
                      return `
                        <div class="split-side">
                          ${leftRows.map(r => `
                            <div class="diff-row ${r.type}" style="display:flex;">
                              <div class="diff-num">${r.num}</div>
                              <div class="diff-code-text">${highlightCode(r.text, 'rust')}</div>
                            </div>
                          `).join('')}
                        </div>
                        <div class="split-side">
                          ${rightRows.map(r => `
                            <div class="diff-row ${r.type}" style="display:flex;">
                              <div class="diff-num">${r.num}</div>
                              <div class="diff-code-text">${highlightCode(r.text, 'rust')}</div>
                            </div>
                          `).join('')}
                        </div>
                      `;
                    })()}
                  </div>
                `}
              </div>
            `;
          }).join('')}

          <!-- Inline Discussion Comments -->
          <div style="margin: 0 24px;">
            <div style="font-size:13px; font-weight:600; margin-bottom:10px; color:var(--text-main);">Review Discussions (${(pr.comments || []).length})</div>
            ${(pr.comments || []).map(comment => `
              <div class="comment-card">
                <div class="comment-author-bar">
                  <div class="presence-avatar" style="background:${comment.authorColor}; width:20px; height:20px; font-size:9px;">${comment.authorAvatar}</div>
                  <strong style="color:var(--text-main);">${comment.author}</strong>
                  <span style="color:var(--text-muted); font-size:11px;">${comment.time}</span>
                </div>
                <div class="comment-body">${comment.text}</div>
              </div>
            `).join('')}

            <!-- Reply Box -->
            <div class="comment-reply-box">
              <input type="text" class="comment-input" id="new-comment-input" placeholder="Leave a review comment or ask AI..." />
              <button class="btn btn-primary" id="btn-submit-comment">Comment</button>
            </div>
          </div>

          <!-- Bottom Merge Action Bar -->
          <div class="pr-merge-action-card">
            <div>
              <div style="font-weight:600; font-size:14px; color:var(--text-main); margin-bottom:2px;">Merge Pull Request</div>
              <div style="font-size:12px; color:var(--text-muted);">All 48 checks passing. Squash and merge commits into <code>${pr.branchTarget}</code>.</div>
            </div>
            ${pr.status === 'open' ? `
              <button class="btn btn-primary" id="btn-merge-pr" style="padding:8px 18px; font-weight:700;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
                <span>Squash & Merge</span>
              </button>
            ` : `
              <span class="badge badge-ai" style="padding:6px 12px; font-size:12px;">Merged Successfully</span>
            `}
          </div>
        </div>
      </div>
    `;

    this.attachDetailEvents(pr);
  }

  attachListEvents() {
    this.container.querySelectorAll('.pr-row-item').forEach(item => {
      item.addEventListener('click', () => {
        const prId = item.dataset.prid;
        appStore.selectPR(prId);
        this.viewMode = 'detail';
        this.render();
      });
    });

    const newPrBtn = this.container.querySelector('#btn-create-new-pr');
    if (newPrBtn) {
      newPrBtn.addEventListener('click', () => {
        alert("New Pull Request created on branch: feat/raft-heartbeat-v2!");
      });
    }
  }

  attachDetailEvents(pr) {
    const backBtn = this.container.querySelector('#btn-back-to-pr-list');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        this.viewMode = 'list';
        this.render();
      });
    }

    // Toggle Diff mode
    this.container.querySelectorAll('.diff-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.diffmode;
        appStore.setDiffViewMode(mode);
      });
    });

    // Add Comment
    const commentBtn = this.container.querySelector('#btn-submit-comment');
    const commentInput = this.container.querySelector('#new-comment-input');
    if (commentBtn && commentInput) {
      const handleAddComment = () => {
        const text = commentInput.value.trim();
        if (text) {
          appStore.addPRComment(pr.id, text);
          commentInput.value = "";
        }
      };
      commentBtn.addEventListener('click', handleAddComment);
      commentInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleAddComment();
      });
    }

    // Merge PR
    const mergeBtn = this.container.querySelector('#btn-merge-pr');
    if (mergeBtn) {
      mergeBtn.addEventListener('click', () => {
        appStore.mergePR(pr.id);
        window.dispatchEvent(new CustomEvent('show-toast', { detail: { message: `PR #${pr.number} merged successfully!`, type: 'success' } }));
      });
    }
  }
}

