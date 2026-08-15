/* ==========================================================================
   OmniCode Global Header Component
   Brand, Workspace/Repo Switcher, View Tabs, Search, Team Presence, AI Toggle
   ========================================================================== */

import { appStore } from '../store/state-manager.js';

export class GlobalHeader {
  constructor(container) {
    this.container = container;
    this.init();
  }

  init() {
    this.render();
    appStore.subscribe((state, changeContext) => {
      if (['repo', 'branch', 'view', 'layout'].includes(changeContext) || changeContext === 'general') {
        this.render();
      }
    });
  }

  render() {
    const state = appStore.getState();
    const currentRepo = appStore.getCurrentRepo();
    const repos = state.repositories;
    const branches = currentRepo?.branches || ['main'];
    const openPRCount = state.pullRequests.filter(p => p.status === 'open').length;
    const openIssueCount = state.issues.filter(i => i.status !== 'done').length;
    const staleDocsCount = state.livingDocs.filter(d => d.isStale).length;

    this.container.innerHTML = `
      <header class="global-header">
        <!-- Left Section: Brand & Repo/Branch Switchers -->
        <div class="header-left">
          <div class="brand-badge" id="brand-home-btn" title="OmniCode Home">
            <div class="brand-logo-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="m18 16 4-4-4-4"></path>
                <path d="m6 8-4 4 4 4"></path>
                <path d="m14.5 4-5 16"></path>
              </svg>
            </div>
            <span>OmniCode</span>
          </div>

          <div style="height: 18px; width: 1px; background: var(--border-subtle);"></div>

          <!-- Repo Dropdown -->
          <div style="position: relative;">
            <button class="repo-selector-btn" id="repo-dropdown-btn">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"></path>
                <path d="M6 6h10"></path>
                <path d="M6 10h10"></path>
              </svg>
              <span>${currentRepo?.name || 'Select Repo'}</span>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"></path></svg>
            </button>
            <div class="repo-dropdown-menu" id="repo-dropdown-menu" style="display:none; position:absolute; top:calc(100% + 4px); left:0; background:var(--bg-panel); border:1px solid var(--border-default); border-radius:var(--radius-md); box-shadow:var(--shadow-xl); width:260px; z-index:100; padding:6px;">
              <div style="padding:6px 8px; font-size:11px; color:var(--text-muted); font-weight:600; text-transform:uppercase;">Select Repository</div>
              ${repos.map(r => `
                <div class="repo-item-option" data-repoid="${r.id}" style="padding:6px 10px; font-size:12px; border-radius:var(--radius-xs); cursor:pointer; display:flex; align-items:center; justify-content:space-between; ${r.id === state.activeRepoId ? 'background:var(--accent-primary-subtle); color:var(--accent-primary); font-weight:600;' : ''}">
                  <span>${r.name}</span>
                  <span style="font-size:10px; color:var(--text-muted); font-family:var(--font-mono);">⭐ ${r.stars}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Branch Dropdown -->
          <div style="position: relative;">
            <button class="branch-selector-btn" id="branch-dropdown-btn">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="6" y1="3" x2="6" y2="15"></line>
                <circle cx="18" cy="6" r="3"></circle>
                <circle cx="6" cy="18" r="3"></circle>
                <path d="M18 9a9 9 0 0 1-9 9"></path>
              </svg>
              <span>${state.activeBranch || 'main'}</span>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"></path></svg>
            </button>
            <div class="branch-dropdown-menu" id="branch-dropdown-menu" style="display:none; position:absolute; top:calc(100% + 4px); left:0; background:var(--bg-panel); border:1px solid var(--border-default); border-radius:var(--radius-md); box-shadow:var(--shadow-xl); width:200px; z-index:100; padding:6px;">
              <div style="padding:6px 8px; font-size:11px; color:var(--text-muted); font-weight:600; text-transform:uppercase;">Branches</div>
              ${branches.map(b => `
                <div class="branch-item-option" data-branch="${b}" style="padding:6px 10px; font-size:12px; border-radius:var(--radius-xs); cursor:pointer; ${b === state.activeBranch ? 'background:var(--accent-primary-subtle); color:var(--accent-primary); font-weight:600;' : ''}">
                  ${b}
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Center Section: 4 Unified Platform Navigation Tabs -->
        <div class="header-center">
          <div class="view-tabs">
            <button class="view-tab-btn ${state.activeView === 'code' ? 'active' : ''}" data-view="code">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>
              <span>Code</span>
            </button>

            <button class="view-tab-btn ${state.activeView === 'prs' ? 'active' : ''}" data-view="prs">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="18" r="3"></circle><circle cx="6" cy="6" r="3"></circle><path d="M13 6h3a2 2 0 0 1 2 2v7"></path><line x1="6" y1="9" x2="6" y2="21"></line></svg>
              <span>Pull Requests</span>
              ${openPRCount > 0 ? `<span class="tab-badge">${openPRCount}</span>` : ''}
            </button>

            <button class="view-tab-btn ${state.activeView === 'docs' ? 'active' : ''}" data-view="docs">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
              <span>Living Docs</span>
              ${staleDocsCount > 0 ? `<span class="tab-badge" style="background:var(--color-warning); color:var(--text-inverse);" title="${staleDocsCount} stale doc sync available">⚠️ ${staleDocsCount}</span>` : ''}
            </button>

            <button class="view-tab-btn ${state.activeView === 'issues' ? 'active' : ''}" data-view="issues">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
              <span>Issues</span>
              ${openIssueCount > 0 ? `<span class="tab-badge">${openIssueCount}</span>` : ''}
            </button>
          </div>
        </div>

        <!-- Right Section: Semantic Search, Presence Stack & Cursor AI Button -->
        <div class="header-right">
          <!-- Omni Search Button -->
          <button class="global-search-trigger" id="search-trigger-btn" title="Semantic Code & Docs Search (Ctrl+K)">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <span>Search code semantically...</span>
            <span class="kbd-shortcut">Ctrl+K</span>
          </button>

          <!-- Teammate Live Presence -->
          <div class="team-presence-stack" title="Active Teammates in Workspace">
            ${state.teamMembers.map(m => `
              <div class="presence-avatar" style="background:${m.color};" title="${m.name} • ${m.role}\nActive on: ${m.activeFile}">
                ${m.avatar}
                <div class="presence-status-dot" style="background:${m.status === 'online' ? 'var(--color-success)' : 'var(--color-warning)'}"></div>
              </div>
            `).join('')}
          </div>

          <!-- AI Assistant Toggle Button -->
          <button class="ai-toggle-btn" id="header-ai-toggle-btn" title="Toggle Cursor AI Assistant (Ctrl+J)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4"></path><path d="M12 18v4"></path><path d="M4.93 4.93l2.83 2.83"></path><path d="M16.24 16.24l2.83 2.83"></path><path d="M2 12h4"></path><path d="M18 12h4"></path><path d="M4.93 19.07l2.83-2.83"></path><path d="M16.24 7.76l2.83-2.83"></path></svg>
            <span>Cursor AI</span>
          </button>
        </div>
      </header>
    `;

    this.attachEvents();
  }

  attachEvents() {
    // View Tab Navigation
    this.container.querySelectorAll('.view-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        appStore.setActiveView(view);
      });
    });

    // Repo Dropdown Toggle
    const repoBtn = this.container.querySelector('#repo-dropdown-btn');
    const repoMenu = this.container.querySelector('#repo-dropdown-menu');
    if (repoBtn && repoMenu) {
      repoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        repoMenu.style.display = repoMenu.style.display === 'none' ? 'block' : 'none';
      });

      repoMenu.querySelectorAll('.repo-item-option').forEach(opt => {
        opt.addEventListener('click', () => {
          const repoId = opt.dataset.repoid;
          appStore.setCurrentRepo(repoId);
          repoMenu.style.display = 'none';
        });
      });
    }

    // Branch Dropdown Toggle
    const branchBtn = this.container.querySelector('#branch-dropdown-btn');
    const branchMenu = this.container.querySelector('#branch-dropdown-menu');
    if (branchBtn && branchMenu) {
      branchBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        branchMenu.style.display = branchMenu.style.display === 'none' ? 'block' : 'none';
      });

      branchMenu.querySelectorAll('.branch-item-option').forEach(opt => {
        opt.addEventListener('click', () => {
          const branch = opt.dataset.branch;
          appStore.setCurrentBranch(branch);
          branchMenu.style.display = 'none';
        });
      });
    }

    // Global Search trigger
    const searchBtn = this.container.querySelector('#search-trigger-btn');
    if (searchBtn) {
      searchBtn.addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('open-semantic-search'));
      });
    }

    // AI Sidecar toggle
    const aiToggleBtn = this.container.querySelector('#header-ai-toggle-btn');
    if (aiToggleBtn) {
      aiToggleBtn.addEventListener('click', () => {
        appStore.toggleAiSidecar();
      });
    }

    // Close open menus on outside click
    document.addEventListener('click', () => {
      if (repoMenu) repoMenu.style.display = 'none';
      if (branchMenu) branchMenu.style.display = 'none';
    });
  }
}

