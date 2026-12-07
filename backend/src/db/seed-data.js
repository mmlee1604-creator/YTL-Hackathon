export const evidenceLegend = [
  'No evidence in profile',
  'Mentioned without supporting details',
  'Coursework or introductory training',
  'Demonstrated in a project',
  'Demonstrated in substantial work',
  'Independently verified or assessed evidence'
];

export const locationCatalog = [
  { id: 'kuala-lumpur', name: 'Kuala Lumpur', atlasCode: 'KUL', position: 0 },
  { id: 'selangor', name: 'Selangor', atlasCode: 'SEL', position: 1 },
  { id: 'penang', name: 'Penang', atlasCode: 'PNG', position: 2 },
  { id: 'johor', name: 'Johor', atlasCode: 'JHR', position: 3 },
  { id: 'perak', name: 'Perak', atlasCode: 'PRK', position: 4 },
  { id: 'kedah', name: 'Kedah', atlasCode: 'KDH', position: 5 },
  { id: 'kelantan', name: 'Kelantan', atlasCode: 'KTN', position: 6 },
  { id: 'melaka', name: 'Melaka', atlasCode: 'MLK', position: 7 },
  { id: 'negeri-sembilan', name: 'Negeri Sembilan', atlasCode: 'NSN', position: 8 },
  { id: 'pahang', name: 'Pahang', atlasCode: 'PHG', position: 9 },
  { id: 'perlis', name: 'Perlis', atlasCode: 'PLS', position: 10 },
  { id: 'sabah', name: 'Sabah', atlasCode: 'SBH', position: 11 },
  { id: 'sarawak', name: 'Sarawak', atlasCode: 'SWK', position: 12 },
  { id: 'terengganu', name: 'Terengganu', atlasCode: 'TRG', position: 13 },
  { id: 'labuan', name: 'Labuan', atlasCode: null, position: 14 },
  { id: 'putrajaya', name: 'Putrajaya', atlasCode: null, position: 15 },
  { id: 'remote', name: 'Remote', atlasCode: null, position: 16 }
];
export const locations = locationCatalog.map(item => item.name);
export const learningModes = ['Online', 'In person', 'Hybrid'];
export const budgets = ['RM0–RM500', 'RM501–RM1,500', 'Flexible'];
export const learningHours = [3, 5, 8, 12];
export const qualifications = ['SPM', 'Certificate', 'Diploma', 'Degree', 'Other'];

export const interests = [
  { id: 'data', label: 'Data & analytics' },
  { id: 'technology', label: 'Technology' },
  { id: 'business', label: 'Business & operations' },
  { id: 'creative', label: 'Creative & marketing' },
  { id: 'automotive', label: 'Automotive' },
  { id: 'mechanical', label: 'Mechanical' },
  { id: 'electronics', label: 'Electronics' }
];

export const skills = [
  ['excel', 'Excel', 'Digital', 'Organise, analyse and present information using spreadsheets.'],
  ['python', 'Python', 'Technical', 'Write scripts for automation, cleaning or analysis.'],
  ['sql', 'SQL', 'Technical', 'Query and work with relational databases.'],
  ['data-viz', 'Data Visualisation', 'Analytical', 'Turn data into clear charts and dashboards.'],
  ['web', 'HTML/CSS', 'Technical', 'Build and style accessible pages for the web.'],
  ['javascript', 'JavaScript', 'Technical', 'Add behaviour and interactivity to web pages.'],
  ['communication', 'Communication', 'Communication', 'Explain findings clearly and adapt to different audiences.'],
  ['teamwork', 'Teamwork', 'Teamwork', 'Coordinate work and contribute to shared outcomes.'],
  ['troubleshoot', 'Troubleshooting', 'Analytical', 'Identify causes of problems and test fixes systematically.'],
  ['reporting', 'Reporting', 'Analytical', 'Summarise progress, results and decisions clearly.'],
  ['marketing', 'Digital Marketing', 'Digital', 'Plan, measure and improve digital campaigns.'],
  ['content', 'Content Writing', 'Communication', 'Write clear audience-focused communications.'],
  ['tools', 'Mechanical Tools', 'Technical', 'Identify and use the appropriate tools for basic mechanical tasks.'],
  ['auto', 'Automotive Maintenance', 'Technical', 'Follow routine service and inspection procedures under supervision.'],
  ['electrical', 'Basic Electrical', 'Technical', 'Recognise basic electrical components and circuit behaviour.'],
  ['safety', 'Safety Practices', 'Technical', 'Identify hazards and follow appropriate workplace safety procedures.'],
  ['sensors', 'Sensors', 'Technical', 'Recognise basic sensors and interpret simple readings under supervision.'],
  ['networking', 'Computer Networking', 'Digital', 'Identify basic network components and common connectivity issues.']
].map(([id, name, category, description]) => ({ id, name, category, description }));

export const personas = {
  aina: {
    key: 'aina',
    name: 'Aina Rahman',
    initials: 'AR',
    headline: 'IT diploma graduate',
    mbti: 'INFJ',
    holland: [],
    qualification: 'Diploma',
    fieldOfStudy: 'Information Technology',
    location: 'Selangor',
    experience: 'Helped a campus society maintain monthly reports and supported a small office with part-time administrative work.',
    projects: 'Built a campus attendance spreadsheet and report. Created a basic responsive site and practised Python in coursework.',
    interests: ['data', 'technology'],
    budget: 'RM0–RM500',
    weeklyHours: 5,
    learningMode: 'Online',
    targetJobId: 'junior-data-analyst',
    scores: { excel: 4, python: 2, sql: 1, 'data-viz': 1, web: 3, communication: 3, teamwork: 4, troubleshoot: 2, reporting: 3, marketing: 1 }
  },
  amir: {
    key: 'amir',
    name: 'Amir Hakim',
    initials: 'AH',
    headline: 'SPM leaver with workshop experience',
    mbti: 'ISTP',
    holland: [],
    qualification: 'SPM',
    fieldOfStudy: 'General studies',
    location: 'Perak',
    experience: 'Assisted at a family motorcycle workshop in Perak under supervision, organising tools and helping document service jobs.',
    projects: 'Prepared a routine service checklist, logged recurring faults and observed basic electrical and sensor checks.',
    interests: ['automotive', 'mechanical', 'electronics'],
    budget: 'RM0–RM500',
    weeklyHours: 8,
    learningMode: 'In person',
    targetJobId: 'automotive-technician',
    scores: { tools: 4, troubleshoot: 3, auto: 3, electrical: 2, safety: 2, sensors: 1, communication: 3, teamwork: 3, excel: 1, sql: 0 }
  }
};

export const jobs = [
  {
    id: 'junior-data-analyst', title: 'Junior Data Analyst', category: 'Technology', sector: 'Technology & Data', icon: 'chart',
    summary: 'Turn raw data into reports that help teams make day-to-day decisions.',
    responsibilities: ['Clean and check datasets', 'Build reports and simple dashboards', 'Present findings to colleagues'],
    qualification: 'A relevant diploma, degree or demonstrated equivalent skills. Employers set their own criteria.',
    progression: ['Junior Data Analyst', 'Data Analyst', 'Analytics Lead'],
    requirements: [['excel', 4, 0.20], ['sql', 4, 0.30], ['python', 3, 0.15], ['data-viz', 4, 0.25], ['communication', 3, 0.10]],
    tags: ['data', 'technology'],
    hollandCode: 'ICR',
    employers: ['petronas', 'maybank', 'grab'],
    project: ['Analyse a public Malaysian dataset and build a one-page dashboard.', 'Write a short analysis explaining three findings and one limitation.']
  },
  {
    id: 'business-intelligence-analyst', title: 'Business Intelligence Analyst', category: 'Technology', sector: 'Technology & Data', icon: 'chart',
    summary: 'Translate business questions into metrics, dashboards and regular performance reports.',
    responsibilities: ['Define operational metrics', 'Build reusable dashboards', 'Check and document data quality'],
    qualification: 'Relevant analytics or business studies and a portfolio of reporting work are typical examples.',
    progression: ['BI Associate', 'BI Analyst', 'BI Lead'],
    requirements: [['sql', 4, 0.30], ['data-viz', 5, 0.25], ['reporting', 4, 0.20], ['excel', 4, 0.15], ['communication', 4, 0.10]],
    tags: ['data', 'business'],
    hollandCode: 'ICE',
    employers: ['cimb', 'touchngo', 'shopee'],
    project: ['Build an operations dashboard from a fictional sales dataset.', 'Document how each metric is calculated and checked.']
  },
  {
    id: 'frontend-web-developer', title: 'Frontend Web Developer', category: 'Technology', sector: 'Web & Software', icon: 'code',
    summary: 'Build responsive interfaces and make websites usable across devices.',
    responsibilities: ['Implement website layouts', 'Build interactive forms', 'Test accessibility and responsive behaviour'],
    qualification: 'A relevant qualification or a demonstrable web portfolio is a typical starting point.',
    progression: ['Junior Frontend Developer', 'Frontend Developer', 'UI Engineer'],
    requirements: [['web', 4, 0.35], ['javascript', 4, 0.25], ['troubleshoot', 3, 0.15], ['teamwork', 3, 0.15], ['communication', 3, 0.10]],
    tags: ['technology', 'creative'],
    hollandCode: 'ICA',
    employers: ['grab', 'shopee', 'touchngo'],
    project: ['Build a responsive portfolio with an accessible form.', 'Test it with a keyboard and on a narrow screen, then record your fixes.']
  },
  {
    id: 'it-support-technician', title: 'IT Support Technician', category: 'Technology', sector: 'IT Services', icon: 'monitor',
    summary: 'Help people solve device and connectivity issues and document recurring problems.',
    responsibilities: ['Diagnose basic incidents', 'Set up workstations', 'Maintain support documentation'],
    qualification: 'A relevant certificate or diploma and practical troubleshooting examples can support an application.',
    progression: ['IT Support Technician', 'Support Specialist', 'Systems Administrator'],
    requirements: [['troubleshoot', 4, 0.30], ['networking', 3, 0.15], ['communication', 4, 0.25], ['teamwork', 3, 0.20], ['electrical', 2, 0.10]],
    tags: ['technology', 'electronics'],
    hollandCode: 'CRI',
    employers: ['tm', 'celcomdigi', 'maxis'],
    project: ['Create a troubleshooting knowledge base for three common support tickets.', 'Include reproducible checks, outcomes and escalation notes.']
  },
  {
    id: 'digital-marketing-executive', title: 'Digital Marketing Executive', category: 'Creative', sector: 'Marketing & Media', icon: 'spark',
    summary: 'Plan content and track how digital campaigns perform.',
    responsibilities: ['Plan social content', 'Review campaign metrics', 'Report and test improvements'],
    qualification: 'A communications or business qualification, or sample campaigns showing practical skills.',
    progression: ['Digital Marketing Assistant', 'Digital Marketing Executive', 'Campaign Lead'],
    requirements: [['marketing', 4, 0.35], ['content', 4, 0.20], ['reporting', 3, 0.15], ['excel', 3, 0.15], ['communication', 3, 0.15]],
    tags: ['creative', 'business'],
    hollandCode: 'ECA',
    employers: ['shopee', 'lazada', 'astro'],
    project: ['Draft a two-week sample campaign for a fictional local business.', 'Analyse the example campaign results and explain what you would change.']
  },
  {
    id: 'operations-coordinator', title: 'Operations Coordinator', category: 'Business', sector: 'Business Operations', icon: 'briefcase',
    summary: 'Keep daily work organised through scheduling, tracking and reporting.',
    responsibilities: ['Maintain operational trackers', 'Coordinate handoffs and schedules', 'Flag delays and report progress'],
    qualification: 'Business or administrative studies and examples of organised project work can be relevant.',
    progression: ['Operations Assistant', 'Operations Coordinator', 'Operations Lead'],
    requirements: [['excel', 5, 0.25], ['reporting', 4, 0.25], ['teamwork', 4, 0.20], ['communication', 4, 0.20], ['troubleshoot', 3, 0.10]],
    tags: ['business', 'data'],
    hollandCode: 'ECS',
    employers: ['dhl', 'posmalaysia', 'simedarby'],
    project: ['Build a stock or service tracker for a fictional small business.', 'Summarise late handoffs and propose a change to the process.']
  },
  {
    id: 'automotive-technician', title: 'Automotive Technician', category: 'Engineering', sector: 'Automotive & TVET', icon: 'wrench',
    summary: 'Inspect vehicles, support routine servicing and document diagnostic work.',
    responsibilities: ['Perform supervised service checks', 'Record symptoms and observations', 'Follow workshop safety procedures'],
    qualification: 'Employers may require a relevant SKM or equivalent training. Check qualification and supervision requirements for the work.',
    progression: ['Workshop Assistant', 'Automotive Technician', 'Diagnostic Technician'],
    requirements: [['tools', 4, 0.20], ['auto', 3, 0.25], ['safety', 4, 0.20], ['electrical', 4, 0.15], ['troubleshoot', 4, 0.10], ['sensors', 3, 0.10]],
    tags: ['automotive', 'mechanical', 'electronics'],
    hollandCode: 'RCI',
    employers: ['perodua', 'proton', 'toyota'],
    project: ['With a qualified supervisor, observe a routine diagnostic exercise and record the symptoms and checks.', 'Prepare a service checklist for supervisor review, including hazards and when to stop and escalate.']
  },
  {
    id: 'industrial-maintenance-technician', title: 'Industrial Maintenance Technician', category: 'Engineering', sector: 'Manufacturing & TVET', icon: 'wrench',
    summary: 'Support preventive maintenance and document equipment issues in a manufacturing setting.',
    responsibilities: ['Assist preventive maintenance', 'Record faults and inspection results', 'Follow site safety and escalation rules'],
    qualification: 'A relevant SKM or technical diploma may be expected. Confirm the training and authorisation needed for practical work.',
    progression: ['Maintenance Assistant', 'Maintenance Technician', 'Maintenance Supervisor'],
    requirements: [['tools', 4, 0.20], ['safety', 5, 0.25], ['electrical', 4, 0.20], ['sensors', 3, 0.15], ['troubleshoot', 4, 0.15], ['teamwork', 3, 0.05]],
    tags: ['mechanical', 'electronics'],
    hollandCode: 'RIC',
    employers: ['topglove', 'infineon', 'daikin'],
    project: ['Draw a preventive maintenance schedule for sample equipment.', 'With a supervisor, review a simulated inspection log and identify escalation points.']
  }
].map(job => ({
  ...job,
  requirements: job.requirements.map(([skillId, level, weight]) => ({ skillId, level, weight }))
}));

export const providers = [
  { id: 'elatih', name: 'HRD Corp e-LATiH', url: 'https://elatih.hrdcorp.gov.my/' },
  { id: 'tvet', name: 'UP_TVET', url: 'https://mohon.tvet.gov.my/' },
  { id: 'future', name: 'MYFutureJobs / PERKESO', url: 'https://myfuturejobs.gov.my/training-programmes/' },
  { id: 'mahir', name: 'MyMahir · TalentCorp', url: 'https://www.mymahir.my/' },
  { id: 'spike', name: 'MySPIKE / NOSS', url: 'https://myspike.tvet.gov.my/platform/pekerja' }
];

export const courses = [
  ['sql-foundations', 'SQL Foundations', 'elatih', ['sql'], 'Online', 'Online', 2, 4],
  ['dashboard-design', 'Data Analysis & Dashboard Design', 'mahir', ['data-viz', 'excel', 'python'], 'Online', 'Online', 3, 5],
  ['frontend-basics', 'Responsive Websites & JavaScript', 'elatih', ['web', 'javascript'], 'Online', 'Online', 3, 6],
  ['it-support', 'IT Support & Network Fundamentals', 'future', ['networking', 'troubleshoot'], 'Hybrid', 'Kuala Lumpur', 3, 6],
  ['campaign-measurement', 'Digital Campaign Measurement', 'mahir', ['marketing', 'content', 'reporting'], 'Online', 'Online', 2, 4],
  ['workplace-reporting', 'Workplace Communication & Reporting', 'future', ['communication', 'reporting', 'teamwork'], 'Hybrid', 'Selangor', 2, 4],
  ['vehicle-service', 'Vehicle Servicing & Diagnostics', 'tvet', ['auto', 'electrical', 'sensors', 'troubleshoot'], 'In person', 'Perak', 4, 8],
  ['workshop-safety', 'Workshop Safety Fundamentals', 'spike', ['safety', 'tools'], 'In person', 'Perak', 2, 4],
  ['industrial-systems', 'Industrial Electrical & Sensor Basics', 'tvet', ['electrical', 'sensors', 'safety'], 'In person', 'Penang', 4, 8],
  ['spreadsheet-workflows', 'Spreadsheet Workflows for Operations', 'elatih', ['excel', 'reporting'], 'Online', 'Online', 2, 3]
].map(([id, title, providerId, skillIds, mode, location, minWeeks, maxWeeks]) => ({
  id, title, providerId, skillIds, mode, location, minWeeks, maxWeeks, isIllustrative: true, fee: null
}));

export const atlasClusters = [
  {
    id: 'semi', name: 'Semiconductor & E&E', sector: 'semiconductor',
    tvetPathway: 'Penang Skills Development Centre (PSDC)', color: '#3b82f6',
    companies: ['Intel Malaysia', 'Infineon', 'Inari Amertron', 'ViTrox', 'Greatech', 'Osram Opto', 'Micron'],
    institutions: ['Penang Skills Dev. Centre', 'German-Malaysian Institute', 'Politeknik Seberang Perai', 'British Malaysian Institute']
  },
  {
    id: 'soft', name: 'Software & Data', sector: 'software',
    tvetPathway: 'TVET diploma + HRD Corp coding bootcamps', color: '#22d3ee',
    companies: ['Grab', 'GXBank', 'Setel', 'iPay88', 'MoneyLion', 'Fusionex', 'Aerodyne'],
    institutions: ['APU', 'HRD Corp bootcamps', 'Politeknik Kuala Lumpur', 'ADTEC Shah Alam']
  },
  {
    id: 'media', name: 'Digital Media & Content', sector: 'digitalmedia',
    tvetPathway: 'Creative multimedia TVET / MyDigital', color: '#8b5cf6',
    companies: ['Astro', 'Media Prima', 'Lemon Sky Studios', "Les' Copaque", 'Primeworks', 'Lion Studios'],
    institutions: ['The One Academy', 'Multimedia University', 'IACT College', 'Politeknik (multimedia)']
  },
  {
    id: 'logi', name: 'Logistics & Supply Chain', sector: 'logistics',
    tvetPathway: 'Port & warehousing NOSS pathways', color: '#f59e0b',
    companies: ['Pos Malaysia', 'GDex', 'J&T Express', 'Westports', 'MMC Logistics', 'DHL Malaysia'],
    institutions: ['ALAM Melaka', 'Netherlands Maritime Inst.', 'Politeknik (logistics)', 'MARA Skills']
  },
  {
    id: 'auto', name: 'Automotive & Mechanical', sector: 'automotive',
    tvetPathway: 'ADTEC / automotive NOSS certification', color: '#ec4899',
    companies: ['Proton', 'Perodua', 'UMW Toyota', 'Honda Malaysia', 'Sime Darby Motors'],
    institutions: ['ADTEC', 'IKBN', 'Politeknik (automotive)', 'Proton Academy']
  },
  {
    id: 'oil', name: 'Oil, Gas & Energy', sector: 'oilgas',
    tvetPathway: 'INSTEP / energy-sector TVET', color: '#ef4444',
    companies: ['Petronas', 'Shell Malaysia', 'Sapura Energy', 'Dialog Group', 'Bumi Armada'],
    institutions: ['INSTEP', 'Univ. Teknologi PETRONAS', 'Kolej Kemahiran Tinggi MARA', 'Politeknik (O&G)']
  },
  {
    id: 'hosp', name: 'Hospitality & Tourism', sector: 'hospitality',
    tvetPathway: 'Tourism & culinary TVET institutes', color: '#10b981',
    companies: ['Genting', 'Shangri-La', 'Sunway Resort', 'YTL Hotels', 'Berjaya Hotels'],
    institutions: ["Taylor's Culinary", 'KDU Hospitality', 'IKBN Hospitality', 'Politeknik (tourism)']
  },
  {
    id: 'health', name: 'Healthcare Support', sector: 'healthcare',
    tvetPathway: 'Allied-health TVET / assistant nursing', color: '#eab308',
    companies: ['KPJ Healthcare', 'IHH Pantai', 'Columbia Asia', 'Sunway Medical', 'BP Healthcare'],
    institutions: ['MARA Nursing College', 'Allied Health College', 'Politeknik (health)', 'KPJ Uni College']
  },
  {
    id: 'cons', name: 'Construction & Built Env.', sector: 'construction',
    tvetPathway: 'CIDB accredited training', color: '#94a3b8',
    companies: ['Gamuda', 'IJM', 'Sunway Construction', 'WCT Holdings', 'MRCB'],
    institutions: ['CIDB Academy', 'IKBN Construction', 'Politeknik (civil)', 'ABM']
  },
  {
    id: 'agri', name: 'Agriculture & Agrotech', sector: 'agriculture',
    tvetPathway: 'Agropolitan / agrotech TVET', color: '#84cc16',
    companies: ['Sime Darby Plantation', 'FGV Holdings', 'IOI Corporation', 'KL Kepong'],
    institutions: ['TVET Agropolitan', 'Politeknik (agro)', 'IKBN Agro', 'Univ. Putra extension']
  }
].map((cluster, position) => ({ ...cluster, position }));

const atlasNormByState = {
  PLS: { semi: [14, 9], soft: [7, 4], media: [7, 10], logi: [6, 6], auto: [12, 8], oil: [18, 15], hosp: [11, 15], health: [15, 11], cons: [9, 14], agri: [39, 30] },
  KDH: { semi: [71, 77], soft: [20, 11], media: [17, 18], logi: [27, 26], auto: [25, 21], oil: [37, 35], hosp: [24, 32], health: [27, 23], cons: [30, 39], agri: [56, 89] },
  PNG: { semi: [86, 100], soft: [44, 28], media: [31, 37], logi: [33, 34], auto: [29, 34], oil: [43, 32], hosp: [69, 69], health: [49, 41], cons: [25, 29], agri: [39, 58] },
  PRK: { semi: [66, 37], soft: [19, 12], media: [19, 20], logi: [18, 18], auto: [47, 34], oil: [41, 38], hosp: [36, 57], health: [32, 28], cons: [42, 42], agri: [100, 71] },
  KTN: { semi: [30, 26], soft: [24, 10], media: [20, 17], logi: [15, 20], auto: [32, 21], oil: [36, 27], hosp: [36, 54], health: [43, 45], cons: [29, 46], agri: [91, 95] },
  TRG: { semi: [34, 28], soft: [14, 9], media: [14, 19], logi: [13, 14], auto: [21, 24], oil: [92, 75], hosp: [47, 44], health: [30, 24], cons: [24, 40], agri: [36, 60] },
  PHG: { semi: [34, 22], soft: [16, 10], media: [21, 17], logi: [21, 22], auto: [28, 27], oil: [59, 45], hosp: [49, 52], health: [26, 26], cons: [35, 39], agri: [68, 71] },
  SEL: { semi: [100, 99], soft: [100, 100], media: [100, 94], logi: [100, 100], auto: [100, 100], oil: [73, 68], hosp: [76, 100], health: [94, 100], cons: [100, 100], agri: [53, 70] },
  KUL: { semi: [63, 56], soft: [94, 82], media: [62, 100], logi: [43, 45], auto: [39, 36], oil: [57, 46], hosp: [100, 96], health: [100, 92], cons: [74, 74], agri: [43, 77] },
  NSN: { semi: [35, 21], soft: [16, 12], media: [15, 23], logi: [30, 24], auto: [71, 33], oil: [32, 24], hosp: [21, 27], health: [32, 19], cons: [31, 35], agri: [35, 46] },
  MLK: { semi: [46, 35], soft: [18, 14], media: [14, 14], logi: [19, 20], auto: [35, 27], oil: [30, 22], hosp: [33, 44], health: [21, 18], cons: [17, 19], agri: [24, 38] },
  JHR: { semi: [71, 54], soft: [42, 40], media: [33, 29], logi: [84, 99], auto: [93, 71], oil: [77, 53], hosp: [61, 97], health: [63, 46], cons: [91, 78], agri: [66, 87] },
  SWK: { semi: [37, 29], soft: [21, 13], media: [28, 24], logi: [26, 28], auto: [32, 26], oil: [100, 100], hosp: [55, 61], health: [33, 28], cons: [64, 53], agri: [67, 89] },
  SBH: { semi: [39, 29], soft: [28, 14], media: [27, 22], logi: [36, 28], auto: [40, 33], oil: [72, 72], hosp: [66, 87], health: [41, 29], cons: [51, 65], agri: [95, 100] }
};

export const atlasStateMetrics = Object.entries(atlasNormByState).flatMap(([stateId, clusters]) =>
  Object.entries(clusters).map(([clusterId, [supply, demand]]) => ({ stateId, clusterId, supply, demand }))
);

export const expectedCounts = {
  skills: 18,
  interests: 7,
  jobs: 8,
  providers: 5,
  courses: 10,
  personas: 2,
  locations: locationCatalog.length,
  atlasClusters: atlasClusters.length
};
