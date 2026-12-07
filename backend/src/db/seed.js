import { transaction } from './connection.js';
import { atlasClusters, atlasStateMetrics, interests, jobs, locationCatalog, personas, skills } from './seed-data.js';
import { validateSeedData } from './validate-seed.js';

const templateUserId = personaKey => `tpl_${personaKey}`;

const tables = [
  'task_completions', 'roadmaps', 'user_courses', 'journeys', 'profile_interests',
  'profile_skills', 'profiles', 'sessions', 'users', 'job_employers', 'job_projects', 'job_progression', 'job_responsibilities', 'job_tags',
  'job_requirements', 'jobs', 'atlas_state_metrics', 'atlas_clusters', 'locations', 'interests', 'skills'
];

export function wipeAll(db) {
  transaction(db, () => {
    for (const table of tables) db.exec(`DELETE FROM ${table};`);
  });
}

export function seed(db) {
  validateSeedData();

  transaction(db, () => {
    const insertSkill = db.prepare(`
      INSERT OR IGNORE INTO skills(id, name, category, description) VALUES(?, ?, ?, ?)
    `);
    for (const skill of skills) insertSkill.run(skill.id, skill.name, skill.category, skill.description);

    const insertInterest = db.prepare('INSERT OR IGNORE INTO interests(id, label) VALUES(?, ?)');
    for (const interest of interests) insertInterest.run(interest.id, interest.label);

    const jobColumns = new Set(db.prepare('PRAGMA table_info(jobs)').all().map(column => column.name));
    const hasHollandColumn = jobColumns.has('holland_code');
    const insertJob = hasHollandColumn ? db.prepare(`
      INSERT OR IGNORE INTO jobs(id, title, category, sector, icon, summary, qualification, holland_code)
      VALUES(?, ?, ?, ?, ?, ?, ?, ?)
    `) : db.prepare(`
      INSERT OR IGNORE INTO jobs(id, title, category, sector, icon, summary, qualification)
      VALUES(?, ?, ?, ?, ?, ?, ?)
    `);
    const insertRequirement = db.prepare(`
      INSERT OR IGNORE INTO job_requirements(job_id, skill_id, level, weight) VALUES(?, ?, ?, ?)
    `);
    const insertTag = db.prepare('INSERT OR IGNORE INTO job_tags(job_id, interest_id) VALUES(?, ?)');
    const insertResponsibility = db.prepare(`
      INSERT OR IGNORE INTO job_responsibilities(job_id, position, text) VALUES(?, ?, ?)
    `);
    const insertProgression = db.prepare(`
      INSERT OR IGNORE INTO job_progression(job_id, position, title) VALUES(?, ?, ?)
    `);
    const insertProject = db.prepare(`
      INSERT OR IGNORE INTO job_projects(job_id, position, brief) VALUES(?, ?, ?)
    `);
    const existingTables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(row => row.name));
    const insertEmployer = existingTables.has('job_employers')
      ? db.prepare('INSERT OR IGNORE INTO job_employers(job_id, position, employer_id) VALUES(?, ?, ?)')
      : null;

    for (const job of jobs) {
      if (hasHollandColumn) {
        insertJob.run(job.id, job.title, job.category, job.sector, job.icon, job.summary, job.qualification, job.hollandCode ?? null);
      } else {
        insertJob.run(job.id, job.title, job.category, job.sector, job.icon, job.summary, job.qualification);
      }
      job.requirements.forEach(req => insertRequirement.run(job.id, req.skillId, req.level, req.weight));
      job.tags.forEach(tag => insertTag.run(job.id, tag));
      job.responsibilities.forEach((text, position) => insertResponsibility.run(job.id, position, text));
      job.progression.forEach((title, position) => insertProgression.run(job.id, position, title));
      job.project.forEach((brief, position) => insertProject.run(job.id, position, brief));
      if (insertEmployer) {
        (job.employers ?? []).forEach((employerId, position) => insertEmployer.run(job.id, position, employerId));
      }
    }

    if (existingTables.has('locations')) {
      const insertLocation = db.prepare('INSERT OR IGNORE INTO locations(id, name, atlas_code, position) VALUES(?, ?, ?, ?)');
      for (const loc of locationCatalog) insertLocation.run(loc.id, loc.name, loc.atlasCode, loc.position);
    }

    if (existingTables.has('atlas_clusters') && existingTables.has('atlas_state_metrics')) {
      const insertCluster = db.prepare(`
        INSERT OR IGNORE INTO atlas_clusters(id, name, sector, tvet_pathway, color, companies_json, institutions_json, position)
        VALUES(?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const cluster of atlasClusters) {
        insertCluster.run(
          cluster.id, cluster.name, cluster.sector, cluster.tvetPathway, cluster.color,
          JSON.stringify(cluster.companies), JSON.stringify(cluster.institutions), cluster.position
        );
      }
      const insertMetric = db.prepare(`
        INSERT OR IGNORE INTO atlas_state_metrics(state_id, cluster_id, supply, demand) VALUES(?, ?, ?, ?)
      `);
      for (const metric of atlasStateMetrics) {
        insertMetric.run(metric.stateId, metric.clusterId, metric.supply, metric.demand);
      }
    }

    seedPersonaTemplates(db);
  });

  return {
    skills: db.prepare('SELECT COUNT(*) AS n FROM skills').get().n,
    interests: db.prepare('SELECT COUNT(*) AS n FROM interests').get().n,
    jobs: db.prepare('SELECT COUNT(*) AS n FROM jobs').get().n,
    personas: db.prepare("SELECT COUNT(*) AS n FROM users WHERE kind='demo_template'").get().n
  };
}

function seedPersonaTemplates(db) {
  const profileColumns = new Set(db.prepare('PRAGMA table_info(profiles)').all().map(column => column.name));
  const hasPersonalityColumns = profileColumns.has('mbti') && profileColumns.has('holland_codes_json');
  const upsertUser = db.prepare(`
    INSERT INTO users(id, kind, persona_key) VALUES(?, 'demo_template', ?)
    ON CONFLICT(id) DO UPDATE SET kind='demo_template', persona_key=excluded.persona_key, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
  `);
  const upsertProfile = hasPersonalityColumns ? db.prepare(`
    INSERT INTO profiles(user_id, name, headline, mbti, holland_codes_json, qualification, field_of_study, location, experience, projects, budget, weekly_hours, learning_mode)
    VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      name=excluded.name, headline=excluded.headline, mbti=excluded.mbti,
      holland_codes_json=excluded.holland_codes_json, qualification=excluded.qualification,
      field_of_study=excluded.field_of_study, location=excluded.location, experience=excluded.experience,
      projects=excluded.projects, budget=excluded.budget, weekly_hours=excluded.weekly_hours,
      learning_mode=excluded.learning_mode, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
  `) : db.prepare(`
    INSERT INTO profiles(user_id, name, headline, qualification, field_of_study, location, experience, projects, budget, weekly_hours, learning_mode)
    VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      name=excluded.name, headline=excluded.headline, qualification=excluded.qualification,
      field_of_study=excluded.field_of_study, location=excluded.location, experience=excluded.experience,
      projects=excluded.projects, budget=excluded.budget, weekly_hours=excluded.weekly_hours,
      learning_mode=excluded.learning_mode, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
  `);
  const upsertJourney = db.prepare(`
    INSERT INTO journeys(user_id, started, target_job_id) VALUES(?, 1, ?)
    ON CONFLICT(user_id) DO UPDATE SET started=excluded.started, target_job_id=excluded.target_job_id,
      updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
  `);
  const upsertSkill = db.prepare(`
    INSERT INTO profile_skills(user_id, skill_id, evidence_level) VALUES(?, ?, ?)
    ON CONFLICT(user_id, skill_id) DO UPDATE SET evidence_level=excluded.evidence_level,
      updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
  `);
  const insertInterest = db.prepare('INSERT OR IGNORE INTO profile_interests(user_id, interest_id) VALUES(?, ?)');
  const deleteSkills = db.prepare('DELETE FROM profile_skills WHERE user_id=?');
  const deleteInterests = db.prepare('DELETE FROM profile_interests WHERE user_id=?');

  for (const persona of Object.values(personas)) {
    const userId = templateUserId(persona.key);
    upsertUser.run(userId, persona.key);
    if (hasPersonalityColumns) {
      upsertProfile.run(
        userId, persona.name, persona.headline, persona.mbti, JSON.stringify(persona.holland),
        persona.qualification, persona.fieldOfStudy, persona.location, persona.experience, persona.projects,
        persona.budget, persona.weeklyHours, persona.learningMode
      );
    } else {
      upsertProfile.run(
        userId, persona.name, persona.headline, persona.qualification, persona.fieldOfStudy,
        persona.location, persona.experience, persona.projects, persona.budget,
        persona.weeklyHours, persona.learningMode
      );
    }
    upsertJourney.run(userId, persona.targetJobId);
    deleteSkills.run(userId);
    deleteInterests.run(userId);
    for (const [skillId, level] of Object.entries(persona.scores)) upsertSkill.run(userId, skillId, level);
    for (const interestId of persona.interests) insertInterest.run(userId, interestId);
  }
}

export { templateUserId };
