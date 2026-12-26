import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { common, createLowlight } from 'lowlight';
import { CodeBlockComponent } from '@/components/editor/CodeBlockComponent';

const lowlight = createLowlight(common);

const CustomCodeBlock = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockComponent);
  },

  addKeyboardShortcuts() {
    return {
      ...this.parent?.(),
      'Mod-Enter': () => this.editor.commands.exitCode(),
      ArrowDown: () => {
        const { state } = this.editor;
        const { selection } = state;
        const { $from, empty } = selection;
        if (!empty || $from.parent.type.name !== this.name) {
          return false;
        }

        const textAfterCursor = $from.parent.textBetween(
          $from.parentOffset,
          $from.parent.content.size,
          '\n'
        );
        if (textAfterCursor.includes('\n')) {
          return false;
        }

        return this.editor.commands.exitCode();
      },
    };
  },
}).configure({
  lowlight,
  defaultLanguage: null,
});

/**
 * Base TipTap editor extensions configuration with Lowlight syntax highlighting & tables.
 */
export function getTipTapExtensions(placeholderText = 'Start writing your notes...') {
  return [
    StarterKit.configure({
      codeBlock: false,
    }),
    CustomCodeBlock,
    Table.configure({
      resizable: false,
    }),
    TableRow,
    TableHeader,
    TableCell,
    Placeholder.configure({
      placeholder: placeholderText,
    }),
  ];
}
