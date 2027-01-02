/**
 * Where the text goes on public/certificate-template.png.
 * x, y and maxWidth are proportions of the template (0 to 1, from the top left),
 * so they still fit if the template is replaced by a sharper copy of the same design.
 * x is the centre of the text, y is its baseline, size is in points on an A4-wide page.
 * Text wider than maxWidth is shrunk until it fits on one line.
 */
export const CERTIFICATE = {
  pageWidth: 841.89, // points: 297 mm, the long side of A4
  name: { show: true, x: 0.5, y: 0.675, maxWidth: 0.62, size: 32, font: "bold", color: "#0B0717" },
  // The current template has no free space for these. Set show to true to print them.
  school: { show: false, x: 0.5, y: 0.805, maxWidth: 0.6, size: 12, font: "regular", color: "#3A3547" },
  sector: { show: false, x: 0.5, y: 0.83, maxWidth: 0.6, size: 12, font: "regular", color: "#3A3547" },
} as const;
