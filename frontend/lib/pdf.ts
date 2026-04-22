import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { CertificateRecord } from "@/lib/types";

export async function buildCertificatePdf(certificate: CertificateRecord) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([842, 595]);

  const width = page.getWidth();
  const height = page.getHeight();

  const titleFont = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const bodyFont = await pdf.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);

  const navy = rgb(0.11, 0.23, 0.38);
  const lightNavy = rgb(0.18, 0.32, 0.5);
  const cream = rgb(0.98, 0.97, 0.94);
  const dark = rgb(0.15, 0.15, 0.15);
  const gray = rgb(0.45, 0.45, 0.45);

  // Background
  page.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: cream,
  });

  // Outer border
  page.drawRectangle({
    x: 18,
    y: 18,
    width: width - 36,
    height: height - 36,
    borderWidth: 10,
    borderColor: navy,
  });

  // Inner border
  page.drawRectangle({
    x: 34,
    y: 34,
    width: width - 68,
    height: height - 68,
    borderWidth: 2,
    borderColor: lightNavy,
  });

  // Title
  drawCenteredText(page, "CERTIFICATE OF GRADUATION", {
    y: 500,
    size: 30,
    font: titleFont,
    color: navy,
    pageWidth: width,
  });

  // Decorative line
  page.drawLine({
    start: { x: 160, y: 462 },
    end: { x: 682, y: 462 },
    thickness: 1,
    color: rgb(0.75, 0.75, 0.75),
  });

  // Subtitle
  drawCenteredText(page, "This is to certify that", {
    y: 410,
    size: 18,
    font: bodyFont,
    color: gray,
    pageWidth: width,
  });

  // Student name
  drawCenteredText(page, certificate.studentName, {
    y: 355,
    size: 34,
    font: titleFont,
    color: dark,
    pageWidth: width,
  });

  // Main description
  const line1 = "has successfully completed the course";
  const line2 = certificate.courseName;
  const line3 = `from ${certificate.institutionName}.`;

  drawCenteredText(page, line1, {
    y: 300,
    size: 18,
    font: bodyFont,
    color: dark,
    pageWidth: width,
  });

  drawCenteredText(page, line2, {
    y: 272,
    size: 20,
    font: boldFont,
    color: dark,
    pageWidth: width,
  });

  drawCenteredText(page, line3, {
    y: 246,
    size: 18,
    font: bodyFont,
    color: dark,
    pageWidth: width,
  });

  // EduVerify badge placeholder block
  page.drawRectangle({
    x: 356,
    y: 145,
    width: 130,
    height: 78,
    color: navy,
    borderWidth: 2,
    borderColor: lightNavy,
  });

  drawCenteredText(page, "EDUVERIFY", {
    y: 190,
    size: 18,
    font: boldFont,
    color: cream,
    pageWidth: width,
  });

  drawCenteredText(page, "UNIVERSITY", {
    y: 168,
    size: 14,
    font: boldFont,
    color: cream,
    pageWidth: width,
  });

  // Signature areas
  page.drawLine({
    start: { x: 180, y: 165 },
    end: { x: 300, y: 165 },
    thickness: 1,
    color: gray,
  });

  page.drawLine({
    start: { x: 540, y: 165 },
    end: { x: 660, y: 165 },
    thickness: 1,
    color: gray,
  });

  drawCenteredText(page, "Authorized Issuer", {
    y: 145,
    size: 14,
    font: boldFont,
    color: dark,
    pageWidth: 480,
    offsetX: 0,
  });

  drawCenteredText(page, "Dean of Faculty", {
    y: 125,
    size: 12,
    font: bodyFont,
    color: gray,
    pageWidth: 480,
    offsetX: 0,
  });

  drawCenteredText(page, "EduVerify Registry", {
    y: 145,
    size: 14,
    font: boldFont,
    color: dark,
    pageWidth: 480,
    offsetX: 360,
  });

  drawCenteredText(page, "Academic Authority", {
    y: 125,
    size: 12,
    font: bodyFont,
    color: gray,
    pageWidth: 480,
    offsetX: 360,
  });

  // Bottom divider
  page.drawLine({
    start: { x: 120, y: 92 },
    end: { x: 722, y: 92 },
    thickness: 1,
    color: rgb(0.82, 0.82, 0.82),
  });

  const issuedDate = certificate.issueTimestamp
    ? formatDate(certificate.issueTimestamp)
    : "Pending";

  // Bottom info row
  page.drawText("Certificate ID:", {
    x: 190,
    y: 56,
    size: 15,
    font: boldFont,
    color: navy,
  });

  page.drawText(certificate.certificateId, {
    x: 305,
    y: 56,
    size: 15,
    font: bodyFont,
    color: dark,
  });

  page.drawText("Issuing Date:", {
    x: 470,
    y: 56,
    size: 15,
    font: boldFont,
    color: navy,
  });

  page.drawText(issuedDate, {
    x: 570,
    y: 56,
    size: 15,
    font: bodyFont,
    color: dark,
  });

  // Small verification footer
  page.drawText(`Student ID: ${certificate.studentId}`, {
    x: 54,
    y: 540,
    size: 10,
    font: bodyFont,
    color: gray,
  });

  return pdf.save();
}

function drawCenteredText(
  page: any,
  text: string,
  options: {
    y: number;
    size: number;
    font: any;
    color: ReturnType<typeof rgb>;
    pageWidth: number;
    offsetX?: number;
  }
) {
  const textWidth = options.font.widthOfTextAtSize(text, options.size);
  const x = (options.pageWidth - textWidth) / 2 + (options.offsetX ?? 0);

  page.drawText(text, {
    x,
    y: options.y,
    size: options.size,
    font: options.font,
    color: options.color,
  });
}

function formatDate(iso: string) {
  const date = new Date(iso);
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = date.getUTCFullYear();
  return `${dd}.${mm}.${yyyy}`;
}