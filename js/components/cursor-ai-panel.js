/* ==========================================================================
   OmniCode Cursor AI Sidecar & Contextual Assistant Component
   Context grounding (@file, @docs), Streaming tokens, and 1-Click Diff Applicator
   ========================================================================== */

import { appStore } from '../store/state-manager.js';
import { AIEngine } from '../utils/ai-engine.js';
import { highlightCode } from '../utils/syntax-highlighter.js';

export class CursorAIPanel {
  constructor(container) {
    this.container = container;
    this.isStreaming = false;
    this.init();
  }

  init() {
    this.render();
    appStore.subscribe((state, changeContext) => {
      if (['ai-chat', 'ai-mode', 'layout', 'diff-applied'].includes(changeContext) || changeContext === 'general') {
        this.render();
      }
    });

    // Global listener to send prompt from outside (e.g. Code Editor selection toolbar, Issue tracker)
    window.addEventListener('send-ai-prompt', (e) => {
      const { prompt, mode } = e.detail || {};
      if (mode) appStore.setAiChatMode(mode);
      if (prompt) {
        if (appStore.getState().aiSidecarCollapsed) {
          appStore.toggleAiSidecar();
        }
        this.handleUserPrompt(prompt);
      }
    });
  }

  render() {
    const state = appStore.getState();
    const currentRepo = appStore.getCurrentRepo();
    const messages = state.aiChatMessages || [];
    const activeMode = state.aiChatMode || 'agent';
    const files = Object.keys(currentRepo?.files || {});

    this.container.innerHTML = `
      <div class="ai-sidecar-container">
        <!-- Sidecar Header -->
        <div class="ai-sidecar-header">
          <div class="ai-header-brand">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
            <span>Cursor AI Assistant</span>
          </div>
          <div style="display:flex; align-items:center; gap:4px;">
            <button class="btn-icon" id="btn-clear-chat" title="Clear Chat History">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
            <button class="btn-icon" id="btn-close-sidecar" title="Close AI Sidecar (Ctrl+J)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
        </div>

        <!-- Mode Selector Pills -->
        <div class="ai-mode-selector">
          <div class="ai-mode-badge ${activeMode === 'agent' ? 'active' : ''}" data-mode="agent">Agent</div>
          <div class="ai-mode-badge ${activeMode === 'explain' ? 'active' : ''}" data-mode="explain">Explain</div>
          <div class="ai-mode-badge ${activeMode === 'refactor' ? 'active' : ''}" data-mode="refactor">Refactor</div>
          <div class="ai-mode-badge ${activeMode === 'tests' ? 'active' : ''}" data-mode="tests">Tests</div>
          <div class="ai-mode-badge ${activeMode === 'security' ? 'active' : ''}" data-mode="security">Security</div>
        </div>

        <!-- Messages Flow -->
        <div class="ai-messages-scroll" id="ai-messages-container">
          ${messages.map(msg => this.renderMessage(msg)).join('')}
          <div id="ai-streaming-anchor"></div>
        </div>

        <!-- Input Composer -->
        <div class="ai-input-composer">
          <!-- Mention Context Dropdown -->
          <div class="context-mention-menu" id="mention-menu" style="display:none;">
            <div style="padding:4px 6px; font-size:10px; text-transform:uppercase; color:var(--text-muted); font-weight:700;">Reference Files in Workspace</div>
            ${files.map(f => `
              <div class="mention-item" data-mentionfile="${f}">
                <span style="font-family:var(--font-mono); font-size:11px;">@file:${f}</span>
              </div>
            `).join('')}
          </div>

          <div class="ai-input-box">
            <textarea class="ai-textarea" id="ai-chat-input" placeholder="Ask AI about code, type @ to mention files..."></textarea>
            <div class="ai-input-actions">
              <div class="context-mention-btn" id="btn-trigger-mention" title="Insert file or doc reference">
                <span>@ Mention File</span>
              </div>
              <button class="btn btn-ai" id="btn-send-ai-chat" style="padding:4px 12px; font-size:12px;" ${this.isStreaming ? 'disabled' : ''}>
                <span>Send</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.attachEvents();
    this.scrollToBottom();
  }

  renderMessage(msg) {
    const isUser = msg.sender === 'user';
    const textFormatted = (msg.text || '')
      .replace(/### (.*?)\n/g, '<h4 style="color:var(--text-main); font-size:13px; margin:8px 0 4px;">$1</h4>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code style="font-family:var(--font-mono); background:var(--bg-panel-secondary); padding:1px 4px; border-radius:3px; color:var(--accent-primary);">$1</code>')
      .replace(/\n/g, '<br/>');

    return `
      <div class="chat-message ${isUser ? 'user' : 'assistant'}">
        <div class="message-bubble">
          ${(msg.contextPills || []).map(p => `<span class="context-tag-pill">${p}</span>`).join('')}
          <div>${textFormatted}</div>

          <!-- Code Diff Proposal Box -->
          ${msg.diffProposal ? `
            <div class="ai-diff-proposal-card">
              <div class="ai-diff-header">
                <span>Diff Proposal: <strong>${msg.diffProposal.targetFile}</strong></span>
                <button class="ai-apply-diff-btn" data-targetfile="${msg.diffProposal.targetFile}" data-diffcode="${encodeURIComponent(msg.diffProposal.code)}">
                  ✓ Apply Fix to File
                </button>
              </div>
              <pre style="margin:0; padding:10px; max-height:180px; overflow-y:auto; font-family:var(--font-mono); font-size:11px; background:var(--bg-code-editor);"><code>${highlightCode(msg.diffProposal.code, 'rust')}</code></pre>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  attachEvents() {
    // Mode toggles
    this.container.querySelectorAll('.ai-mode-badge').forEach(badge => {
      badge.addEventListener('click', () => {
        const mode = badge.dataset.mode;
        appStore.setAiChatMode(mode);
      });
    });

    // Close sidecar
    const closeBtn = this.container.querySelector('#btn-close-sidecar');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        appStore.toggleAiSidecar();
      });
    }

    // Clear chat
    const clearBtn = this.container.querySelector('#btn-clear-chat');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        appStore.getState().aiChatMessages = [];
        appStore.notify('ai-chat');
      });
    }

    // Input & Send button
    const chatInput = this.container.querySelector('#ai-chat-input');
    const sendBtn = this.container.querySelector('#btn-send-ai-chat');

    const doSend = () => {
      const text = chatInput.value.trim();
      if (text && !this.isStreaming) {
        chatInput.value = "";
        this.handleUserPrompt(text);
      }
    };

    if (sendBtn) sendBtn.addEventListener('click', doSend);
    if (chatInput) {
      chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          doSend();
        }
      });
    }

    // Mention menu trigger
    const mentionBtn = this.container.querySelector('#btn-trigger-mention');
    const mentionMenu = this.container.querySelector('#mention-menu');
    if (mentionBtn && mentionMenu) {
      mentionBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        mentionMenu.style.display = mentionMenu.style.display === 'none' ? 'block' : 'none';
      });

      mentionMenu.querySelectorAll('.mention-item').forEach(item => {
        item.addEventListener('click', () => {
          const fileRef = item.dataset.mentionfile;
          chatInput.value += ` @file:${fileRef} `;
          chatInput.focus();
          mentionMenu.style.display = 'none';
        });
      });
    }

    // Apply Diff Button
    this.container.querySelectorAll('.ai-apply-diff-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetFile = btn.dataset.targetfile;
        const code = decodeURIComponent(btn.dataset.diffcode);
        appStore.applyAiDiff(targetFile, code);
        window.dispatchEvent(new CustomEvent('show-toast', { detail: { message: `AI diff applied to ${targetFile}!`, type: 'success' } }));
      });
    });

    document.addEventListener('click', () => {
      if (mentionMenu) mentionMenu.style.display = 'none';
    });
  }

  async handleUserPrompt(promptText) {
    this.isStreaming = true;
    const state = appStore.getState();
    const currentFile = appStore.getCurrentFile();
    const currentRepo = appStore.getCurrentRepo();

    // Add user message to store
    appStore.addAiMessage('user', promptText, [`@file:${state.activeFilePath}`]);

    // Create placeholder assistant message
    const assistantMsg = appStore.addAiMessage('assistant', 'Thinking...');
    this.render();

    const context = {
      activeFilePath: state.activeFilePath,
      activeFileContent: currentFile?.content || '',
      activeRepoName: currentRepo?.name || '',
      aiChatMode: state.aiChatMode
    };

    await AIEngine.generateChatResponse(
      promptText,
      context,
      (streamingText) => {
        assistantMsg.text = streamingText;
        this.render();
      },
      (finalText, diffProposal) => {
        assistantMsg.text = finalText;
        assistantMsg.diffProposal = diffProposal;
        this.isStreaming = false;
        appStore.save();
        this.render();
      }
    );
  }

  scrollToBottom() {
    const container = this.container.querySelector('#ai-messages-container');
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }
}

