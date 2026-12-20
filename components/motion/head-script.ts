/** Inline script for <head>: marks the page as animated before first paint (no flash of the final state). Skipped for reduced motion. */
export const MOTION_HEAD_SCRIPT = `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion')}catch(e){}`;
