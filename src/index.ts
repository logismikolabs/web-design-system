import { registerActions } from './components/actions.js';
import { registerAdvanced } from './components/advanced.js';
import { registerMedia } from './components/overlay.js';
import { registerData as registerDataDisplay } from './components/data.js';
import { registerFeedback } from './components/feedback.js';
import { registerForms } from './components/forms.js';
import { registerLayout } from './components/layout.js';
import { registerNavigation } from './components/navigation.js';
import { registerOverlay } from './components/overlay.js';
import { registerSections } from './components/sections.js';
import { registerTypography } from './components/typography.js';
import { registerUtilities } from './components/utilities.js';

export { COMPONENTS, COMPONENT_TAGS } from './catalogue.js';
export type { ComponentInfo } from './catalogue.js';
export { ICON_PATHS, iconSvg } from './internal/icons.js';

/** Register every web-design-system element. Safe to call more than once. */
export function registerAll(): void {
  registerLayout();
  registerTypography();
  registerActions();
  registerForms();
  registerFeedback();
  registerNavigation();
  registerDataDisplay();
  registerOverlay();
  registerMedia();
  registerSections();
  registerUtilities();
  registerAdvanced();
}

// Importing the package registers every component, Shoelace-style:
// <script type="module" src=".../dist/index.js"></script> is enough.
registerAll();
