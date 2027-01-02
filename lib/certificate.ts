import "server-only";
import { readFile, stat } from "fs/promises";
import { join } from "path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";
import { CERTIFICATE } from "./certificate.config";

type Person = { name: string; school: string; sector: string };

const root = process.cwd();
const TEMPLATE = join(root, "public", "certificate-template.png");
const fonts = Promise.all([
  readFile(join(root, "assets/fonts", "space-grotesk-latin-400-normal.woff")),
  readFile(join(root, "assets/fonts", "space-grotesk-latin-700-normal.woff")),
]);

const color = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return rgb(r, g, b);
};

const templateVersion = () => stat(TEMPLATE).then((file) => file.mtimeMs, () => null);
export const isTemplateMissing = async () => (await templateVersion()) === null;

/** A one-page PDF of the empty template. Kept between requests, because reading the PNG is the slow part. */
let cached: { version: number | null; pdf: Promise<Uint8Array> } | undefined;
async function background() {
  const version = await templateVersion();
  if (cached?.version !== version) {
    const pdf = makeBackground(version !== null);
    pdf.catch(() => (cached = undefined));
    cached = { version, pdf };
  }
  return cached!.pdf;
}

async function makeBackground(hasTemplate: boolean) {
  const pdf = await PDFDocument.create();
  const width = CERTIFICATE.pageWidth;
  if (hasTemplate) {
    const image = await pdf.embedPng(await readFile(TEMPLATE));
    const height = (width * image.height) / image.width;
    pdf.addPage([width, height]).drawImage(image, { width, height });
  } else {
    const page = pdf.addPage([width, 595.28]);
    page.drawRectangle({ x: 30, y: 30, width: width - 60, height: 535.28, borderWidth: 2, borderColor: rgb(0, 0, 0) });
    page.drawText("CERTIFICATE - PLACEHOLDER, TEMPLATE MISSING", { x: 60, y: 510, size: 18 });
  }
  return pdf.save();
}

/** One page per person. The template is stored once, however many pages there are. */
export async function makeCertificates(people: Person[]) {
  const pdf = await PDFDocument.create();
  pdf.setTitle("Certificate of Participation");
  pdf.registerFontkit(fontkit);
  const [regular, bold] = await Promise.all((await fonts).map((file) => pdf.embedFont(file, { subset: true })));
  const [template] = await pdf.embedPdf(await background());

  for (const person of people) {
    const page = pdf.addPage([template.width, template.height]);
    page.drawPage(template);
    for (const field of ["name", "school", "sector"] as const) {
      const style = CERTIFICATE[field];
      if (!style.show) continue;
      const font = style.font === "bold" ? bold : regular;
      const fullWidth = font.widthOfTextAtSize(person[field], style.size);
      const scale = Math.min(1, (style.maxWidth * template.width) / fullWidth);
      page.drawText(person[field], {
        x: style.x * template.width - (fullWidth * scale) / 2,
        y: (1 - style.y) * template.height,
        size: style.size * scale,
        font,
        color: color(style.color),
      });
    }
  }
  return pdf.save();
}

/** Sent in pieces: Vercel limits the size of responses that are sent in one go. */
export function pdfResponse(bytes: Uint8Array, filename: string, disposition = "attachment") {
  let sent = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent >= bytes.length) return controller.close();
      controller.enqueue(bytes.slice(sent, (sent += 65536)));
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${disposition}; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
