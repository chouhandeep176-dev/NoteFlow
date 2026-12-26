import { marked } from 'marked';

marked.setOptions({
  gfm: true,
  breaks: true,
});

/**
 * Convert Markdown (headings, lists, tables, fenced code blocks) to TipTap-compatible HTML.
 */
export function markdownToHtml(markdown) {
  if (!markdown || typeof markdown !== 'string') return '';
  return marked.parse(markdown);
}

function serializeInline(nodes = []) {
  return nodes
    .map((n) => {
      if (n.type === 'hardBreak') return '\n';
      let text = n.text || '';
      if (Array.isArray(n.marks)) {
        for (const m of n.marks) {
          if (m.type === 'bold') text = `**${text}**`;
          else if (m.type === 'italic') text = `*${text}*`;
          else if (m.type === 'strike') text = `~~${text}~~`;
          else if (m.type === 'code') text = `\`${text}\``;
        }
      }
      return text;
    })
    .join('');
}

/**
 * Convert TipTap JSON document into Markdown so Groq receives full formatting & code blocks.
 */
/**
 * Estimate rendered plain text length from Markdown via HTML textContent.
 */
export function markdownPlainTextLength(markdown) {
  if (!markdown || typeof markdown !== 'string') return 0;
  if (typeof document === 'undefined') return markdown.length;
  const div = document.createElement('div');
  div.innerHTML = markdownToHtml(markdown);
  return (div.textContent || '').length;
}

/**
 * Split Markdown into chunks that each fit under maxChars while preserving
 * headings, paragraphs, lists, tables, and fenced code blocks.
 */
export function splitMarkdownByCharLimit(markdown, maxChars = 9200) {
  if (!markdown || typeof markdown !== 'string') return [''];
  if (markdownPlainTextLength(markdown) <= maxChars) {
    return [markdown];
  }

  // Tokenize into top-level blocks keeping fenced code blocks intact
  const lines = markdown.split('\n');
  const blocks = [];
  let currentBlock = [];
  let inFence = false;

  const flushBlock = () => {
    const joined = currentBlock.join('\n').trim();
    if (joined) blocks.push(joined);
    currentBlock = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      if (!inFence) {
        if (currentBlock.length > 0) flushBlock();
        inFence = true;
        currentBlock.push(line);
      } else {
        currentBlock.push(line);
        inFence = false;
        flushBlock();
      }
      continue;
    }

    if (inFence) {
      currentBlock.push(line);
      continue;
    }

    if (trimmed === '') {
      flushBlock();
    } else if (/^#{1,6}\s/.test(trimmed) && currentBlock.length > 0) {
      flushBlock();
      currentBlock.push(line);
    } else {
      currentBlock.push(line);
    }
  }
  flushBlock();

  const chunks = [];
  let currentChunk = [];

  for (const block of blocks) {
    const candidate = [...currentChunk, block].join('\n\n');
    if (currentChunk.length > 0 && markdownPlainTextLength(candidate) > maxChars) {
      chunks.push(currentChunk.join('\n\n'));
      currentChunk = [block];
    } else if (currentChunk.length === 0 && markdownPlainTextLength(block) > maxChars) {
      // Single oversized block (e.g. very long paragraph/code): split by lines
      const subLines = block.split('\n');
      let sub = [];
      for (const l of subLines) {
        const subCandidate = [...sub, l].join('\n');
        if (sub.length > 0 && markdownPlainTextLength(subCandidate) > maxChars) {
          chunks.push(sub.join('\n'));
          sub = [l];
        } else {
          sub.push(l);
        }
      }
      if (sub.length > 0) currentChunk = [sub.join('\n')];
    } else {
      currentChunk.push(block);
    }
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk.join('\n\n'));
  }

  return chunks.length > 0 ? chunks : [''];
}

export function tiptapJsonToMarkdown(doc) {
  if (!doc || !Array.isArray(doc.content)) return '';

  return doc.content
    .map((node) => {
      switch (node.type) {
        case 'heading': {
          const level = node.attrs?.level || 1;
          return `${'#'.repeat(level)} ${serializeInline(node.content)}`;
        }
        case 'paragraph':
          return serializeInline(node.content);
        case 'bulletList':
          return (node.content || [])
            .map((li) => `- ${tiptapJsonToMarkdown({ content: li.content }).replace(/\n+/g, ' ')}`)
            .join('\n');
        case 'orderedList':
          return (node.content || [])
            .map(
              (li, idx) =>
                `${idx + 1}. ${tiptapJsonToMarkdown({ content: li.content }).replace(/\n+/g, ' ')}`
            )
            .join('\n');
        case 'blockquote':
          return (node.content || [])
            .map((child) => `> ${tiptapJsonToMarkdown({ content: [child] })}`)
            .join('\n');
        case 'codeBlock': {
          const lang = node.attrs?.language || '';
          const code = (node.content || []).map((c) => c.text || '').join('');
          return `\`\`\`${lang}\n${code}\n\`\`\``;
        }
        case 'table': {
          const rows = (node.content || []).map((row) =>
            (row.content || [])
              .map((cell) =>
                tiptapJsonToMarkdown({ content: cell.content }).replace(/\n+/g, ' ').trim()
              )
              .join(' | ')
          );
          if (rows.length === 0) return '';
          const colCount = (node.content[0]?.content || []).length || 1;
          const divider = Array.from({ length: colCount }, () => '---').join(' | ');
          return [`| ${rows[0]} |`, `| ${divider} |`, ...rows.slice(1).map((r) => `| ${r} |`)].join(
            '\n'
          );
        }
        default:
          return serializeInline(node.content);
      }
    })
    .filter((block) => block !== undefined)
    .join('\n\n')
    .trim();
}
