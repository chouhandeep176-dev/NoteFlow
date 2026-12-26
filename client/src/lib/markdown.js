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
