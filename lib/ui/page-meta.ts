import type { Metadata } from "next";

export const SITE_URL = "https://lights-on-theta.vercel.app";
export const SITE_NAME = "Lights On";

/** The share picture for pages without their own opengraph-image file. */
const SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "Lights On: nursing homes inside tonight's alert areas, and how many were cited for emergency power or supplies",
};

type PageMeta = {
  title: string;
  description: string;
  /** The page's one real address, without a query: "/method". */
  path: string;
  /** True when the page's folder has its own opengraph-image file. */
  ownImage?: boolean;
  /** True when the address also carries a county or a search. No og:url then, so a shared link keeps it. */
  manyViews?: boolean;
};

/** Title, description, canonical link and share tags for one page. */
export function pageMeta({ title, description, path, ownImage = false, manyViews = false }: PageMeta): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      ...(manyViews ? {} : { url: path }),
      ...(ownImage ? {} : { images: [SHARE_IMAGE] }),
    },
  };
}
