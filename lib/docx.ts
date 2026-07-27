// Shared by both the authenticated generate route and the unauthenticated
// guest route so the "fill in placeholders, build a .docx" logic only
// lives in one place.

import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx'

// Replaces every {{key}} in the template with the matching answer.
// If the user left a field blank, we write [key] as a visible reminder.
export function fillTemplate(templateBody: string, answers: Record<string, string>): string {
  let filledText = templateBody
  for (const [key, value] of Object.entries(answers)) {
    const placeholder = new RegExp(`\\{\\{${key}\\}\\}`, 'g')
    filledText = filledText.replace(placeholder, value || `[${key}]`)
  }
  return filledText
}

// Builds a .docx buffer from a filled template. The first non-empty line is
// treated as the document heading; everything else is a body paragraph.
export async function renderTemplateToDocx(
  templateBody: string,
  answers: Record<string, string>
): Promise<Buffer> {
  const filledText = fillTemplate(templateBody, answers)
  const lines = filledText.split('\n').filter((line) => line.trim() !== '')

  const paragraphs = lines.map((line, index) => {
    if (index === 0) {
      return new Paragraph({
        children: [
          new TextRun({
            text: line,
            bold: true,
            size: 28, // half-points: 28 = 14pt
          }),
        ],
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 300 },
      })
    }

    return new Paragraph({
      children: [
        new TextRun({
          text: line,
          size: 24, // 24 half-points = 12pt
        }),
      ],
      spacing: { after: 200 },
    })
  })

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: paragraphs,
      },
    ],
  })

  return Packer.toBuffer(doc)
}

// Builds a safe, unique filename for a generated document.
// e.g. "Civil Complaint" -> "Civil-Complaint-1751234567890.docx"
export function buildDocxFileName(templateName: string): string {
  const safeName = templateName.replace(/\s+/g, '-')
  return `${safeName}-${Date.now()}.docx`
}
