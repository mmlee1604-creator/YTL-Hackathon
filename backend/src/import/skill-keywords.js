// Keywords (English + Malay) used to decide which skills a course teaches.
// Matching is case-insensitive and anchored at the start of a word, so "elektrik" also matches
// "elektrikal". A trailing "!" means the whole word only (short terms like "sql", "css").
// Edit freely, then re-run `node scripts/map-course-skills.mjs`.
export const skillKeywords = {
  excel: ['microsoft excel', 'ms excel', 'excel spreadsheet', 'spreadsheet', 'hamparan elektronik', 'microsoft office', 'ms office', 'microsoft', 'aplikasi komputer', 'computer application'],
  python: ['python', 'pengaturcaraan python'],
  sql: ['sql!', 'mysql', 'pangkalan data', 'database', 'postgresql'],
  'data-viz': ['visualisasi data', 'data visuali', 'dashboard', 'power bi', 'tableau', 'analitik data', 'data analy', 'analisis data'],
  web: ['html!', 'css!', 'laman web', 'web design', 'reka bentuk web', 'pembangunan web', 'web development', 'website', 'web developer'],
  javascript: [
    'javascript', 'node.js', 'react!', 'jquery',
    'mobile application', 'mobile app', 'aplikasi mudah alih',
    'android!', 'android studio', 'ios!', 'flutter', 'react native',
    'pembangunan aplikasi mudah alih', 'app development', 'kotlin', 'swift!'
  ],
  communication: ['kemahiran komunikasi', 'communication skills', 'komunikasi berkesan', 'effective communication', 'communicate effectively', 'good communication', 'strong communication', 'teamwork and communication', 'kepimpinan, komunikasi', 'soft skills', 'kemahiran insaniah', 'public speaking', 'pengucapan awam', 'presentation skills', 'pembentangan'],
  teamwork: ['kerja berpasukan', 'kerja pasukan', 'bekerja secara berpasukan', 'secara berpasukan', 'teamwork', 'team work', 'inclusive teams', 'member and leader in a team', 'technical team', 'team leader', 'work in a team', 'work as a team'],
  troubleshoot: ['troubleshoot', 'penyelesaian masalah teknikal', 'menyelesaikan masalah', 'mengesan kerosakan', 'pengesanan kerosakan', 'analisa kerosakan', 'analisis kerosakan', 'diagnose', 'diagnosing', 'diagnosis', 'mendiagnosis', 'kerosakan', 'baikpulih', 'fault analysis', 'fault detection', 'fault finding', 'faulty', 'faults'],
  reporting: ['pelaporan', 'penyediaan laporan', 'menyediakan laporan', 'menulis laporan', 'menjana laporan', 'laporan ujian', 'laporan pemeriksaan', 'report writing', 'write effective reports', 'effective reports', 'test report', 'inspection report', 'technical report', 'reports', 'reporting', 'dokumentasi', 'documentation'],
  marketing: ['pemasaran', 'marketing', 'media sosial', 'social media', 'jenama', 'branding', 'e-dagang', 'e-commerce'],
  content: ['penulisan kandungan', 'content writing', 'copywriting', 'penulisan kreatif', 'kandungan digital', 'penulisan', 'pembuatan video', 'multimedia'],
  tools: ['alat tangan', 'peralatan tangan', 'perkakas', 'hand tool', 'power tool', 'kerja bengkel', 'bengkel', 'pemesinan', 'machining', 'kimpalan', 'welding', 'pertukangan'],
  auto: ['automotif', 'automotive', 'kenderaan', 'vehicle', 'motosikal', 'motorcycle', 'enjin', 'engine!', 'engines!', 'kereta'],
  electrical: ['elektrik', 'electrical', 'litar', 'circuit', 'pendawaian', 'wiring', 'voltan', 'kuasa elektrik', 'elektronik', 'electronic'],
  safety: ['keselamatan', 'safety', 'osha', 'niosh', 'k3!', 'keselamatan dan kesihatan', 'ppe!', 'bahaya', 'hazard'],
  sensors: ['sensor', 'pengesan', 'instrumentasi', 'instrumentation', 'mekatronik', 'mechatronic', 'automasi', 'automation', 'plc!', 'pengawal logik'],
  networking: ['rangkaian komputer', 'rangkaian data', 'networking', 'computer network', 'ccna', 'cisco', 'tcp/ip', 'pentadbiran rangkaian', 'sistem rangkaian']
};

// General-purpose skills are written in short phrases that are specific enough that ONE hit in the
// description/career text is enough. Their keywords must not be bare words like 'komunikasi'
// (which also names telecommunication courses). Other skills need two distinct keyword hits in the text.
export const singleHitSkills = new Set(['excel', 'communication', 'teamwork', 'troubleshoot', 'reporting']);

// Skills whose keywords are matched on the course NAME as well as text (all skills except soft skills,
// where a course name rarely says anything about the skill).
export const textOnlySkills = new Set(['communication', 'teamwork', 'reporting', 'excel']);

const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const matchers = Object.fromEntries(Object.entries(skillKeywords).map(([skillId, words]) => [
  skillId,
  words.map(word => {
    const exact = word.endsWith('!');
    const core = exact ? word.slice(0, -1) : word;
    return { word: core, pattern: new RegExp(`(?<![a-z0-9])${escape(core)}${exact ? '(?![a-z0-9])' : ''}`, 'i') };
  })
]));

export function buildCourseSkillLinks(courses, translations = {}) {
  const rows = [];
  for (const course of courses) {
    const translated = translations[course.id] ?? {};
    const name = `${course.name_ms ?? ''} ${translated.name_en ?? ''}`;
    const body = [
      course.description_ms,
      translated.description_en,
      course.career_prospects_ms,
      translated.career_prospects_en
    ].filter(Boolean).join('\n');

    for (const [skillId, list] of Object.entries(matchers)) {
      const nameHit = textOnlySkills.has(skillId) ? null : list.find(matcher => matcher.pattern.test(name));
      const bodyHits = list.filter(matcher => matcher.pattern.test(body));
      const distinct = new Set(bodyHits.map(matcher => matcher.word));
      if (nameHit || distinct.size >= (singleHitSkills.has(skillId) ? 1 : 2)) {
        rows.push({
          course_id: course.id,
          skill_id: skillId,
          matched_by: nameHit ? 'keyword:name' : 'keyword:text'
        });
      }
    }
  }
  return rows;
}
