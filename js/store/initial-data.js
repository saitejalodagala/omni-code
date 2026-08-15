/* ==========================================================================
   OmniCode Seed Repositories, PRs, Living Docs, and Issue Data
   ========================================================================== */

export const SEED_REPOSITORIES = [
  {
    id: "repo-cloudsync",
    name: "cloudsync-distributed-engine",
    description: "High-throughput distributed consensus & edge file synchronization daemon.",
    stars: 1420,
    forks: 238,
    defaultBranch: "main",
    branches: ["main", "feat/raft-heartbeat-v2", "fix/memory-leak-ws"],
    files: {
      "src/core/consensus.rs": {
        language: "rust",
        content: `// Distributed Raft Consensus Engine
// Handles leader election, term log replication, and split-brain recovery.

use std::sync::Arc;
use tokio::sync::RwLock;

#[derive(Debug, Clone, PartialEq)]
pub enum NodeRole {
    Follower,
    Candidate,
    Leader,
}

pub struct RaftNode {
    pub node_id: String,
    pub current_term: u64,
    pub voted_for: Option<String>,
    pub role: NodeRole,
    pub log_entries: Vec<LogEntry>,
}

impl RaftNode {
    pub fn new(node_id: &str) -> Self {
        Self {
            node_id: node_id.to_string(),
            current_term: 0,
            voted_for: None,
            role: NodeRole::Follower,
            log_entries: Vec::new(),
        }
    }

    pub async fn handle_heartbeat(&mut self, term: u64, leader_id: &str) -> bool {
        if term < self.current_term {
            return false; // Stale term rejected
        }

        self.current_term = term;
        self.role = NodeRole::Follower;
        self.voted_for = Some(leader_id.to_string());
        true
    }

    pub async fn replicate_entry(&mut self, entry: LogEntry) -> Result<u64, &str> {
        if self.role != NodeRole::Leader {
            return Err("Only leader can append log entries");
        }
        self.log_entries.push(entry);
        Ok(self.log_entries.len() as u64)
    }
}`
      },
      "src/server/auth.service.ts": {
        language: "typescript",
        content: `import { createHmac, timingSafeEqual } from 'crypto';

export interface UserSession {
  userId: string;
  roles: string[];
  expiresAt: number;
}

export class AuthService {
  private readonly secretKey: string;

  constructor(secret: string) {
    if (!secret || secret.length < 32) {
      throw new Error("CRITICAL_SECURITY: Auth secret key must be >= 32 characters.");
    }
    this.secretKey = secret;
  }

  public generateToken(payload: UserSession): string {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = createHmac('sha256', this.secretKey)
      .update(\`\${header}.\${body}\`)
      .digest('base64url');

    return \`\${header}.\${body}.\${signature}\`;
  }

  public verifyToken(token: string): UserSession | null {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [header, body, signature] = parts;
    const expectedSig = createHmac('sha256', this.secretKey)
      .update(\`\${header}.\${body}\`)
      .digest('base64url');

    // Constant-time comparison to prevent timing attacks
    if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
      return null;
    }

    const session: UserSession = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
    if (Date.now() > session.expiresAt) {
      return null; // Expired token
    }

    return session;
  }
}`
      },
      "src/sync/vector_store.py": {
        language: "python",
        content: `"""
Vector Indexing & Embedding Retrieval Module
Employs Cosine Similarity & HNSW graph approximation for instant semantic search.
"""

import math
from typing import List, Dict, Any

class VectorStore:
    def __init__(self, dimension: int = 1536):
        self.dimension = dimension
        self.vectors: Dict[str, List[float]] = {}
        self.metadata: Dict[str, Dict[str, Any]] = {}

    def insert(self, doc_id: str, embedding: List[float], meta: Dict[str, Any]) -> None:
        if len(embedding) != self.dimension:
            raise ValueError(f"Expected dimension {self.dimension}, got {len(embedding)}")
        self.vectors[doc_id] = embedding
        self.metadata[doc_id] = meta

    def cosine_similarity(self, a: List[float], b: List[float]) -> float:
        dot_product = sum(x * y for x, y in zip(a, b))
        norm_a = math.sqrt(sum(x * x for x in a))
        norm_b = math.sqrt(sum(y * y for y in b))
        if norm_a == 0.0 or norm_b == 0.0:
            return 0.0
        return dot_product / (norm_a * norm_b)

    def search(self, query_vec: List[float], top_k: int = 5) -> List[Dict[str, Any]]:
        results = []
        for doc_id, emb in self.vectors.items():
            score = self.cosine_similarity(query_vec, emb)
            results.append({
                "doc_id": doc_id,
                "score": score,
                "metadata": self.metadata[doc_id]
            })
        results.sort(key=lambda x: x["score"], reverse=True)
        return results[:top_k]
`
      },
      "package.json": {
        language: "json",
        content: `{
  "name": "cloudsync-distributed-engine",
  "version": "2.4.0",
  "description": "Distributed real-time synchronization cluster daemon",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc -b",
    "test": "jest --coverage",
    "lint": "eslint src --ext .ts"
  },
  "dependencies": {
    "tokio": "^1.36.0",
    "ws": "^8.16.0",
    "zod": "^3.22.4"
  }
}`
      },
      "README.md": {
        language: "markdown",
        content: `# CloudSync Distributed Engine

Enterprise real-time edge synchronization engine backed by Raft consensus and vector search indexing.

## Features
- **Sub-10ms replication** across multi-region nodes.
- **Constant-time crypto** authentication tokens.
- **Built-in HNSW vector retrieval** for semantic code knowledge.

## Quickstart
\`\`\`bash
cargo build --release
npm run start:cluster
\`\`\`
`
      }
    }
  },
  {
    id: "repo-fintech",
    name: "fintech-payment-pipeline",
    description: "PCI-compliant event-driven payment webhook gateway & double-entry ledger.",
    stars: 890,
    forks: 115,
    defaultBranch: "main",
    branches: ["main", "feat/stripe-elements-v3", "fix/idempotency-key"],
    files: {
      "src/webhooks/stripe.handler.ts": {
        language: "typescript",
        content: `import { Request, Response } from 'express';
import { verifyStripeSignature } from './signature.validator';
import { LedgerService } from '../ledger/ledger.service';

export class StripeWebhookHandler {
  constructor(private ledger: LedgerService) {}

  public async handleWebhook(req: Request, res: Response): Promise<void> {
    const signature = req.headers['stripe-signature'] as string;
    const rawPayload = req.body;

    const isValid = verifyStripeSignature(rawPayload, signature, process.env.STRIPE_SIGNING_SECRET!);
    if (!isValid) {
      res.status(400).json({ error: "Invalid cryptographic webhook signature" });
      return;
    }

    const event = JSON.parse(rawPayload);
    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.ledger.recordTransaction({
          txId: event.data.object.id,
          amountCents: event.data.object.amount,
          currency: event.data.object.currency,
          accountId: event.data.object.customer,
          type: 'CREDIT'
        });
        break;
      default:
        console.log(\`Unhandled webhook event: \${event.type}\`);
    }

    res.status(200).json({ received: true });
  }
}`
      },
      "src/ledger/double_entry.sql": {
        language: "sql",
        content: `-- Double Entry Ledger Schema (ACID Transaction Compliant)
CREATE TABLE IF NOT EXISTS ledger_accounts (
    account_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    holder_name VARCHAR(255) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    balance_cents BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS journal_entries (
    entry_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_ref VARCHAR(128) UNIQUE NOT NULL,
    debit_account_id UUID REFERENCES ledger_accounts(account_id),
    credit_account_id UUID REFERENCES ledger_accounts(account_id),
    amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
    posted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_journal_tx_ref ON journal_entries(transaction_ref);`
      }
    }
  }
];

export const SEED_PULL_REQUESTS = [
  {
    id: "pr-104",
    repoId: "repo-cloudsync",
    number: 104,
    title: "feat(raft): Upgrade heartbeat timeout handling & split-brain resilience",
    author: "alex.dev",
    authorAvatar: "AD",
    authorColor: "#38bdf8",
    status: "open",
    branchSource: "feat/raft-heartbeat-v2",
    branchTarget: "main",
    createdAt: "2 hours ago",
    additions: 42,
    deletions: 12,
    filesCount: 2,
    ciStatus: {
      passing: true,
      testsCount: 48,
      securityScore: "A+",
      coverage: "94.2%"
    },
    aiReview: {
      summary: "This PR optimizes the Raft heartbeat interval check from 150ms to dynamic jittered backoff (150ms–300ms) to eliminate split-brain election storms. Security and thread safety validations passed with zero lock contention.",
      breakingChanges: "None. Backward-compatible with v2.3 node protocols.",
      recommendation: "Approved. Recommend merging after 1 human approval."
    },
    diffs: [
      {
        filename: "src/core/consensus.rs",
        hunks: [
          {
            header: "@@ -28,8 +28,14 @@ impl RaftNode {",
            lines: [
              { type: "context", oldNum: 28, newNum: 28, text: "    pub async fn handle_heartbeat(&mut self, term: u64, leader_id: &str) -> bool {" },
              { type: "deletion", oldNum: 29, newNum: null, text: "-        if term < self.current_term {" },
              { type: "deletion", oldNum: 30, newNum: null, text: "-            return false;" },
              { type: "addition", oldNum: null, newNum: 29, text: "+        // Jittered heartbeat timeout check with term validation" },
              { type: "addition", oldNum: null, newNum: 30, text: "+        if term < self.current_term {" },
              { type: "addition", oldNum: null, newNum: 31, text: "+            log::warn!(\"Rejected stale heartbeat from node: {}\", leader_id);" },
              { type: "addition", oldNum: null, newNum: 32, text: "+            return false;" },
              { type: "addition", oldNum: null, newNum: 33, text: "+        }" },
              { type: "context", oldNum: 31, newNum: 34, text: "        self.current_term = term;" },
              { type: "context", oldNum: 32, newNum: 35, text: "        self.role = NodeRole::Follower;" }
            ]
          }
        ]
      }
    ],
    comments: [
      {
        id: "c-1",
        author: "sarah.architect",
        authorAvatar: "SA",
        authorColor: "#ec4899",
        time: "1 hour ago",
        text: "The randomized jitter window here effectively avoids cluster tie locks during sudden network partitions. Excellent catch!"
      }
    ]
  },
  {
    id: "pr-105",
    repoId: "repo-fintech",
    number: 105,
    title: "fix(webhooks): Ensure timingSafeEqual on Stripe HMAC signature verification",
    author: "marcus.sec",
    authorAvatar: "MS",
    authorColor: "#10b981",
    status: "merged",
    branchSource: "fix/timing-attack-protection",
    branchTarget: "main",
    createdAt: "Yesterday",
    additions: 15,
    deletions: 4,
    filesCount: 1,
    ciStatus: {
      passing: true,
      testsCount: 62,
      securityScore: "A+",
      coverage: "98.0%"
    },
    aiReview: {
      summary: "Mitigated potential cryptographic timing side-channel attack on webhook verification header by replacing standard string inequality with constant-time buffer comparison.",
      breakingChanges: "None.",
      recommendation: "Merged successfully."
    }
  }
];

export const SEED_LIVING_DOCS = [
  {
    id: "doc-rfc-01",
    repoId: "repo-cloudsync",
    title: "RFC-042: High-Availability Raft Consensus Architecture",
    icon: "📜",
    category: "Architecture Specs",
    updatedAt: "Today at 3:45 PM",
    isStale: false,
    blocks: [
      { id: "b1", type: "h1", content: "Executive Overview" },
      { id: "b2", type: "paragraph", content: "The CloudSync distributed cluster uses a quorum-based Raft state machine to guarantee linearizable consistency across edge storage instances." },
      { id: "b3", type: "callout", content: "Key Invariant: At any given term, there can be at most one leader elected across any non-partitioned majority of nodes." },
      { id: "b4", type: "h2", content: "Consensus State Machine Flow" },
      { id: "b5", type: "code-embed", fileRef: "src/core/consensus.rs", language: "rust", content: "pub async fn handle_heartbeat(&mut self, term: u64, leader_id: &str) -> bool" },
      { id: "b6", type: "h2", content: "Production Checklist" },
      { id: "b7", type: "todo", text: "Validate quorum count on odd number node clusters (3, 5, 7)", checked: true },
      { id: "b8", type: "todo", text: "Automate chaos network partition testing with Jepsen", checked: false }
    ]
  },
  {
    id: "doc-api-ref",
    repoId: "repo-cloudsync",
    title: "API Reference: Authentication & Session Token Lifecycle",
    icon: "🔐",
    category: "API Documentation",
    updatedAt: "Yesterday",
    isStale: true, // triggers the Notion stale doc sync banner!
    staleReason: "Underlying file `src/server/auth.service.ts` modified token hashing format.",
    blocks: [
      { id: "b10", type: "h1", content: "JWT Security Specification" },
      { id: "b11", type: "paragraph", content: "All client requests to the cluster gateway must provide a Bearer JWT signature containing HMAC-SHA256 verification." },
      { id: "b12", type: "callout", content: "All tokens expire after 3600 seconds (1 hour). Clients must perform silent token refresh before expiry." }
    ]
  }
];

export const SEED_ISSUES = [
  {
    id: "issue-1",
    repoId: "repo-cloudsync",
    number: 1,
    title: "Split-brain election tie during high network jitter in 5-node cluster",
    status: "in-progress", // backlog, in-progress, in-review, done
    priority: "P0 - Critical",
    labels: ["bug", "consensus", "high-priority"],
    assignee: "Alex Rivera",
    assigneeAvatar: "AR",
    createdAt: "3 hours ago",
    description: "Under simulated 80ms latency fluctuations, candidates vote simultaneously causing split ballots for 3 consecutive terms.",
    aiTriage: {
      diagnosis: "Fixed heartbeat intervals causing deterministic concurrent timer expiries.",
      targetFile: "src/core/consensus.rs",
      proposedFix: "Add random jitter to election timeout between 150ms and 300ms using `rand::thread_rng()`.",
      autoBranch: "feat/raft-heartbeat-v2"
    }
  },
  {
    id: "issue-2",
    repoId: "repo-cloudsync",
    number: 2,
    title: "Support HNSW Vector index persistence to disk snapshot",
    status: "backlog",
    priority: "P1 - High",
    labels: ["feature", "ai-engine", "storage"],
    assignee: "Sarah Chen",
    assigneeAvatar: "SC",
    createdAt: "1 day ago",
    description: "Currently vector embeddings are held in in-memory dict. Need serialization to RocksDB/mmap.",
    aiTriage: {
      diagnosis: "VectorStore class lacks `save_checkpoint()` and `load_checkpoint()` methods.",
      targetFile: "src/sync/vector_store.py",
      proposedFix: "Implement binary serialization buffer with zstandard compression.",
      autoBranch: "feat/vector-disk-persistence"
    }
  },
  {
    id: "issue-3",
    repoId: "repo-fintech",
    number: 3,
    title: "Add idempotency key constraint to double-entry journal table",
    status: "done",
    priority: "P2 - Medium",
    labels: ["database", "compliance"],
    assignee: "Marcus Vance",
    assigneeAvatar: "MV",
    createdAt: "3 days ago",
    description: "Prevent duplicate debit/credit ledger posting on network retry.",
    aiTriage: {
      diagnosis: "Unique constraint was missing on `transaction_ref` in older migrations.",
      targetFile: "src/ledger/double_entry.sql",
      proposedFix: "Added `transaction_ref VARCHAR(128) UNIQUE NOT NULL` and index.",
      autoBranch: "fix/idempotency-key"
    }
  }
];

export const TEAM_MEMBERS = [
  { id: "u1", name: "Alex Rivera (You)", role: "Lead Engineer", avatar: "AR", color: "#38bdf8", activeFile: "src/core/consensus.rs", status: "online" },
  { id: "u2", name: "Sarah Chen", role: "AI Systems Architect", avatar: "SC", color: "#a855f7", activeFile: "src/sync/vector_store.py", status: "online" },
  { id: "u3", name: "Marcus Vance", role: "Security & Infrastructure", avatar: "MV", color: "#10b981", activeFile: "src/server/auth.service.ts", status: "online" },
  { id: "u4", name: "Dev Dave", role: "Fullstack Engineer", avatar: "DD", color: "#f59e0b", activeFile: "README.md", status: "idle" }
];

