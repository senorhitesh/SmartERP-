import { useEffect, useRef } from 'react';

interface KeyboardFormOptions {
  onSubmit: () => void;
  onEscape?: () => void;
  fields: string[]; // List of element IDs or custom order
}

export function useKeyboardForm({ onSubmit, onEscape, fields }: KeyboardFormOptions) {
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape key handler
      if (e.key === 'Escape') {
        if (onEscape) {
          onEscape();
        } else {
          // Clear active input
          const active = document.activeElement as HTMLInputElement;
          if (active && (active.tagName === 'INPUT' || active.tagName === 'SELECT')) {
            active.value = '';
          }
        }
        return;
      }

      // Enter key handler to transition between fields
      if (e.key === 'Enter') {
        const active = document.activeElement as HTMLElement;
        if (!active) return;

        // If it's a button or text area, let it handle its own enter key press
        if (active.tagName === 'BUTTON' || active.tagName === 'TEXTAREA') {
          return;
        }

        if (active.tagName === 'INPUT' || active.tagName === 'SELECT') {
          e.preventDefault(); // Stop form submission
          
          const currentId = active.id;
          const currentIndex = fields.indexOf(currentId);

          if (currentIndex !== -1 && currentIndex < fields.length - 1) {
            // Focus the next field
            const nextField = document.getElementById(fields[currentIndex + 1]);
            if (nextField) {
              nextField.focus();
              if (nextField instanceof HTMLInputElement) {
                nextField.select(); // auto-select text for easier editing
              }
            }
          } else if (currentIndex === fields.length - 1) {
            // We are on the last field, execute submit
            onSubmit();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onSubmit, onEscape, fields]);

  return formRef;
}
