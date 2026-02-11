import { PDFDocument, StandardFonts } from 'pdf-lib';

export async function createPdf(text: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage();
  const font = await pdf.embedFont(StandardFonts.Helvetica);

  page.drawText(text, {
    x: 50,
    y: page.getHeight() - 50,
    size: 11,
    font,
    maxWidth: page.getWidth() - 100,
  });

  return await pdf.save();
}
