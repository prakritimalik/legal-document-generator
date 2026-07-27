// prisma/seed.ts
//
// This script seeds the database with the 3 U.S. legal templates.
// "Seeding" means inserting starter/reference data so the app has something to work with.
//
// HOW TO RUN:
//   npx prisma db seed
//
// It is safe to run multiple times because we use `upsert`:
//   - If a template with that name already exists → update it
//   - If it doesn't exist yet → create it

import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'

// Create a Prisma client just for this script.
// We don't import the singleton from lib/prisma.ts because that file
// uses Next.js-specific globalThis caching that isn't needed in a plain script.
const prisma = new PrismaClient()

async function main() {
  // Build an absolute path to the JSON file so this script works
  // regardless of what directory it is called from.
  const jsonPath = path.join(__dirname, '..', 'ai', 'templates', 'legal-templates.json')

  // fs.readFileSync reads the whole file into memory as a string.
  // 'utf-8' tells Node to decode the bytes as readable text.
  const raw = fs.readFileSync(jsonPath, 'utf-8')

  // JSON.parse converts the JSON string into a JavaScript array of objects.
  const templates = JSON.parse(raw) as Array<{
    name: string
    category: string
    description: string
    questions: object[]     // array of question objects
    template_body: string   // the document body with {{placeholders}}
  }>

  console.log(`Found ${templates.length} templates to seed.\n`)

  // Loop over each template and upsert it into the database.
  for (const template of templates) {
    const result = await prisma.template.upsert({
      // WHERE clause: find an existing row by name
      where: { name: template.name },

      // UPDATE: if a row with this name exists, overwrite these fields.
      // This lets us re-run the seed after editing the JSON without duplicating rows.
      update: {
        category: template.category,
        description: template.description,
        questions: template.questions,       // stored as JSON in the DB
        templateBody: template.template_body, // camelCase to match Prisma schema field
      },

      // CREATE: if no row exists yet, insert this new record.
      create: {
        name: template.name,
        category: template.category,
        description: template.description,
        questions: template.questions,
        templateBody: template.template_body,
      },
    })

    // Log what happened so Prakriti can see the seed working in the terminal.
    console.log(`Upserted template: "${result.name}" (id: ${result.id})`)
  }

  console.log('\nSeeding complete.')
}

// Run main() and handle errors.
// prisma.$disconnect() closes the database connection when we're done —
// without this the script would hang open forever.
main()
  .catch((error) => {
    console.error('Seed failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
