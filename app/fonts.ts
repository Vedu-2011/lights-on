import localFont from "next/font/local";

/**
 * Latin files only, on every page: no extra font file is ever fetched because of the letters somebody types
 * (see app/fonts/README.md). Other alphabets fall back to the device's own fonts.
 * The two stand-in fonts (globals.css) are sized so the text does not jump when these arrive.
 */
const serif = localFont({
  src: "./fonts/newsreader-latin.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--font-newsreader",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Newsreader Fallback"],
});
/** Italic is only used for quoted CMS rule text lower on the home pages, so it is not preloaded. */
const serifItalic = localFont({
  src: "./fonts/newsreader-italic-latin.woff2",
  weight: "200 800",
  style: "italic",
  variable: "--font-newsreader-italic",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Newsreader Fallback"],
  preload: false,
});
const sans = localFont({
  src: "./fonts/public-sans-latin.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-public-sans",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Public Sans Fallback"],
});

export const fontVariables = `${serif.variable} ${serifItalic.variable} ${sans.variable}`;
