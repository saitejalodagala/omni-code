/* ==========================================================================
   OmniCode Reactive State Management Engine
   ========================================================================== */

import { SEED_REPOSITORIES, SEED_PULL_REQUESTS, SEED_LIVING_DOCS, SEED_ISSUES, TEAM_MEMBERS } from './initial-data.js';

const STORAGE_KEY = 'OmniCode_STATE_V1';

class StateManager {
  constructor() {
    this.listeners = new Set();
    this.state = this.loadInitialState();
  }

  loadInitialState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn("Could not load stored state, falling back to seed data.", e);
    }

    return {
      activeView: 'code', // 'code' | 'prs' | 'docs' | 'issues'
      activeRepoId: 'repo-cloudsync',
      activeBranch: 'main',
      activeFilePath: 'src/core/consensus.rs',
      openFileTabs: ['src/core/consensus.rs', 'src/server/auth.service.ts'],
      selectedPRId: 'pr-104',
      selectedDocId: 'doc-rfc-01',
      selectedIssueId: 'issue-1',
      diffViewMode: 'split', // 'split' | 'unified'
      sidebarCollapsed: false,
      aiSidecarCollapsed: false,
      aiChatMode: 'agent', // 'agent' | 'review' | 'refactor' | 'tests' | 'security'
      repositories: SEED_REPOSITORIES,
      pullRequests: SEED_PULL_REQUESTS,
      livingDocs: SEED_LIVING_DOCS,
      issues: SEED_ISSUES,
      teamMembers: TEAM_MEMBERS,
      aiChatMessages: [
        {
          id: "m-welcome",
          sender: "assistant",
          timestamp: "Just now",
          text: "👋 Welcome to **OmniCode**! I'm your contextual AI engineering assistant. You can mention `@file`, `@docs`, or select code to explain, refactor, generate unit tests, or review PRs.",
          contextPills: ["@repo:cloudsync-distributed-engine"]
        }
      ]
    };
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.error("Failed to save state to localStorage", e);
    }
  }

  getState() {
    return this.state;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify(changeContext = 'general') {
    this.save();
    for (const listener of this.listeners) {
      try {
        listener(this.state, changeContext);
      } catch (err) {
        console.error("Error in state subscriber listener:", err);
      }
    }
  }

  // Getters
  getCurrentRepo() {
    return this.state.repositories.find(r => r.id === this.state.activeRepoId) || this.state.repositories[0];
  }

  getCurrentFile() {
    const repo = this.getCurrentRepo();
    if (!repo || !repo.files) return null;
    return repo.files[this.state.activeFilePath] || null;
  }

  // View Actions
  setActiveView(viewName) {
    if (['code', 'prs', 'docs', 'issues'].includes(viewName)) {
      this.state.activeView = viewName;
      this.notify('view');
    }
  }

  setCurrentRepo(repoId) {
    const repo = this.state.repositories.find(r => r.id === repoId);
    if (repo) {
      this.state.activeRepoId = repoId;
      this.state.activeBranch = repo.defaultBranch || 'main';
      const fileKeys = Object.keys(repo.files);
      if (fileKeys.length > 0) {
        this.state.activeFilePath = fileKeys[0];
        this.state.openFileTabs = [fileKeys[0]];
      }
      this.notify('repo');
    }
  }

  setCurrentBranch(branchName) {
    this.state.activeBranch = branchName;
    this.notify('branch');
  }

  selectFile(filePath) {
    this.state.activeFilePath = filePath;
    if (!this.state.openFileTabs.includes(filePath)) {
      this.state.openFileTabs.push(filePath);
    }
    this.notify('file');
  }

  closeTab(filePath) {
    this.state.openFileTabs = this.state.openFileTabs.filter(f => f !== filePath);
    if (this.state.activeFilePath === filePath) {
      this.state.activeFilePath = this.state.openFileTabs[0] || '';
    }
    this.notify('tab');
  }

  updateFileContent(filePath, newContent) {
    const repo = this.getCurrentRepo();
    if (repo && repo.files && repo.files[filePath]) {
      repo.files[filePath].content = newContent;
      this.notify('code-edit');
    }
  }

  createFile(filePath, initialContent = '', language = 'typescript') {
    const repo = this.getCurrentRepo();
    if (repo && repo.files) {
      repo.files[filePath] = {
        language,
        content: initialContent
      };
      this.selectFile(filePath);
    }
  }

  deleteFile(filePath) {
    const repo = this.getCurrentRepo();
    if (repo && repo.files && repo.files[filePath]) {
      delete repo.files[filePath];
      this.closeTab(filePath);
    }
  }

  // Repository Ingestion (Upload file, folder, or zip)
  ingestUploadedRepo(repoName, filesMap) {
    const newRepoId = `repo-${Date.now()}`;
    const newRepo = {
      id: newRepoId,
      name: repoName,
      description: "Imported repository workspace",
      stars: 1,
      forks: 0,
      defaultBranch: "main",
      branches: ["main"],
      files: filesMap
    };
    this.state.repositories.unshift(newRepo);
    this.setCurrentRepo(newRepoId);
  }

  // PR Actions
  selectPR(prId) {
    this.state.selectedPRId = prId;
    this.notify('pr-select');
  }

  setDiffViewMode(mode) {
    this.state.diffViewMode = mode; // 'split' | 'unified'
    this.notify('diff-mode');
  }

  addPRComment(prId, commentText, author = "Alex Rivera") {
    const pr = this.state.pullRequests.find(p => p.id === prId);
    if (pr) {
      if (!pr.comments) pr.comments = [];
      pr.comments.push({
        id: `c-${Date.now()}`,
        author,
        authorAvatar: "AR",
        authorColor: "#38bdf8",
        time: "Just now",
        text: commentText
      });
      this.notify('pr-comment');
    }
  }

  mergePR(prId) {
    const pr = this.state.pullRequests.find(p => p.id === prId);
    if (pr) {
      pr.status = 'merged';
      this.notify('pr-merge');
    }
  }

  // Living Docs Actions
  selectDoc(docId) {
    this.state.selectedDocId = docId;
    this.notify('doc-select');
  }

  updateDocTitle(docId, newTitle) {
    const doc = this.state.livingDocs.find(d => d.id === docId);
    if (doc) {
      doc.title = newTitle;
      this.notify('doc-edit');
    }
  }

  addDocBlock(docId, blockType, content = '') {
    const doc = this.state.livingDocs.find(d => d.id === docId);
    if (doc) {
      doc.blocks.push({
        id: `b-${Date.now()}`,
        type: blockType,
        content: content,
        checked: false
      });
      this.notify('doc-edit');
    }
  }

  resolveDocStale(docId) {
    const doc = this.state.livingDocs.find(d => d.id === docId);
    if (doc) {
      doc.isStale = false;
      doc.updatedAt = "Just now (Synced via AI)";
      this.notify('doc-sync');
    }
  }

  createNewDoc(title = "Untitled Document", category = "Engineering RFC") {
    const newDoc = {
      id: `doc-${Date.now()}`,
      repoId: this.state.activeRepoId,
      title,
      icon: "📄",
      category,
      updatedAt: "Just now",
      isStale: false,
      blocks: [
        { id: `b-${Date.now()}-1`, type: "h1", content: title },
        { id: `b-${Date.now()}-2`, type: "paragraph", content: "Start typing or type `/` to insert code blocks, tables, callouts, or auto-generate docs." }
      ]
    };
    this.state.livingDocs.unshift(newDoc);
    this.selectDoc(newDoc.id);
  }

  // Issue Actions
  selectIssue(issueId) {
    this.state.selectedIssueId = issueId;
    this.notify('issue-select');
  }

  updateIssueStatus(issueId, newStatus) {
    const issue = this.state.issues.find(i => i.id === issueId);
    if (issue) {
      issue.status = newStatus;
      this.notify('issue-status');
    }
  }

  createIssue(title, description, priority = "P1 - High", labels = ["bug"]) {
    const newIssue = {
      id: `issue-${Date.now()}`,
      repoId: this.state.activeRepoId,
      number: this.state.issues.length + 1,
      title,
      description,
      status: "backlog",
      priority,
      labels,
      assignee: "Alex Rivera",
      assigneeAvatar: "AR",
      createdAt: "Just now",
      aiTriage: {
        diagnosis: "Automated AI Analysis pending review.",
        targetFile: this.state.activeFilePath || "src/index.ts",
        proposedFix: "Run AI Triage to generate exact diff.",
        autoBranch: `fix/issue-${this.state.issues.length + 1}`
      }
    };
    this.state.issues.unshift(newIssue);
    this.notify('issue-create');
  }

  // AI Assistant Actions
  toggleAiSidecar() {
    this.state.aiSidecarCollapsed = !this.state.aiSidecarCollapsed;
    this.notify('layout');
  }

  toggleSidebar() {
    this.state.sidebarCollapsed = !this.state.sidebarCollapsed;
    this.notify('layout');
  }

  setAiChatMode(mode) {
    this.state.aiChatMode = mode;
    this.notify('ai-mode');
  }

  addAiMessage(sender, text, contextPills = [], diffProposal = null) {
    const msg = {
      id: `m-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      sender,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      text,
      contextPills,
      diffProposal
    };
    this.state.aiChatMessages.push(msg);
    this.notify('ai-chat');
    return msg;
  }

  applyAiDiff(targetFile, replacementContent) {
    this.updateFileContent(targetFile, replacementContent);
    this.selectFile(targetFile);
    this.notify('diff-applied');
  }

  resetToDefaults() {
    localStorage.removeItem(STORAGE_KEY);
    this.state = this.loadInitialState();
    this.notify('reset');
  }
}

export const appStore = new StateManager();

