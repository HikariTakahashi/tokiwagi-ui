const documentsWithCheckboxReset = new WeakSet<Document>();

export function initializeMixedCheckboxes(root: ParentNode) {
  for (const input of root.querySelectorAll<HTMLInputElement>('input[data-tkw-checkbox-initial-mixed][data-tkw-checkbox-mixed]')) {
    input.indeterminate = true;
    input.removeAttribute('data-tkw-checkbox-mixed');
  }
}

function restoreMixedCheckboxes(event: Event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  queueMicrotask(() => {
    if (event.defaultPrevented) return;
    for (const control of form.elements) {
      if (control instanceof HTMLInputElement && control.hasAttribute('data-tkw-checkbox-initial-mixed')) {
        control.indeterminate = control.dataset.tkwCheckboxInitialMixed === 'true';
      }
    }
  });
}

export function registerAstroCheckboxReset(document: Document) {
  if (documentsWithCheckboxReset.has(document)) return;
  document.addEventListener('reset', restoreMixedCheckboxes);
  documentsWithCheckboxReset.add(document);
}
