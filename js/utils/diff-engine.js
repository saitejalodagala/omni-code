/* ==========================================================================
   OmniCode Diff Calculation Engine
   Computes Unified and Side-by-Side Diff structures from source strings
   ========================================================================== */

export function computeLineDiff(oldStr, newStr) {
  const oldLines = (oldStr || '').split('\n');
  const newLines = (newStr || '').split('\n');
  
  const diffHunk = [];
  let oldIdx = 0;
  let newIdx = 0;

  while (oldIdx < oldLines.length || newIdx < newLines.length) {
    const oldL = oldLines[oldIdx];
    const newL = newLines[newIdx];

    if (oldL === newL) {
      diffHunk.push({
        type: 'context',
        oldNum: oldIdx + 1,
        newNum: newIdx + 1,
        text: ' ' + (oldL || '')
      });
      oldIdx++;
      newIdx++;
    } else {
      // Simple line disparity check
      if (oldIdx < oldLines.length && (newIdx >= newLines.length || !newLines.includes(oldL))) {
        diffHunk.push({
          type: 'deletion',
          oldNum: oldIdx + 1,
          newNum: null,
          text: '-' + (oldL || '')
        });
        oldIdx++;
      } else if (newIdx < newLines.length) {
        diffHunk.push({
          type: 'addition',
          oldNum: null,
          newNum: newIdx + 1,
          text: '+' + (newL || '')
        });
        newIdx++;
      }
    }
  }

  return diffHunk;
}

export function formatSideBySideRows(diffLines) {
  const leftRows = [];
  const rightRows = [];

  for (const line of diffLines) {
    if (line.type === 'context') {
      leftRows.push({ num: line.oldNum, text: line.text.substring(1), type: 'context' });
      rightRows.push({ num: line.newNum, text: line.text.substring(1), type: 'context' });
    } else if (line.type === 'deletion') {
      leftRows.push({ num: line.oldNum, text: line.text.substring(1), type: 'deletion' });
      rightRows.push({ num: '', text: '', type: 'empty' });
    } else if (line.type === 'addition') {
      leftRows.push({ num: '', text: '', type: 'empty' });
      rightRows.push({ num: line.newNum, text: line.text.substring(1), type: 'addition' });
    }
  }

  return { leftRows, rightRows };
}

