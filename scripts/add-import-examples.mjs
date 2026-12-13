import fs from 'node:fs'
const file = 'app/pages/admin.vue'
let source = fs.readFileSync(file, 'utf8')
if (source.includes('<ImportExamples />')) { console.log('Examples already installed.'); process.exit(0) }
const marker = '<h3>Step 2 — Upload spreadsheets</h3>'
if (source.split(marker).length !== 2 || !source.includes('<script setup lang="ts">')) throw new Error('Unexpected admin.vue structure; no changes made.')
source = source.replace('<script setup lang="ts">', '<script setup lang="ts">\n  import ImportExamples from \'~/components/admin/ImportExamples.vue\'')
source = source.replace(marker, '<ImportExamples />\n\n          ' + marker)
fs.writeFileSync(file, source)
console.log('Added downloadable examples to admin.vue.')
