<template>
  <section class="examples">
    <h3>Example files and workflow</h3>
    <p>All examples contain fictional data. They demonstrate the expected file structure, not actual EduSourced records.</p>
    <ol><li>Project Profile PDF + extraction skill + prompt → approved AI service → generated project spreadsheet and review report.</li><li>Original Student Report → upload directly, without AI processing.</li><li>Upload both spreadsheets → validate → review warnings → confirm import.</li></ol>
    <div class="links">
      <a href="/downloads/examples/sample-project-profile.pdf" download>Example Project Profile (PDF)</a>
      <a href="/downloads/examples/sample-student-report.xlsx" download>Example Student Report (Excel)</a>
      <a href="/downloads/examples/sample-student-report.csv" download>Example Student Report (CSV)</a>
      <a href="/downloads/examples/sample-projects.xlsx" download>Example Generated Projects (Excel)</a>
      <a href="/downloads/examples/sample-projects.csv" download>Example Generated Projects (CSV)</a>
      <a href="/downloads/examples/sample-extraction-review.md" download>Example Extraction Review</a>
    </div>
    <p>Expected preview: 2 projects, 3 students, 4 matched student assignments, 2 mentor assignments, 1 skipped assignment, 3 warnings and 0 errors.</p>
    <p>Use these files only in a fictional development database. For real reports, select the intended semester in EduSourced and verify the export type and filters with your EPICS administrator.</p>
  </section>
</template>
<style scoped>
.examples{border:1px solid #dce5de;border-radius:10px;padding:20px;margin:20px 0;background:#f7faf8;color:#154734;} h3{font-size:17px;font-weight:700;} p,li{font-size:14px;line-height:1.6;margin:8px 0;} ol{list-style:decimal;padding-left:20px;} .links{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px;margin:14px 0;} a{border:1px solid #aebdb4;border-radius:7px;padding:10px;background:white;color:#154734;text-decoration:underline;font-size:14px;}
</style>
