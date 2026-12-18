import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Only these files can be downloaded: the hand-check results (public CMS data, CMS numbers only).
 * Literal paths so Next's file tracing ships them to Vercel.
 */
const FILES: Record<string, string> = {
  "handcheck-all-citations.csv": path.join(process.cwd(), "public-data/proof/handcheck-all-citations.csv"),
  "handcheck-40.csv": path.join(process.cwd(), "public-data/proof/handcheck-40.csv"),
  "handcheck-40-citations.csv": path.join(process.cwd(), "public-data/proof/handcheck-40-citations.csv"),
  "handcheck-tonight-20-citations.csv": path.join(process.cwd(), "public-data/proof/handcheck-tonight-20-citations.csv"),
};

export const generateStaticParams = () => Object.keys(FILES).map((file) => ({ file }));

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const filePath = Object.hasOwn(FILES, file) ? FILES[file] : undefined;
  if (!filePath) return new Response("That file is not here.", { status: 404 });
  try {
    const body = await readFile(filePath, "utf8");
    return new Response(body, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="lights-on-${file}"`,
      },
    });
  } catch {
    return new Response("That file is missing right now. Please try again later.", { status: 503 });
  }
}
