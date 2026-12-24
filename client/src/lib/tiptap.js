import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';

/**
 * Base TipTap editor extensions configuration.
 */
export function getTipTapExtensions(placeholderText = 'Start writing your notes...') {
  return [
    StarterKit,
    Placeholder.configure({
      placeholder: placeholderText,
    }),
  ];
}
