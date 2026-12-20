/**
 * Inline script for <head>, runs before first paint. Skipped for reduced motion.
 * - html.motion: the page is animated (no flash of the final state).
 * - html.pre: show the short preloader wipe. Home page only, 760px+ only (phones go straight to the content so the
 *   mobile LCP is not delayed), and only once per browser tab session.
 */
export const MOTION_HEAD_SCRIPT = `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){var d=document.documentElement;d.classList.add('motion');if(location.pathname==='/'&&innerWidth>=760&&!sessionStorage.getItem('lo-pre')){d.classList.add('pre');sessionStorage.setItem('lo-pre','1')}}}catch(e){}`;
