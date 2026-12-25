import localFont from "next/font/local";

/**
 * Latin files only, on every page: no extra font file is ever fetched because of the letters somebody types
 * (see app/fonts/README.md). Other alphabets fall back to the device's own fonts.
 */
const serif = localFont({
  src: "./fonts/newsreader-latin.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--font-newsreader",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});
/** Italic is only used for quoted CMS rule text lower on the home pages, so it is not preloaded. */
const serifItalic = localFont({
  src: "./fonts/newsreader-italic-latin.woff2",
  weight: "200 800",
  style: "italic",
  variable: "--font-newsreader-italic",
  display: "swap",
  adjustFontFallback: "Times New Roman",
  preload: false,
});
const sans = localFont({
  src: "./fonts/public-sans-latin.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-public-sans",
  display: "swap",
  adjustFontFallback: "Arial",
});

export const fontVariables = `${serif.variable} ${serifItalic.variable} ${sans.variable}`;
