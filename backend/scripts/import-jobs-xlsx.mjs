import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import { createClient } from '@supabase/supabase-js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workbookPath = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(root, '..', 'jobs-catalogue-1000.xlsx');

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
if (!supabaseUrl || !serviceRoleKey) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
}

const skillIds = {
  'Excel': 'excel',
  'Python': 'python',
  'SQL': 'sql',
  'Data Visualisation': 'data-viz',
  'HTML/CSS': 'web',
  'JavaScript': 'javascript',
  'Communication': 'communication',
  'Teamwork': 'teamwork',
  'Troubleshooting': 'troubleshoot',
  'Reporting': 'reporting',
  'Digital Marketing': 'marketing',
  'Content Writing': 'content',
  'Mechanical Tools': 'tools',
  'Automotive Maintenance': 'auto',
  'Basic Electrical': 'electrical',
  'Safety Practices': 'safety',
  'Sensors': 'sensors',
  'Computer Networking': 'networking'
};

const interestIds = {
  'Data & analytics': 'data',
  'Technology': 'technology',
  'Business & operations': 'business',
  'Creative & marketing': 'creative',
  'Automotive': 'automotive',
  'Mechanical': 'mechanical',
  'Electronics': 'electronics'
};

const employerIds = new Map([
  ['Pos Malaysia', 'posmalaysia'], ['PETRONAS', 'petronas'], ['Sime Darby', 'simedarby'],
  ['DHL', 'dhl'], ['Infineon', 'infineon'], ['Proton', 'proton'], ['Top Glove', 'topglove'],
  ['Shopee', 'shopee'], ['CIMB', 'cimb'], ['Maybank', 'maybank'], ['Grab', 'grab'],
  ['TM', 'tm'], ['Maxis', 'maxis'], ['CelcomDigi', 'celcomdigi'], ['Lazada', 'lazada'],
  ['Toyota', 'toyota'], ['Perodua', 'perodua'], ['Daikin', 'daikin'], ['Astro', 'astro'],
  ["Touch 'n Go", 'touchngo']
]);

const text = value => value == null ? '' : String(value).trim();
const splitPipe = value => text(value).split('|').map(item => item.trim()).filter(Boolean);
const number = value => value == null || value === '' ? null : Number(value);

function chunk(items, size) {
  const batches = [];
  for (let index = 0; index < items.length; index += size) {
    batches.push(items.slice(index, index + size));
  }
  return batches;
}

async function upsertRows(table, rows, options) {
  for (const batch of chunk(rows, 500)) {
    const { error } = await supabase.from(table).upsert(batch, options);
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

async function insertRows(table, rows) {
  for (const batch of chunk(rows, 500)) {
    const { error } = await supabase.from(table).insert(batch);
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

const workbook = new ExcelJS.Workbook();
await workbook.xlsx.readFile(workbookPath);

const jobsSheet = workbook.getWorksheet('Jobs');
const requirementsSheet = workbook.getWorksheet('Job Requirements');
if (!jobsSheet || !requirementsSheet) {
  throw new Error('Workbook must contain "Jobs" and "Job Requirements" sheets.');
}

const requirementsByJob = new Map();
for (let rowNumber = 5; rowNumber <= requirementsSheet.rowCount; rowNumber += 1) {
  const row = requirementsSheet.getRow(rowNumber);
  const jobId = text(row.getCell(2).value);
  if (!jobId) continue;
  const requirements = [];
  for (const base of [4, 7, 10, 13, 16, 19]) {
    const skillName = text(row.getCell(base).value);
    const level = number(row.getCell(base + 1).value);
    const weight = number(row.getCell(base + 2).value);
    const skillId = skillIds[skillName];
    if (skillId && level != null && weight != null) {
      requirements.push({ job_id: jobId, skill_id: skillId, level, weight });
    }
  }
  requirementsByJob.set(jobId, requirements);
}

const jobs = [];
for (let rowNumber = 5; rowNumber <= jobsSheet.rowCount; rowNumber += 1) {
  const row = jobsSheet.getRow(rowNumber);
  const id = text(row.getCell(2).value);
  if (!id) continue;
  jobs.push({
    id,
    title: text(row.getCell(3).value),
    category: text(row.getCell(4).value),
    sector: text(row.getCell(5).value),
    icon: text(row.getCell(6).value),
    summary: text(row.getCell(7).value),
    qualification: text(row.getCell(9).value),
    holland_code: text(row.getCell(13).value) || null
  });
}

if (jobs.length !== 1000) {
  throw new Error(`Expected 1000 jobs in the workbook, found ${jobs.length}.`);
}

const responsibilities = [];
const progression = [];
const projects = [];
const employers = [];
const tags = [];
for (let rowNumber = 5; rowNumber <= jobsSheet.rowCount; rowNumber += 1) {
  const row = jobsSheet.getRow(rowNumber);
  const jobId = text(row.getCell(2).value);
  if (!jobId) continue;

  splitPipe(row.getCell(8).value).forEach((item, position) => {
    responsibilities.push({ job_id: jobId, position, text: item });
  });
  splitPipe(row.getCell(10).value).forEach((title, position) => {
    progression.push({ job_id: jobId, position, title });
  });
  splitPipe(row.getCell(12).value).forEach(tagName => {
    const interestId = interestIds[tagName];
    if (interestId) tags.push({ job_id: jobId, interest_id: interestId });
  });
  splitPipe(row.getCell(14).value).forEach((name, position) => {
    employers.push({ job_id: jobId, position, employer_id: employerIds.get(name) || name.toLowerCase().replace(/[^a-z0-9]+/g, '') });
  });
  splitPipe(row.getCell(15).value).forEach((brief, position) => {
    projects.push({ job_id: jobId, position, brief });
  });
}

const jobIds = jobs.map(job => job.id);
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false }
});

await upsertRows('jobs', jobs, { onConflict: 'id' });

for (const batch of chunk(jobIds, 500)) {
  for (const table of ['job_requirements', 'job_tags', 'job_responsibilities', 'job_progression', 'job_projects', 'job_employers']) {
    const { error } = await supabase.from(table).delete().in('job_id', batch);
    if (error) throw new Error(`delete ${table}: ${error.message}`);
  }
}

await insertRows('job_requirements', [...requirementsByJob.values()].flat());
await insertRows('job_tags', tags);
await insertRows('job_responsibilities', responsibilities);
await insertRows('job_progression', progression);
await insertRows('job_projects', projects);
await insertRows('job_employers', employers);

const { count, error } = await supabase
  .from('jobs')
  .select('id', { count: 'exact', head: true });
if (error) throw new Error(`jobs count: ${error.message}`);

console.log(`Imported ${jobs.length} jobs.`);
console.log(`Supabase jobs table now contains ${count} rows.`);
