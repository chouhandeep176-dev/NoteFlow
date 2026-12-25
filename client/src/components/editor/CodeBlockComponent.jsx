import { useMemo, useState } from 'react';
import { NodeViewContent, NodeViewWrapper } from '@tiptap/react';
import {
  ChevronDown,
  ChevronRight,
  Code2,
  CornerDownLeft,
  Trash2,
} from 'lucide-react';
import { common, createLowlight } from 'lowlight';

const detectorLowlight = createLowlight(common);

const LANGUAGE_OPTIONS = [
  { value: '', label: 'Auto-detect' },
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
  { value: 'java', label: 'Java' },
  { value: 'csharp', label: 'C#' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'sql', label: 'SQL' },
  { value: 'bash', label: 'Bash' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'json', label: 'JSON' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'plaintext', label: 'Plain Text' },
];

export function CodeBlockComponent({
  node,
  updateAttributes,
  deleteNode,
  getPos,
  editor,
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const selectedLanguage = node.attrs.language || '';
  const codeText = node.textContent || '';

  const detectedLanguage = useMemo(() => {
    if (selectedLanguage) return selectedLanguage;
    if (!codeText.trim()) return 'plaintext';
    try {
      const result = detectorLowlight.highlightAuto(codeText);
      return result?.data?.language || 'plaintext';
    } catch {
      return 'plaintext';
    }
  }, [selectedLanguage, codeText]);

  const isEditable = editor?.isEditable !== false;
  const lineCount = codeText ? codeText.split('\n').length : 1;

  const handleInsertParagraphBelow = () => {
    if (!editor || typeof getPos !== 'function') return;
    const pos = getPos();
    if (typeof pos !== 'number') return;
    const afterPos = pos + node.nodeSize;
    editor
      .chain()
      .focus()
      .insertContentAt(afterPos, { type: 'paragraph' })
      .setTextSelection(afterPos + 1)
      .run();
  };

  return (
    <NodeViewWrapper className="notegenius-codeblock my-4 overflow-hidden rounded-xl border border-[#85A6B1]/35 bg-[#1e252b] text-[#e6edf3] shadow-sm">
      {/* Code Block Header */}
      <div
        contentEditable={false}
        className="flex items-center justify-between border-b border-[#85A6B1]/25 bg-[#262f37] px-3 py-1.5 text-xs select-none"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="inline-flex h-6 w-6 items-center justify-center rounded text-[#8BD7D1] hover:bg-[#414A50] transition-colors"
            title={isCollapsed ? 'Expand code block' : 'Collapse code block'}
            aria-label={isCollapsed ? 'Expand code block' : 'Collapse code block'}
          >
            {isCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          <Code2 className="h-3.5 w-3.5 text-[#85A6B1]" />

          {isEditable ? (
            <select
              value={selectedLanguage}
              onChange={(e) => updateAttributes({ language: e.target.value || null })}
              aria-label="Code language"
              className="rounded border border-[#85A6B1]/30 bg-[#1e252b] px-2 py-0.5 text-[11px] font-medium text-[#CAEDDE] focus:border-[#8BD7D1] focus:outline-none"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value || 'auto'} value={opt.value}>
                  {opt.value === '' ? `Auto (${detectedLanguage})` : opt.label}
                </option>
              ))}
            </select>
          ) : (
            <span className="font-mono text-[11px] font-medium text-[#CAEDDE]">
              {selectedLanguage || detectedLanguage}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-[#85A6B1]">
            {lineCount} {lineCount === 1 ? 'line' : 'lines'}
          </span>

          {isEditable && (
            <>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleInsertParagraphBelow();
                }}
                className="inline-flex h-6 items-center gap-1 rounded px-1.5 text-[10px] text-[#85A6B1] hover:bg-[#414A50] hover:text-[#CAEDDE] transition-colors"
                title="Move cursor below code block"
                aria-label="Move cursor below code block"
              >
                <CornerDownLeft className="h-3 w-3" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  deleteNode();
                }}
                className="inline-flex h-6 w-6 items-center justify-center rounded text-[#85A6B1] hover:bg-red-500/20 hover:text-red-400 transition-colors"
                title="Delete code block"
                aria-label="Delete code block"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Code Content */}
      {!isCollapsed && (
        <pre className="!m-0 !rounded-none !bg-transparent p-3.5 font-mono text-xs leading-6 overflow-x-auto">
          <NodeViewContent as="code" className="!bg-transparent !p-0" />
        </pre>
      )}
    </NodeViewWrapper>
  );
}
