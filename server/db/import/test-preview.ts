import fs from 'node:fs'
import path from 'node:path'

import { createImportPreview } from './validate'

async function main() {
  const projectPath = process.argv[2]
  const studentPath = process.argv[3]

  if (!projectPath || !studentPath) {
    throw new Error(
      'Usage: pnpm exec tsx server/db/import/test-preview.ts <projects-file> <students-file>'
    )
  }

  const preview = await createImportPreview(
    fs.readFileSync(projectPath),
    path.basename(projectPath),

    fs.readFileSync(studentPath),
    path.basename(studentPath)
  )

  console.log('\n========== IMPORT PREVIEW ==========\n')

  console.table(preview.summary)

  console.log('\nValid import:', preview.validation.valid)

  const issueCounts = new Map<string, number>()

  for (const issue of [...preview.validation.errors, ...preview.validation.warnings]) {
    const key = `${issue.severity}: ${issue.code}`

    issueCounts.set(key, (issueCounts.get(key) ?? 0) + 1)
  }

  console.log('\nValidation issue counts:')

  console.table(
    [...issueCounts.entries()].map(([issue, count]) => ({
      issue,
      count,
    }))
  )

  if (preview.validation.errors.length > 0) {
    console.log('\nValidation errors:')

    for (const error of preview.validation.errors) {
      console.log(`[${error.code}] Row ${error.row ?? '-'}`)
    }

    process.exitCode = 1
  }

  console.log('\nPreview complete. No database changes were made.')
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
