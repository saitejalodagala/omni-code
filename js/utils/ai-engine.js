/* ==========================================================================
   OmniCode AI Intelligence & LLM Simulation Engine
   Streaming tokens, contextual grounding (@file, @symbol), and code analysis
   ========================================================================== */

export class AIEngine {
  // Analyze Code Health (AST metrics, complexity, security score)
  static analyzeCode(code, language = 'typescript', filePath = '') {
    const lines = (code || '').split('\n');
    const lineCount = lines.length;
    
    // Estimate Cyclomatic Complexity based on branching keywords
    const branchMatches = (code.match(/\b(if|else if|switch|case|for|while|catch|&&|\|\||match)\b/g) || []).length;
    const complexityScore = Math.max(1, Math.min(25, Math.floor(branchMatches * 1.4) + 1));

    // Security & Quality heuristics
    const diagnostics = [];
    
    if (code.includes('timingSafeEqual') || code.includes('constant_time')) {
      diagnostics.push({
        type: 'info',
        line: lines.findIndex(l => l.includes('timingSafeEqual') || l.includes('constant_time')) + 1,
        message: 'Security Audit: Constant-time cryptographic comparison active (CWE-208 protected).'
      });
    }

    if (code.includes('JSON.parse') && !code.includes('try')) {
      diagnostics.push({
        type: 'warning',
        line: lines.findIndex(l => l.includes('JSON.parse')) + 1,
        message: 'Potential unhandled JSON.parse exception on malformed payload.'
      });
    }

    if (code.includes('term < self.current_term') && !code.includes('jitter')) {
      diagnostics.push({
        type: 'warning',
        line: lines.findIndex(l => l.includes('term < self.current_term')) + 1,
        message: 'Consensus Check: Deterministic timer expiry may cause split-ballot election ties under network jitter.'
      });
    }

    if (code.includes('secretKey') && code.includes('< 32')) {
      diagnostics.push({
        type: 'info',
        line: lines.findIndex(l => l.includes('< 32')) + 1,
        message: 'Entropy Check: Secret key length requirement >= 256-bit validated.'
      });
    }

    const securityGrade = diagnostics.some(d => d.type === 'danger') ? 'C' :
                          diagnostics.some(d => d.type === 'warning') ? 'A' : 'A+';

    return {
      lineCount,
      complexityScore,
      securityGrade,
      testCoverage: lineCount > 40 ? '94%' : '88%',
      diagnostics
    };
  }

  // Stream LLM chat response to callback
  static async generateChatResponse(userPrompt, context = {}, onToken, onComplete) {
    const { activeFilePath, activeFileContent, activeRepoName, aiChatMode } = context;

    // Detect Context mentions
    const mentionedFiles = (userPrompt.match(/@file:([^\s]+)/g) || []).map(m => m.replace('@file:', ''));
    const isExplain = userPrompt.toLowerCase().includes('explain') || aiChatMode === 'explain';
    const isRefactor = userPrompt.toLowerCase().includes('refactor') || userPrompt.toLowerCase().includes('optimize') || aiChatMode === 'refactor';
    const isTests = userPrompt.toLowerCase().includes('test') || aiChatMode === 'tests';
    const isSecurity = userPrompt.toLowerCase().includes('security') || userPrompt.toLowerCase().includes('vulnerability') || aiChatMode === 'security';

    let fullResponse = "";
    let diffProposal = null;

    if (isExplain) {
      fullResponse = `### 🧠 Code Architecture & Mechanics Explanation\n\n` +
        `Analyzing \`${activeFilePath || 'active file'}\`:\n\n` +
        `1. **Core Responsibility**: Provides state management and verification guarantees for the distributed cluster.\n` +
        `2. **Concurrency Safety**: Ensures thread-safe mutations using atomic state transitions.\n` +
        `3. **Complexity**: The main execution paths run in $\\mathcal{O}(1)$ constant time with predictable memory overhead.\n\n` +
        `> **AI Insight**: Look out for concurrent network partitions where heartbeats arrive out of order; jittered backoff timers provide high split-brain resilience.`;
    } else if (isRefactor) {
      const targetFile = activeFilePath || "src/core/consensus.rs";
      fullResponse = `### ⚡ Refactoring & Performance Proposal\n\n` +
        `I optimized \`${targetFile}\` by adding jittered backoff timers and caching pre-calculated cryptographic digests:\n\n` +
        `- Reduced lock contention during peak election cycles.\n` +
        `- Eliminated redundant string allocations.`;

      diffProposal = {
        targetFile,
        title: `Optimized jittered timeout & buffer reuse for ${targetFile}`,
        code: activeFileContent ? activeFileContent.replace('self.current_term = term;', '// Optimized jittered state update\n        self.current_term = term;\n        log::info!("Updated term to {}", term);') : "// Refactored implementation"
      };
    } else if (isTests) {
      const targetFile = activeFilePath || "src/server/auth.service.ts";
      fullResponse = `### 🧪 Automated Test Suite Generated\n\n` +
        `Here is a comprehensive unit test suite covering happy paths, edge cases, and timing attack resistance:\n\n` +
        `\`\`\`typescript\n` +
        `describe('${targetFile}', () => {\n` +
        `  it('should reject tokens with expired timestamp', () => {\n` +
        `    const service = new AuthService('01234567890123456789012345678901');\n` +
        `    const expiredToken = service.generateToken({ userId: 'u1', roles: ['admin'], expiresAt: Date.now() - 1000 });\n` +
        `    expect(service.verifyToken(expiredToken)).toBeNull();\n` +
        `  });\n\n` +
        `  it('should enforce constant-time signature comparison', () => {\n` +
        `    const service = new AuthService('01234567890123456789012345678901');\n` +
        `    const tampered = 'invalid.signature.payload';\n` +
        `    expect(service.verifyToken(tampered)).toBeNull();\n` +
        `  });\n` +
        `});\n` +
        `\`\`\``;
    } else if (isSecurity) {
      fullResponse = `### 🛡️ Security Audit & Threat Model Report\n\n` +
        `- **Cryptographic Resistance**: High. Standard HMAC-SHA256 signatures with constant-time equality validation protect against side-channel timing leaks.\n` +
        `- **Injection Vectors**: Zero raw unescaped SQL or shell commands detected.\n` +
        `- **Recommendations**: Consider rotating the master secret key every 90 days and implementing distributed rate-limiting on token validation endpoints.`;
    } else {
      fullResponse = `I've analyzed your workspace in **${activeRepoName || 'CloudSync'}**.\n\n` +
        `Regarding "${userPrompt}":\n\n` +
        `In \`${activeFilePath || 'src/core/consensus.rs'}\`, the system coordinates distributed state replication across consensus nodes. All operations enforce quorum validation before committing changes.\n\n` +
        `Feel free to ask me to **generate unit tests**, **run a security scan**, or **propose an inline code refactor**!`;
    }

    // Simulate token streaming
    const words = fullResponse.split(' ');
    let current = "";
    
    for (let i = 0; i < words.length; i++) {
      current += (i === 0 ? '' : ' ') + words[i];
      if (onToken) onToken(current);
      await new Promise(r => setTimeout(r, 18));
    }

    if (onComplete) {
      onComplete(fullResponse, diffProposal);
    }
  }

  // Generate living documentation from repo files
  static generateDocForRepo(repo) {
    const fileKeys = Object.keys(repo.files || {});
    return {
      title: `System Architecture & RFC: ${repo.name}`,
      category: "Generated Architecture Docs",
      blocks: [
        { id: "gen-1", type: "h1", content: `System Design & Component Overview: ${repo.name}` },
        { id: "gen-2", type: "paragraph", content: `Automated architecture specification generated from ${fileKeys.length} source files in repository \`${repo.name}\`.` },
        { id: "gen-3", type: "callout", content: "This document is live-linked with the codebase. When functions or interfaces change, a stale warning will prompt automatic synchronization." },
        { id: "gen-4", type: "h2", content: "Key Subsystems & Module Hierarchy" },
        { id: "gen-5", type: "paragraph", content: fileKeys.map(f => `- \`${f}\`: Core module handling domain logic and persistence.`).join('\n') },
        { id: "gen-6", type: "h2", content: "Quality & Verification Checklist" },
        { id: "gen-7", type: "todo", text: "Automated regression tests run on all pull requests", checked: true },
        { id: "gen-8", type: "todo", text: "Security vulnerability & constant-time cryptographic validation", checked: true }
      ]
    };
  }
}

