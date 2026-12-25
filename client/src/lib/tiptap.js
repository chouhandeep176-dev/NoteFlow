import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { common, createLowlight } from 'lowlight';
import { CodeBlockComponent } from '@/components/editor/CodeBlockComponent';

const lowlight = createLowlight(common);

const CustomCodeBlock = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockComponent);
  },
}).configure({
  lowlight,
  defaultLanguage: null,
});

/**
 * Base TipTap editor extensions configuration with Lowlight syntax highlighting.
 */
export function getTipTapExtensions(placeholderText = 'Start writing your notes...') {
  return [
    StarterKit.configure({
      codeBlock: false,
    }),
    CustomCodeBlock,
    Placeholder.configure({
      placeholder: placeholderText,
    }),
  ];
}
