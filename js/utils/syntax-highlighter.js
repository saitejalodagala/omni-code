/* ==========================================================================
   OmniCode Lightweight Syntax Highlighting Tokenizer
   High-performance client-side code tokenizer for TS/JS, Python, Rust, SQL, JSON
   ========================================================================== */

export function highlightCode(code, language = 'typescript') {
  if (!code) return '';

  // Escape HTML characters first
  let escaped = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  switch (language.toLowerCase()) {
    case 'typescript':
    case 'javascript':
    case 'ts':
    case 'js':
    case 'tsx':
    case 'jsx':
      return highlightJS(escaped);

    case 'rust':
    case 'rs':
      return highlightRust(escaped);

    case 'python':
    case 'py':
      return highlightPython(escaped);

    case 'sql':
      return highlightSQL(escaped);

    case 'json':
      return highlightJSON(escaped);

    default:
      return escaped;
  }
}

function highlightJS(str) {
  // Comments
  str = str.replace(/(\/\/[^\n]*)/g, '<span style="color:var(--syn-comment);font-style:italic;">$1</span>');
  // Strings
  str = str.replace(/(&quot;.*?&quot;|&#39;.*?&#39;|`.*?`|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g, '<span style="color:var(--syn-string);">$1</span>');
  // Keywords
  const keywords = /\b(import|export|from|class|interface|type|public|private|protected|readonly|constructor|async|await|return|if|else|switch|case|break|default|for|while|const|let|var|new|throw|try|catch|finally|function)\b/g;
  str = str.replace(keywords, '<span style="color:var(--syn-keyword);font-weight:600;">$1</span>');
  // Builtin Types
  const types = /\b(string|number|boolean|any|void|null|undefined|Promise|Array|Record|Buffer|Date|Response|Request)\b/g;
  str = str.replace(types, '<span style="color:var(--syn-type);">$1</span>');
  // Function calls
  str = str.replace(/\b([a-zA-Z_$][a-zA-Z0-9_$]*)(?=\s*\()/g, '<span style="color:var(--syn-function);">$1</span>');
  // Numbers
  str = str.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span style="color:var(--syn-number);">$1</span>');
  return str;
}

function highlightRust(str) {
  str = str.replace(/(\/\/[^\n]*)/g, '<span style="color:var(--syn-comment);font-style:italic;">$1</span>');
  str = str.replace(/(&quot;.*?&quot;|"(?:[^"\\]|\\.)*')/g, '<span style="color:var(--syn-string);">$1</span>');
  const keywords = /\b(pub|fn|struct|enum|impl|use|self|mut|let|match|if|else|return|async|await|for|in|where|as|trait|crate)\b/g;
  str = str.replace(keywords, '<span style="color:var(--syn-keyword);font-weight:600;">$1</span>');
  const types = /\b(String|str|u8|u16|u32|u64|i32|i64|f32|f64|bool|Vec|Option|Some|None|Result|Ok|Err|Self|Arc|RwLock)\b/g;
  str = str.replace(types, '<span style="color:var(--syn-type);">$1</span>');
  str = str.replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)(?=\s*\()/g, '<span style="color:var(--syn-function);">$1</span>');
  str = str.replace(/\b(\d+)\b/g, '<span style="color:var(--syn-number);">$1</span>');
  return str;
}

function highlightPython(str) {
  str = str.replace(/(#[^\n]*)/g, '<span style="color:var(--syn-comment);font-style:italic;">$1</span>');
  str = str.replace(/("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g, '<span style="color:var(--syn-string);">$1</span>');
  const keywords = /\b(def|class|import|from|return|if|elif|else|for|while|in|try|except|finally|with|as|pass|lambda|raise|None|True|False|self)\b/g;
  str = str.replace(keywords, '<span style="color:var(--syn-keyword);font-weight:600;">$1</span>');
  const types = /\b(int|float|str|bool|list|dict|tuple|set|List|Dict|Any|Optional)\b/g;
  str = str.replace(types, '<span style="color:var(--syn-type);">$1</span>');
  str = str.replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)(?=\s*\()/g, '<span style="color:var(--syn-function);">$1</span>');
  str = str.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span style="color:var(--syn-number);">$1</span>');
  return str;
}

function highlightSQL(str) {
  str = str.replace(/(--[^\n]*)/g, '<span style="color:var(--syn-comment);font-style:italic;">$1</span>');
  str = str.replace(/('(?:[^'\\]|\\.)*')/g, '<span style="color:var(--syn-string);">$1</span>');
  const keywords = /\b(SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|IF|NOT|EXISTS|PRIMARY|KEY|DEFAULT|REFERENCES|CHECK|INDEX|ON|BIGINT|VARCHAR|UUID|TIMESTAMP|WITH|TIME|ZONE|NOW)\b/gi;
  str = str.replace(keywords, '<span style="color:var(--syn-keyword);font-weight:600;">$1</span>');
  return str;
}

function highlightJSON(str) {
  str = str.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, function (match) {
    let cls = 'syn-number';
    let color = 'var(--syn-number)';
    if (/^"/.test(match)) {
      if (/:$/.test(match)) {
        cls = 'syn-property';
        color = 'var(--syn-property)';
      } else {
        cls = 'syn-string';
        color = 'var(--syn-string)';
      }
    } else if (/true|false/.test(match)) {
      cls = 'syn-boolean';
      color = 'var(--syn-boolean)';
    } else if (/null/.test(match)) {
      cls = 'syn-type';
      color = 'var(--syn-type)';
    }
    return `<span style="color:${color};">${match}</span>`;
  });
  return str;
}

