# Generates 1000 illustrative jobs in the same schema as the 8 seed jobs
# (backend/src/db/seed-data.js), with state distribution calibrated to live
# OpenDOSM labour-force statistics (lfs_qtr_state, latest quarter).
import json, math, random, re, sys, os

XLSX_SKILL_DIR = r"C:\Users\ethan\.ilmucode\cli\plugins\cache\ilmu-plugins-official\document-skills\0.1.1\skills\xlsx"
for sub in [XLSX_SKILL_DIR, os.path.join(XLSX_SKILL_DIR, "templates")]:
    if sub not in sys.path:
        sys.path.insert(0, sub)
from base import *  # design tokens + style helpers
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
from openpyxl.utils import get_column_letter

random.seed(20261207)

ROOT = r"C:\Users\ethan\OneDrive\Documents\etlaw\YTL-Hackathon-v2"

# ---------------------------------------------------------------- reference data
# 8 seed jobs, verbatim fields from backend/src/db/seed-data.js
SEED_JOBS = [
    dict(id="junior-data-analyst", title="Junior Data Analyst", category="Technology", sector="Technology & Data", icon="chart",
         summary="Turn raw data into reports that help teams make day-to-day decisions.",
         responsibilities=["Clean and check datasets", "Build reports and simple dashboards", "Present findings to colleagues"],
         qualification="A relevant diploma, degree or demonstrated equivalent skills. Employers set their own criteria.",
         progression=["Junior Data Analyst", "Data Analyst", "Analytics Lead"],
         requirements=[("excel", 4, 0.20), ("sql", 4, 0.30), ("python", 3, 0.15), ("data-viz", 4, 0.25), ("communication", 3, 0.10)],
         tags=["data", "technology"], hollandCode="ICR", employers=["petronas", "maybank", "grab"],
         project=["Analyse a public Malaysian dataset and build a one-page dashboard.", "Write a short analysis explaining three findings and one limitation."]),
    dict(id="business-intelligence-analyst", title="Business Intelligence Analyst", category="Technology", sector="Technology & Data", icon="chart",
         summary="Translate business questions into metrics, dashboards and regular performance reports.",
         responsibilities=["Define operational metrics", "Build reusable dashboards", "Check and document data quality"],
         qualification="Relevant analytics or business studies and a portfolio of reporting work are typical examples.",
         progression=["BI Associate", "BI Analyst", "BI Lead"],
         requirements=[("sql", 4, 0.30), ("data-viz", 5, 0.25), ("reporting", 4, 0.20), ("excel", 4, 0.15), ("communication", 4, 0.10)],
         tags=["data", "business"], hollandCode="ICE", employers=["cimb", "touchngo", "shopee"],
         project=["Build an operations dashboard from a fictional sales dataset.", "Document how each metric is calculated and checked."]),
    dict(id="frontend-web-developer", title="Frontend Web Developer", category="Technology", sector="Web & Software", icon="code",
         summary="Build responsive interfaces and make websites usable across devices.",
         responsibilities=["Implement website layouts", "Build interactive forms", "Test accessibility and responsive behaviour"],
         qualification="A relevant qualification or a demonstrable web portfolio is a typical starting point.",
         progression=["Junior Frontend Developer", "Frontend Developer", "UI Engineer"],
         requirements=[("web", 4, 0.35), ("javascript", 4, 0.25), ("troubleshoot", 3, 0.15), ("teamwork", 3, 0.15), ("communication", 3, 0.10)],
         tags=["technology", "creative"], hollandCode="ICA", employers=["grab", "shopee", "touchngo"],
         project=["Build a responsive portfolio with an accessible form.", "Test it with a keyboard and on a narrow screen, then record your fixes."]),
    dict(id="it-support-technician", title="IT Support Technician", category="Technology", sector="IT Services", icon="monitor",
         summary="Help people solve device and connectivity issues and document recurring problems.",
         responsibilities=["Diagnose basic incidents", "Set up workstations", "Maintain support documentation"],
         qualification="A relevant certificate or diploma and practical troubleshooting examples can support an application.",
         progression=["IT Support Technician", "Support Specialist", "Systems Administrator"],
         requirements=[("troubleshoot", 4, 0.30), ("networking", 3, 0.15), ("communication", 4, 0.25), ("teamwork", 3, 0.20), ("electrical", 2, 0.10)],
         tags=["technology", "electronics"], hollandCode="CRI", employers=["tm", "celcomdigi", "maxis"],
         project=["Create a troubleshooting knowledge base for three common support tickets.", "Include reproducible checks, outcomes and escalation notes."]),
    dict(id="digital-marketing-executive", title="Digital Marketing Executive", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Plan content and track how digital campaigns perform.",
         responsibilities=["Plan social content", "Review campaign metrics", "Report and test improvements"],
         qualification="A communications or business qualification, or sample campaigns showing practical skills.",
         progression=["Digital Marketing Assistant", "Digital Marketing Executive", "Campaign Lead"],
         requirements=[("marketing", 4, 0.35), ("content", 4, 0.20), ("reporting", 3, 0.15), ("excel", 3, 0.15), ("communication", 3, 0.15)],
         tags=["creative", "business"], hollandCode="ECA", employers=["shopee", "lazada", "astro"],
         project=["Draft a two-week sample campaign for a fictional local business.", "Analyse the example campaign results and explain what you would change."]),
    dict(id="operations-coordinator", title="Operations Coordinator", category="Business", sector="Business Operations", icon="briefcase",
         summary="Keep daily work organised through scheduling, tracking and reporting.",
         responsibilities=["Maintain operational trackers", "Coordinate handoffs and schedules", "Flag delays and report progress"],
         qualification="Business or administrative studies and examples of organised project work can be relevant.",
         progression=["Operations Assistant", "Operations Coordinator", "Operations Lead"],
         requirements=[("excel", 5, 0.25), ("reporting", 4, 0.25), ("teamwork", 4, 0.20), ("communication", 4, 0.20), ("troubleshoot", 3, 0.10)],
         tags=["business", "data"], hollandCode="ECS", employers=["dhl", "posmalaysia", "simedarby"],
         project=["Build a stock or service tracker for a fictional small business.", "Summarise late handoffs and propose a change to the process."]),
    dict(id="automotive-technician", title="Automotive Technician", category="Engineering", sector="Automotive & TVET", icon="wrench",
         summary="Inspect vehicles, support routine servicing and document diagnostic work.",
         responsibilities=["Perform supervised service checks", "Record symptoms and observations", "Follow workshop safety procedures"],
         qualification="Employers may require a relevant SKM or equivalent training. Check qualification and supervision requirements for the work.",
         progression=["Workshop Assistant", "Automotive Technician", "Diagnostic Technician"],
         requirements=[("tools", 4, 0.20), ("auto", 3, 0.25), ("safety", 4, 0.20), ("electrical", 4, 0.15), ("troubleshoot", 4, 0.10), ("sensors", 3, 0.10)],
         tags=["automotive", "mechanical", "electronics"], hollandCode="RCI", employers=["perodua", "proton", "toyota"],
         project=["With a qualified supervisor, observe a routine diagnostic exercise and record the symptoms and checks.", "Prepare a service checklist for supervisor review, including hazards and when to stop and escalate."]),
    dict(id="industrial-maintenance-technician", title="Industrial Maintenance Technician", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Support preventive maintenance and document equipment issues in a manufacturing setting.",
         responsibilities=["Assist preventive maintenance", "Record faults and inspection results", "Follow site safety and escalation rules"],
         qualification="A relevant SKM or technical diploma may be expected. Confirm the training and authorisation needed for practical work.",
         progression=["Maintenance Assistant", "Maintenance Technician", "Maintenance Supervisor"],
         requirements=[("tools", 4, 0.20), ("safety", 5, 0.25), ("electrical", 4, 0.20), ("sensors", 3, 0.15), ("troubleshoot", 4, 0.15), ("teamwork", 3, 0.05)],
         tags=["mechanical", "electronics"], hollandCode="RIC", employers=["topglove", "infineon", "daikin"],
         project=["Draw a preventive maintenance schedule for sample equipment.", "With a supervisor, review a simulated inspection log and identify escalation points."]),
]

SKILLS = {  # id -> name (from seed-data.js skills)
    "excel": "Excel", "python": "Python", "sql": "SQL", "data-viz": "Data Visualisation",
    "web": "HTML/CSS", "javascript": "JavaScript", "communication": "Communication",
    "teamwork": "Teamwork", "troubleshoot": "Troubleshooting", "reporting": "Reporting",
    "marketing": "Digital Marketing", "content": "Content Writing", "tools": "Mechanical Tools",
    "auto": "Automotive Maintenance", "electrical": "Basic Electrical", "safety": "Safety Practices",
    "sensors": "Sensors", "networking": "Computer Networking",
}

INTERESTS = {"data": "Data & analytics", "technology": "Technology", "business": "Business & operations",
             "creative": "Creative & marketing", "automotive": "Automotive", "mechanical": "Mechanical",
             "electronics": "Electronics"}

EMPLOYER_NAMES = {  # only the 20 logo-backed employers from the website
    "petronas": "PETRONAS", "maybank": "Maybank", "grab": "Grab", "cimb": "CIMB", "touchngo": "Touch 'n Go",
    "shopee": "Shopee", "tm": "TM", "celcomdigi": "CelcomDigi", "maxis": "Maxis", "lazada": "Lazada",
    "astro": "Astro", "dhl": "DHL", "posmalaysia": "Pos Malaysia", "simedarby": "Sime Darby",
    "perodua": "Perodua", "proton": "Proton", "toyota": "Toyota", "topglove": "Top Glove",
    "infineon": "Infineon", "daikin": "Daikin",
}

# State -> allowed employer ids (matched to the atlas clusters in seed-data.js,
# restricted to the employers that have logos on the website)
STATE_EMPLOYERS = {
    "KUL": ["maybank", "cimb", "grab", "shopee", "touchngo", "tm", "maxis", "lazada", "astro", "dhl", "simedarby", "petronas"],
    "SEL": ["petronas", "maybank", "grab", "cimb", "touchngo", "shopee", "tm", "celcomdigi", "maxis", "lazada", "astro", "dhl", "posmalaysia", "simedarby", "topglove", "infineon", "daikin", "proton", "perodua", "toyota"],
    "PNG": ["infineon", "topglove", "dhl", "posmalaysia", "simedarby"],
    "JHR": ["perodua", "proton", "toyota", "topglove", "simedarby", "dhl", "posmalaysia", "petronas", "shopee", "lazada", "grab"],
    "PRK": ["perodua", "proton", "simedarby", "petronas", "infineon", "topglove"],
    "KDH": ["simedarby", "topglove", "infineon", "posmalaysia", "proton"],
    "KTN": ["petronas", "posmalaysia", "simedarby"],
    "MLK": ["simedarby", "petronas", "topglove", "posmalaysia", "dhl"],
    "NSN": ["perodua", "proton", "toyota", "topglove", "dhl", "posmalaysia"],
    "PHG": ["petronas", "simedarby", "dhl", "posmalaysia"],
    "PLS": ["simedarby", "posmalaysia", "proton"],
    "SBH": ["petronas", "simedarby", "posmalaysia", "topglove"],
    "SWK": ["petronas", "simedarby", "posmalaysia", "dhl", "topglove"],
    "TRG": ["petronas", "posmalaysia", "simedarby"],
}

# ---------------------------------------------------------------- live OPENDOSM data
with open(os.path.join(ROOT, "scripts/opendosm-lfs-qtr-state.json"), encoding="utf-8") as f:
    lfs = json.load(f)
latest = max(r["date"] for r in lfs)
latest_rows = [r for r in lfs if r["date"] == latest]

# Same demand-index math as backend/src/services/dosm-service.js
STATE_BY_DOSM = {"Johor": "JHR", "Kedah": "KDH", "Kelantan": "KTN", "Melaka": "MLK",
                 "Negeri Sembilan": "NSN", "Pahang": "PHG", "Pulau Pinang": "PNG", "Perak": "PRK",
                 "Perlis": "PLS", "Selangor": "SEL", "Terengganu": "TRG", "Sabah": "SBH",
                 "Sarawak": "SWK", "W.P. Kuala Lumpur": "KUL"}

states = {}
for row in latest_rows:
    code = STATE_BY_DOSM.get(row["state"])
    if not code:
        continue
    states[code] = dict(state=row["state"].replace("W.P. ", ""), code=code, date=latest,
                        labourForce=row["lf"], employed=row["lf_employed"],
                        unemployed=row["lf_unemployed"], uRate=row["u_rate"], pRate=row["p_rate"])

avg_emp = sum(s["employed"] for s in states.values()) / len(states)
tot_lf = sum(s["labourForce"] for s in states.values())
tot_unemp = sum(s["unemployed"] for s in states.values())
national_tightness = (100 - tot_unemp / tot_lf * 100) / 100

ratios = {code: (s["employed"] / avg_emp) * (((100 - s["uRate"]) / 100) / national_tightness) * (s["pRate"] / 100 / 1)
          for code, s in states.items()}
max_ratio = max(ratios.values())
for code, s in states.items():
    s["demandIndex"] = round(min(100, ratios[code] / max_ratio * 100))

STATE_NAME = {c: s["state"] for c, s in states.items()}

# ---------------------------------------------------------------- job templates
# 125 base templates across the website's 10 atlas clusters and the seed jobs'
# sectors. Each template yields 8 variants -> 1000 rows.
# fields: title, category, sector, icon, summary, resp, qual, prog, reqs, tags, holland, skillBias
TEMPLATES = [
    # --- Software & Data / Technology & Data (seed-aligned) ---
    dict(title="Junior Data Analyst", category="Technology", sector="Technology & Data", icon="chart",
         summary="Turn raw data into reports that help teams make day-to-day decisions.",
         resp=["Clean and check datasets", "Build reports and simple dashboards", "Present findings to colleagues"],
         qual="A relevant diploma, degree or demonstrated equivalent skills. Employers set their own criteria.",
         prog=["Junior Data Analyst", "Data Analyst", "Analytics Lead"],
         reqs=[("sql", 4, 0.30), ("excel", 4, 0.20), ("data-viz", 4, 0.25), ("python", 3, 0.15), ("communication", 3, 0.10)],
         tags=["data", "technology"], holland="ICR", cluster="soft"),
    dict(title="Business Intelligence Analyst", category="Technology", sector="Technology & Data", icon="chart",
         summary="Translate business questions into metrics, dashboards and regular performance reports.",
         resp=["Define operational metrics", "Build reusable dashboards", "Check and document data quality"],
         qual="Relevant analytics or business studies and a portfolio of reporting work are typical examples.",
         prog=["BI Associate", "BI Analyst", "BI Lead"],
         reqs=[("sql", 4, 0.30), ("data-viz", 5, 0.25), ("reporting", 4, 0.20), ("excel", 4, 0.15), ("communication", 4, 0.10)],
         tags=["data", "business"], holland="ICE", cluster="soft"),
    dict(title="Data Entry and Reporting Clerk", category="Technology", sector="Technology & Data", icon="chart",
         summary="Keep business records accurate and produce routine reports for the team.",
         resp=["Enter and verify records", "Run routine reports", "Flag data inconsistencies"],
         qual="SPM with strong spreadsheet skills, or a relevant certificate, is a common starting point.",
         prog=["Data Entry Clerk", "Reporting Assistant", "Data Administrator"],
         reqs=[("excel", 4, 0.40), ("reporting", 3, 0.25), ("communication", 3, 0.15), ("teamwork", 3, 0.20)],
         tags=["data", "business"], holland="CES", cluster="soft"),
    dict(title="Junior Software Tester", category="Technology", sector="Web & Software", icon="code",
         summary="Check that software behaves as expected and log defects clearly.",
         resp=["Run test checklists", "Log defects with steps to reproduce", "Retest fixes and report results"],
         qual="A diploma in computing or demonstrated testing practice through personal projects.",
         prog=["Junior Tester", "QA Tester", "QA Analyst"],
         reqs=[("troubleshoot", 4, 0.30), ("reporting", 4, 0.25), ("javascript", 3, 0.15), ("communication", 3, 0.15), ("teamwork", 3, 0.15)],
         tags=["technology", "data"], holland="CIR", cluster="soft"),
    dict(title="Frontend Web Developer", category="Technology", sector="Web & Software", icon="code",
         summary="Build responsive interfaces and make websites usable across devices.",
         resp=["Implement website layouts", "Build interactive forms", "Test accessibility and responsive behaviour"],
         qual="A relevant qualification or a demonstrable web portfolio is a typical starting point.",
         prog=["Junior Frontend Developer", "Frontend Developer", "UI Engineer"],
         reqs=[("web", 4, 0.35), ("javascript", 4, 0.25), ("troubleshoot", 3, 0.15), ("teamwork", 3, 0.15), ("communication", 3, 0.10)],
         tags=["technology", "creative"], holland="ICA", cluster="soft"),
    dict(title="Junior Backend Developer", category="Technology", sector="Web & Software", icon="code",
         summary="Build the server logic and databases behind web applications.",
         resp=["Write simple APIs and queries", "Maintain data models", "Document how features work"],
         qual="A computing diploma or degree, or equivalent self-taught portfolio work.",
         prog=["Junior Backend Developer", "Backend Developer", "Senior Engineer"],
         reqs=[("python", 4, 0.30), ("sql", 4, 0.30), ("javascript", 3, 0.15), ("troubleshoot", 3, 0.15), ("teamwork", 3, 0.10)],
         tags=["technology", "data"], holland="IRC", cluster="soft"),
    dict(title="IT Support Technician", category="Technology", sector="IT Services", icon="monitor",
         summary="Help people solve device and connectivity issues and document recurring problems.",
         resp=["Diagnose basic incidents", "Set up workstations", "Maintain support documentation"],
         qual="A relevant certificate or diploma and practical troubleshooting examples can support an application.",
         prog=["IT Support Technician", "Support Specialist", "Systems Administrator"],
         reqs=[("troubleshoot", 4, 0.30), ("communication", 4, 0.25), ("teamwork", 3, 0.20), ("networking", 3, 0.15), ("electrical", 2, 0.10)],
         tags=["technology", "electronics"], holland="CRI", cluster="soft"),
    dict(title="Network Support Assistant", category="Technology", sector="IT Services", icon="monitor",
         summary="Support office networks and connectivity under supervision.",
         resp=["Assist with cabling and setup", "Test connectivity", "Log network incidents"],
         qual="A networking certificate or IT diploma is typical; hands-on lab practice helps.",
         prog=["Network Assistant", "Network Technician", "Network Engineer"],
         reqs=[("networking", 4, 0.35), ("troubleshoot", 4, 0.25), ("electrical", 3, 0.15), ("teamwork", 3, 0.15), ("communication", 3, 0.10)],
         tags=["technology", "electronics"], holland="RIC", cluster="soft"),
    dict(title="Systems Administrator (Junior)", category="Technology", sector="IT Services", icon="monitor",
         summary="Keep office systems and accounts running smoothly day to day.",
         resp=["Manage user accounts", "Monitor system health", "Apply routine updates and backups"],
         qual="An IT diploma plus demonstrable administration of lab or personal systems.",
         prog=["Junior Sysadmin", "Systems Administrator", "Infrastructure Lead"],
         reqs=[("networking", 4, 0.25), ("troubleshoot", 5, 0.25), ("python", 3, 0.15), ("teamwork", 3, 0.15), ("communication", 3, 0.10), ("reporting", 3, 0.10)],
         tags=["technology"], holland="RIC", cluster="soft"),
    dict(title="Junior Cloud Support Officer", category="Technology", sector="IT Services", icon="monitor",
         summary="Help teams use cloud services safely and keep usage documented.",
         resp=["Support cloud account requests", "Monitor usage and alerts", "Maintain runbooks"],
         qual="A computing qualification or a recognised cloud foundation certificate.",
         prog=["Cloud Support Officer", "Cloud Associate", "Cloud Engineer"],
         reqs=[("networking", 3, 0.25), ("python", 3, 0.20), ("reporting", 4, 0.20), ("troubleshoot", 4, 0.20), ("communication", 3, 0.15)],
         tags=["technology"], holland="CIR", cluster="soft"),
    dict(title="Data Quality Assistant", category="Technology", sector="Technology & Data", icon="chart",
         summary="Check that records are complete and consistent across systems.",
         resp=["Run data checks", "Investigate mismatches", "Document corrections"],
         qual="SPM or certificate level with spreadsheet confidence and attention to detail.",
         prog=["Data Quality Assistant", "Data Quality Analyst", "Data Steward"],
         reqs=[("excel", 5, 0.30), ("sql", 3, 0.20), ("reporting", 3, 0.20), ("communication", 3, 0.15), ("troubleshoot", 3, 0.15)],
         tags=["data", "business"], holland="CES", cluster="soft"),
    dict(title="CRM Administrator (Junior)", category="Technology", sector="Web & Software", icon="monitor",
         summary="Keep customer records tidy and help staff use the CRM correctly.",
         resp=["Maintain customer records", "Train staff on CRM use", "Produce usage reports"],
         qual="A business IT certificate or diploma; familiarity with common CRM tools helps.",
         prog=["CRM Assistant", "CRM Administrator", "CRM Manager"],
         reqs=[("excel", 4, 0.30), ("reporting", 4, 0.25), ("communication", 4, 0.25), ("teamwork", 3, 0.20)],
         tags=["business", "technology"], holland="ESC", cluster="soft"),
    dict(title="E-Commerce Operations Assistant", category="Business", sector="Web & Software", icon="briefcase",
         summary="Keep online storefronts updated and orders flowing.",
         resp=["Update product listings", "Track orders and stock", "Report selling issues"],
         qual="SPM or diploma; marketplace seller support experience is valued.",
         prog=["Store Assistant", "E-Commerce Executive", "Marketplace Lead"],
         reqs=[("excel", 4, 0.30), ("content", 3, 0.20), ("reporting", 3, 0.20), ("communication", 3, 0.15), ("teamwork", 3, 0.15)],
         tags=["business", "technology"], holland="ESC", cluster="soft"),

    # --- Digital Media & Content ---
    dict(title="Digital Marketing Executive", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Plan content and track how digital campaigns perform.",
         resp=["Plan social content", "Review campaign metrics", "Report and test improvements"],
         qual="A communications or business qualification, or sample campaigns showing practical skills.",
         prog=["Digital Marketing Assistant", "Digital Marketing Executive", "Campaign Lead"],
         reqs=[("marketing", 4, 0.35), ("content", 4, 0.20), ("reporting", 3, 0.15), ("excel", 3, 0.15), ("communication", 3, 0.15)],
         tags=["creative", "business"], holland="ECA", cluster="media"),
    dict(title="Social Media Coordinator", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Run day-to-day social channels and keep the content calendar moving.",
         resp=["Draft and schedule posts", "Reply to comments", "Summarise engagement weekly"],
         qual="A communications certificate or diploma, or a personal portfolio of managed pages.",
         prog=["Social Media Assistant", "Social Media Executive", "Social Media Lead"],
         reqs=[("content", 4, 0.35), ("marketing", 3, 0.25), ("communication", 4, 0.25), ("excel", 2, 0.15)],
         tags=["creative"], holland="EAC", cluster="media"),
    dict(title="Content Writer (Junior)", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Write clear web copy, product descriptions and simple articles.",
         resp=["Draft copy for web and social", "Adapt tone per channel", "Apply feedback and edits"],
         qual="SPM with a strong writing sample, or a communications qualification.",
         prog=["Junior Writer", "Content Writer", "Content Lead"],
         reqs=[("content", 5, 0.40), ("communication", 4, 0.25), ("marketing", 3, 0.15), ("teamwork", 3, 0.20)],
         tags=["creative", "business"], holland="AEC", cluster="media"),
    dict(title="Junior Graphic Designer", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Produce simple visuals for campaigns and channels.",
         resp=["Design social assets", "Adapt brand templates", "Prepare files for publishing"],
         qual="A design certificate or diploma, or a strong portfolio of self-initiated work.",
         prog=["Junior Designer", "Graphic Designer", "Art Director"],
         reqs=[("content", 3, 0.25), ("communication", 3, 0.25), ("teamwork", 3, 0.25), ("web", 3, 0.25)],
         tags=["creative"], holland="AEI", cluster="media"),
    dict(title="Video Editing Assistant", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Cut and polish short videos for social and web use.",
         resp=["Assemble rough cuts", "Add captions and basic effects", "Version edits for platforms"],
         qual="A multimedia certificate or diploma, or an edited-reel portfolio.",
         prog=["Editing Assistant", "Video Editor", "Post-Production Lead"],
         reqs=[("content", 3, 0.30), ("web", 3, 0.20), ("teamwork", 3, 0.20), ("communication", 3, 0.15), ("troubleshoot", 3, 0.15)],
         tags=["creative", "technology"], holland="AER", cluster="media"),
    dict(title="Email Marketing Assistant", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Send newsletters and measure how readers respond.",
         resp=["Build email campaigns", "Segment audiences", "Report open and click rates"],
         qual="A marketing or business certificate; comfort with spreadsheet reporting helps.",
         prog=["Email Assistant", "Email Executive", "CRM Lead"],
         reqs=[("marketing", 4, 0.30), ("excel", 3, 0.25), ("content", 3, 0.25), ("reporting", 3, 0.20)],
         tags=["creative", "business"], holland="ECS", cluster="media"),
    dict(title="SEO Assistant", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Help web pages rank better through research and fixes.",
         resp=["Research keywords", "Update page titles and descriptions", "Track ranking changes"],
         qual="A marketing qualification or demonstrated personal-site SEO experiments.",
         prog=["SEO Assistant", "SEO Executive", "SEO Specialist"],
         reqs=[("marketing", 4, 0.30), ("web", 3, 0.25), ("content", 3, 0.20), ("reporting", 3, 0.25)],
         tags=["creative", "technology"], holland="CIE", cluster="media"),
    dict(title="Customer Communications Officer", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Write the notices, replies and help content customers read.",
         resp=["Draft customer notices", "Maintain FAQ content", "Tone-check team replies"],
         qual="A communications or business certificate and clear writing samples.",
         prog=["Comms Assistant", "Comms Officer", "Comms Manager"],
         reqs=[("content", 4, 0.30), ("communication", 5, 0.30), ("teamwork", 3, 0.20), ("excel", 3, 0.20)],
         tags=["creative", "business"], holland="SEC", cluster="media"),

    # --- Logistics & Supply Chain ---
    dict(title="Operations Coordinator", category="Business", sector="Business Operations", icon="briefcase",
         summary="Keep daily work organised through scheduling, tracking and reporting.",
         resp=["Maintain operational trackers", "Coordinate handoffs and schedules", "Flag delays and report progress"],
         qual="Business or administrative studies and examples of organised project work can be relevant.",
         prog=["Operations Assistant", "Operations Coordinator", "Operations Lead"],
         reqs=[("excel", 5, 0.25), ("reporting", 4, 0.25), ("teamwork", 4, 0.20), ("communication", 4, 0.20), ("troubleshoot", 3, 0.10)],
         tags=["business", "data"], holland="ECS", cluster="logi"),
    dict(title="Warehouse Assistant", category="Business", sector="Logistics & Supply Chain", icon="briefcase",
         summary="Receive, store and pick goods accurately in a busy warehouse.",
         resp=["Check incoming goods", "Pick and pack orders", "Keep locations tidy and safe"],
         qual="SPM; employers provide on-the-job training and safety induction.",
         prog=["Warehouse Assistant", "Warehouse Executive", "Warehouse Supervisor"],
         reqs=[("safety", 4, 0.25), ("tools", 3, 0.15), ("teamwork", 4, 0.25), ("reporting", 3, 0.20), ("excel", 3, 0.15)],
         tags=["business", "mechanical"], holland="RCE", cluster="logi"),
    dict(title="Logistics Coordinator", category="Business", sector="Logistics & Supply Chain", icon="briefcase",
         summary="Track shipments and keep delivery paperwork in order.",
         resp=["Track shipments", "Prepare delivery documents", "Resolve delivery exceptions"],
         qual="A logistics or business diploma, or experience with shipment tracking.",
         prog=["Logistics Assistant", "Logistics Coordinator", "Logistics Lead"],
         reqs=[("excel", 4, 0.25), ("reporting", 4, 0.25), ("communication", 4, 0.25), ("teamwork", 3, 0.15), ("troubleshoot", 3, 0.10)],
         tags=["business", "data"], holland="ESC", cluster="logi"),
    dict(title="Fleet Operations Assistant", category="Business", sector="Logistics & Supply Chain", icon="briefcase",
         summary="Support vehicle scheduling, maintenance logs and driver records.",
         resp=["Schedule vehicle use", "Maintain service logs", "Report fleet costs"],
         qual="SPM or certificate level; comfort with records and scheduling tools helps.",
         prog=["Fleet Assistant", "Fleet Coordinator", "Fleet Manager"],
         reqs=[("excel", 4, 0.30), ("reporting", 4, 0.25), ("auto", 3, 0.15), ("communication", 3, 0.15), ("troubleshoot", 3, 0.15)],
         tags=["business", "automotive"], holland="ECS", cluster="logi"),
    dict(title="Inventory Control Assistant", category="Business", sector="Logistics & Supply Chain", icon="briefcase",
         summary="Count, reconcile and report stock so records match reality.",
         resp=["Run cycle counts", "Investigate stock differences", "Maintain accurate records"],
         qual="SPM or diploma with spreadsheet confidence; stockroom experience is a plus.",
         prog=["Inventory Assistant", "Inventory Controller", "Inventory Manager"],
         reqs=[("excel", 5, 0.30), ("reporting", 4, 0.25), ("troubleshoot", 3, 0.20), ("teamwork", 3, 0.15), ("safety", 3, 0.10)],
         tags=["business", "data"], holland="CSE", cluster="logi"),
    dict(title="Customer Service Officer", category="Business", sector="Business Operations", icon="briefcase",
         summary="Answer customer questions and turn complaints into resolved cases.",
         resp=["Handle calls and messages", "Log cases and follow-ups", "Escalate recurring issues"],
         qual="SPM with clear communication; a service certificate strengthens an application.",
         prog=["Service Officer", "Senior Service Officer", "Service Team Lead"],
         reqs=[("communication", 5, 0.35), ("teamwork", 4, 0.25), ("excel", 3, 0.15), ("troubleshoot", 3, 0.25)],
         tags=["business"], holland="SEC", cluster="logi"),
    dict(title="Procurement Assistant", category="Business", sector="Business Operations", icon="briefcase",
         summary="Raise purchase orders and keep supplier records current.",
         resp=["Prepare purchase orders", "Track supplier deliveries", "Maintain price records"],
         qual="A business or supply-chain certificate/diploma with tidy documentation habits.",
         prog=["Procurement Assistant", "Procurement Executive", "Procurement Lead"],
         reqs=[("excel", 4, 0.30), ("reporting", 4, 0.25), ("communication", 4, 0.25), ("teamwork", 3, 0.20)],
         tags=["business", "data"], holland="ESC", cluster="logi"),
    dict(title="Port Operations Assistant", category="Business", sector="Logistics & Supply Chain", icon="briefcase",
         summary="Support container and vessel paperwork in port operations.",
         resp=["Check cargo documents", "Track container movements", "Report yard exceptions"],
         qual="A logistics diploma or port operations certificate; English and Bahasa Malaysia both used.",
         prog=["Port Assistant", "Port Coordinator", "Operations Supervisor"],
         reqs=[("reporting", 4, 0.30), ("excel", 4, 0.25), ("communication", 4, 0.25), ("troubleshoot", 3, 0.20)],
         tags=["business", "data"], holland="CES", cluster="logi"),

    # --- Semiconductor & E&E / Manufacturing & TVET ---
    dict(title="Automotive Technician", category="Engineering", sector="Automotive & TVET", icon="wrench",
         summary="Inspect vehicles, support routine servicing and document diagnostic work.",
         resp=["Perform supervised service checks", "Record symptoms and observations", "Follow workshop safety procedures"],
         qual="Employers may require a relevant SKM or equivalent training. Check qualification and supervision requirements for the work.",
         prog=["Workshop Assistant", "Automotive Technician", "Diagnostic Technician"],
         reqs=[("auto", 3, 0.25), ("tools", 4, 0.20), ("safety", 4, 0.20), ("electrical", 4, 0.15), ("troubleshoot", 4, 0.10), ("sensors", 3, 0.10)],
         tags=["automotive", "mechanical", "electronics"], holland="RCI", cluster="auto"),
    dict(title="Industrial Maintenance Technician", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Support preventive maintenance and document equipment issues in a manufacturing setting.",
         resp=["Assist preventive maintenance", "Record faults and inspection results", "Follow site safety and escalation rules"],
         qual="A relevant SKM or technical diploma may be expected. Confirm the training and authorisation needed for practical work.",
         prog=["Maintenance Assistant", "Maintenance Technician", "Maintenance Supervisor"],
         reqs=[("safety", 5, 0.25), ("tools", 4, 0.20), ("electrical", 4, 0.20), ("sensors", 3, 0.15), ("troubleshoot", 4, 0.15), ("teamwork", 3, 0.05)],
         tags=["mechanical", "electronics"], holland="RIC", cluster="semi"),
    dict(title="Electronic Assembly Technician", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Assemble and inspect electronic products on a production line.",
         resp=["Assemble components to spec", "Inspect boards and units", "Record quality checks"],
         qual="An SKM certificate in electronics or equivalent hands-on training.",
         prog=["Line Operator", "Assembly Technician", "Line Leader"],
         reqs=[("electrical", 4, 0.30), ("safety", 4, 0.25), ("sensors", 3, 0.15), ("teamwork", 3, 0.15), ("reporting", 3, 0.15)],
         tags=["electronics", "mechanical"], holland="RCE", cluster="semi"),
    dict(title="Semiconductor Test Operator", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Run test equipment for chips and record results accurately.",
         resp=["Operate test machines", "Record yield data", "Escalate abnormal results"],
         qual="SPM plus employer training; a technical certificate speeds progression.",
         prog=["Test Operator", "Test Technician", "Test Engineer (bridge)"],
         reqs=[("sensors", 4, 0.25), ("electrical", 3, 0.25), ("reporting", 4, 0.20), ("safety", 4, 0.15), ("teamwork", 3, 0.15)],
         tags=["electronics"], holland="RCE", cluster="semi"),
    dict(title="Machine Setter (Precision)", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Set up machines so production runs to tolerance and schedule.",
         resp=["Set up and adjust machines", "Run first-off checks", "Record setup parameters"],
         qual="An SKM or mechanical TVET certificate; supervision applies for authorised work.",
         prog=["Setter Assistant", "Machine Setter", "Setup Lead"],
         reqs=[("tools", 5, 0.25), ("safety", 4, 0.20), ("sensors", 3, 0.20), ("reporting", 3, 0.15), ("troubleshoot", 4, 0.20)],
         tags=["mechanical"], holland="RCI", cluster="semi"),
    dict(title="Quality Inspection Assistant", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Check parts against specifications and keep inspection records.",
         resp=["Measure parts with gauges", "Record inspection results", "Flag out-of-spec batches"],
         qual="A technical school certificate; strong measurement discipline is required.",
         prog=["QC Inspector", "Quality Technician", "QA Supervisor"],
         reqs=[("reporting", 4, 0.30), ("tools", 4, 0.25), ("safety", 3, 0.20), ("excel", 3, 0.25)],
         tags=["mechanical", "data"], holland="CIR", cluster="semi"),
    dict(title="Cleanroom Operator", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Follow strict cleanroom procedures while handling sensitive parts.",
         resp=["Gown and follow protocols", "Handle wafers/parts per SOP", "Log process steps"],
         qual="SPM; employers provide certification training on joining.",
         prog=["Cleanroom Operator", "Senior Operator", "Process Technician"],
         reqs=[("safety", 5, 0.35), ("reporting", 3, 0.25), ("sensors", 3, 0.15), ("teamwork", 3, 0.25)],
         tags=["electronics"], holland="RCS", cluster="semi"),
    dict(title="Automation Technician (Junior)", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Support the robots and conveyors that keep production moving.",
         resp=["Monitor automation lines", "Reset and clear faults", "Assist scheduled maintenance"],
         qual="A mechatronics diploma or SKM with PLC exposure; supervised work applies.",
         prog=["Automation Assistant", "Automation Technician", "Automation Engineer (bridge)"],
         reqs=[("sensors", 4, 0.25), ("electrical", 4, 0.20), ("troubleshoot", 4, 0.25), ("tools", 3, 0.15), ("safety", 4, 0.15)],
         tags=["electronics", "mechanical"], holland="RIC", cluster="semi"),
    dict(title="Facilities Electrical Assistant", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Support licensed electricians keeping building and plant power safe.",
         resp=["Assist wiring checks", "Test circuits under supervision", "Record test results"],
         qual="An electrical SKM/certificate; authorised supervision is mandatory for live work.",
         prog=["Electrical Assistant", "Electrical Technician", "Chargeman (with licence)"],
         reqs=[("electrical", 5, 0.30), ("safety", 5, 0.25), ("tools", 4, 0.20), ("reporting", 3, 0.15), ("troubleshoot", 3, 0.10)],
         tags=["electronics", "mechanical"], holland="RCI", cluster="cons"),
    dict(title="HVAC Service Assistant", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Help install and service air-conditioning systems under supervision.",
         resp=["Assist installations", "Clean and check units", "Record service visits"],
         qual="A refrigeration/AC certificate or SKM; gas handling rules require certification.",
         prog=["AC Assistant", "HVAC Technician", "HVAC Supervisor"],
         reqs=[("tools", 4, 0.25), ("electrical", 4, 0.20), ("safety", 4, 0.25), ("troubleshoot", 3, 0.20), ("communication", 3, 0.10)],
         tags=["mechanical", "electronics"], holland="RCI", cluster="cons"),

    # --- Oil, Gas & Energy ---
    dict(title="Instrumentation Technician (Junior)", category="Engineering", sector="Oil, Gas & Energy", icon="wrench",
         summary="Keep measurement instruments accurate in process plants.",
         resp=["Calibrate instruments", "Record calibration data", "Report instrument faults"],
         qual="An instrumentation diploma/SKM; plant authorisation applies to field work.",
         prog=["Instrument Assistant", "Instrument Technician", "Instrument Engineer (bridge)"],
         reqs=[("sensors", 5, 0.30), ("electrical", 4, 0.25), ("reporting", 4, 0.20), ("safety", 4, 0.15), ("troubleshoot", 3, 0.10)],
         tags=["electronics", "mechanical"], holland="RIC", cluster="oil"),
    dict(title="Plant Maintenance Helper", category="Engineering", sector="Oil, Gas & Energy", icon="wrench",
         summary="Assist maintenance crews with tools, parts and safe access.",
         resp=["Prepare tools and parts", "Assist under permit-to-work", "Keep maintenance logs"],
         qual="A technical certificate; permits and supervision govern site work.",
         prog=["Maintenance Helper", "Maintenance Technician", "Maintenance Supervisor"],
         reqs=[("safety", 5, 0.35), ("tools", 4, 0.25), ("teamwork", 4, 0.20), ("reporting", 3, 0.20)],
         tags=["mechanical"], holland="RCI", cluster="oil"),
    dict(title="Solar Installation Assistant", category="Engineering", sector="Oil, Gas & Energy", icon="wrench",
         summary="Help install rooftop solar systems safely and neatly.",
         resp=["Carry and mount panels", "Assist wiring under supervision", "Record installation checks"],
         qual="An electrical/technical certificate plus working-at-height training.",
         prog=["Install Assistant", "Solar Technician", "PV Supervisor"],
         reqs=[("electrical", 4, 0.25), ("safety", 5, 0.30), ("tools", 4, 0.20), ("teamwork", 3, 0.15), ("troubleshoot", 3, 0.10)],
         tags=["electronics", "mechanical"], holland="RCI", cluster="oil"),
    dict(title="Energy Data Assistant", category="Engineering", sector="Oil, Gas & Energy", icon="chart",
         summary="Track energy usage and production figures in daily reports.",
         resp=["Collect meter readings", "Update usage dashboards", "Flag unusual consumption"],
         qual="A diploma in engineering technology or data-heavy administration.",
         prog=["Data Assistant", "Energy Analyst", "Reporting Lead"],
         reqs=[("excel", 4, 0.30), ("sql", 3, 0.15), ("reporting", 4, 0.30), ("communication", 3, 0.25)],
         tags=["data", "technology"], holland="CES", cluster="oil"),

    # --- Hospitality & Tourism ---
    dict(title="Front Office Assistant", category="Hospitality", sector="Hospitality & Tourism", icon="briefcase",
         summary="Welcome guests, check them in and keep the desk running.",
         resp=["Check guests in and out", "Answer guest queries", "Record daily arrivals"],
         qual="A hospitality certificate or SPM with service aptitude; language skills valued.",
         prog=["Front Office Assistant", "Front Office Executive", "Duty Manager"],
         reqs=[("communication", 5, 0.35), ("teamwork", 4, 0.25), ("excel", 3, 0.15), ("reporting", 3, 0.25)],
         tags=["business", "creative"], holland="SEC", cluster="hosp"),
    dict(title="Food & Beverage Service Crew", category="Hospitality", sector="Hospitality & Tourism", icon="briefcase",
         summary="Serve food and beverages with attention and care.",
         resp=["Set up service areas", "Take and serve orders", "Keep areas clean and safe"],
         qual="SPM; employers train service standards and hygiene handling.",
         prog=["Crew", "Senior Crew", "Outlet Supervisor"],
         reqs=[("communication", 4, 0.30), ("teamwork", 5, 0.30), ("safety", 4, 0.20), ("excel", 2, 0.20)],
         tags=["business"], holland="SEC", cluster="hosp"),
    dict(title="Commis Chef", category="Hospitality", sector="Hospitality & Tourism", icon="wrench",
         summary="Prep ingredients and support chefs on the line.",
         resp=["Prep and portion ingredients", "Keep station clean", "Follow food safety rules"],
         qual="A culinary certificate or strong kitchen apprenticeship record.",
         prog=["Commis", "Chef de Partie", "Sous Chef"],
         reqs=[("safety", 5, 0.30), ("tools", 4, 0.25), ("teamwork", 4, 0.25), ("communication", 3, 0.20)],
         tags=["creative", "business"], holland="RCS", cluster="hosp"),
    dict(title="Housekeeping Supervisor (Assistant)", category="Hospitality", sector="Hospitality & Tourism", icon="briefcase",
         summary="Keep rooms inspection-ready and coordinate the housekeeping team.",
         resp=["Inspect rooms", "Schedule room cleans", "Report maintenance issues"],
         qual="A housekeeping certificate or proven supervisory readiness in service work.",
         prog=["Room Attendant", "Housekeeping Supervisor", "Executive Housekeeper"],
         reqs=[("reporting", 4, 0.25), ("teamwork", 4, 0.25), ("communication", 4, 0.25), ("excel", 3, 0.25)],
         tags=["business"], holland="CSE", cluster="hosp"),
    dict(title="Event Operations Assistant", category="Hospitality", sector="Hospitality & Tourism", icon="briefcase",
         summary="Set up and run the small details that make events work.",
         resp=["Prepare event setups", "Coordinate vendors on site", "Report event checklists"],
         qual="An event management or hospitality certificate; weekend work is common.",
         prog=["Event Assistant", "Event Executive", "Event Manager"],
         reqs=[("teamwork", 5, 0.30), ("communication", 4, 0.25), ("excel", 3, 0.20), ("reporting", 3, 0.25)],
         tags=["business", "creative"], holland="ESC", cluster="hosp"),
    dict(title="Tour Coordinator", category="Hospitality", sector="Hospitality & Tourism", icon="briefcase",
         summary="Run tour logistics so guests move smoothly from stop to stop.",
         resp=["Confirm bookings and vendors", "Lead small groups", "Handle itinerary changes"],
         qual="A tourism diploma or guiding license for certain products; languages are an asset.",
         prog=["Tour Assistant", "Tour Coordinator", "Product Executive"],
         reqs=[("communication", 5, 0.30), ("troubleshoot", 4, 0.25), ("excel", 3, 0.20), ("teamwork", 3, 0.25)],
         tags=["business", "creative"], holland="ESC", cluster="hosp"),

    # --- Healthcare Support ---
    dict(title="Pharmacy Assistant", category="Healthcare", sector="Healthcare Support", icon="monitor",
         summary="Support pharmacists with stock, labels and counter service.",
         resp=["Maintain medicine stock", "Prepare labels and packs", "Serve counter customers"],
         qual="A pharmacy assistant certificate recognised by the Pharmacy Board; supervision applies.",
         prog=["Assistant", "Senior Assistant", "Pharmacy Technician (certified)"],
         reqs=[("safety", 5, 0.30), ("communication", 4, 0.25), ("excel", 3, 0.20), ("reporting", 3, 0.25)],
         tags=["business", "electronics"], holland="CSE", cluster="health"),
    dict(title="Medical Lab Assistant", category="Healthcare", sector="Healthcare Support", icon="monitor",
         summary="Prepare samples and keep lab records precise.",
         resp=["Label and process samples", "Operate basic lab equipment", "Maintain log books"],
         qual="A medical lab technology certificate/diploma; handling rules are strict.",
         prog=["Lab Assistant", "Lab Technician", "Senior Technician"],
         reqs=[("safety", 5, 0.30), ("reporting", 4, 0.30), ("sensors", 3, 0.15), ("teamwork", 3, 0.25)],
         tags=["data", "technology"], holland="CIR", cluster="health"),
    dict(title="Patient Care Assistant", category="Healthcare", sector="Healthcare Support", icon="monitor",
         summary="Help nursing teams keep patients comfortable and monitored.",
         resp=["Assist patient mobility", "Record basic observations", "Keep areas hygienic"],
         qual="A healthcare assistant certificate; duties are supervised by licensed staff.",
         prog=["Care Assistant", "Senior Assistant", "Assistant Nurse (pathway)"],
         reqs=[("communication", 4, 0.30), ("safety", 5, 0.25), ("teamwork", 4, 0.25), ("reporting", 3, 0.20)],
         tags=["business"], holland="SEC", cluster="health"),
    dict(title="Health Records Clerk", category="Healthcare", sector="Healthcare Support", icon="monitor",
         summary="Keep patient files and appointment records accurate.",
         resp=["File and retrieve records", "Book appointments", "Audit record completeness"],
         qual="SPM or a health administration certificate with good data discipline.",
         prog=["Records Clerk", "Records Officer", "HIM Executive"],
         reqs=[("excel", 4, 0.30), ("reporting", 4, 0.30), ("communication", 3, 0.20), ("teamwork", 3, 0.20)],
         tags=["data", "business"], holland="CSE", cluster="health"),
    dict(title="Biomedical Equipment Support Assistant", category="Healthcare", sector="Healthcare Support", icon="wrench",
         summary="Help keep hospital equipment tested, safe and available.",
         resp=["Track equipment inventory", "Assist scheduled testing", "Log faults for engineers"],
         qual="A biomedical or electronics certificate; hospital training provided.",
         prog=["Support Assistant", "Biomed Technician", "Biomed Engineer (bridge)"],
         reqs=[("electrical", 4, 0.25), ("sensors", 4, 0.20), ("safety", 5, 0.25), ("reporting", 4, 0.15), ("troubleshoot", 3, 0.15)],
         tags=["electronics", "mechanical"], holland="RIC", cluster="health"),

    # --- Construction & Built Environment ---
    dict(title="Site Supervisor Assistant", category="Engineering", sector="Construction & Built Env.", icon="wrench",
         summary="Track daily site progress and safety paperwork.",
         resp=["Record daily site diaries", "Check PPE compliance", "Coordinate material deliveries"],
         qual="A construction diploma; site safety induction (green card) required.",
         prog=["Assistant", "Site Supervisor", "Site Manager"],
         reqs=[("safety", 5, 0.30), ("reporting", 4, 0.25), ("teamwork", 4, 0.25), ("tools", 3, 0.20)],
         tags=["mechanical", "business"], holland="CES", cluster="cons"),
    dict(title="BIM Modelling Assistant", category="Technology", sector="Construction & Built Env.", icon="chart",
         summary="Turn drawings into tidy digital models for project teams.",
         resp=["Model elements from drawings", "Keep model layers consistent", "Produce simple extracts"],
         qual="A drafting or BIM certificate; software skills matter more than paper credentials.",
         prog=["BIM Assistant", "BIM Modeller", "BIM Coordinator"],
         reqs=[("web", 3, 0.15), ("reporting", 3, 0.20), ("excel", 4, 0.25), ("troubleshoot", 3, 0.20), ("communication", 3, 0.20)],
         tags=["technology", "creative"], holland="IRC", cluster="cons"),
    dict(title="Quantity Surveying Assistant", category="Business", sector="Construction & Built Env.", icon="chart",
         summary="Measure works and keep cost records straight.",
         resp=["Take-off quantities", "Maintain cost records", "Prepare simple valuations"],
         qual="A QS diploma or equivalent; measurement standards are taught on the job.",
         prog=["QS Assistant", "QS Executive", "Quantity Surveyor"],
         reqs=[("excel", 5, 0.30), ("reporting", 4, 0.30), ("communication", 3, 0.20), ("troubleshoot", 3, 0.20)],
         tags=["data", "business"], holland="CES", cluster="cons"),
    dict(title="Scaffolding Assistant", category="Engineering", sector="Construction & Built Env.", icon="wrench",
         summary="Erect and check scaffolds under a certified lead.",
         resp=["Carry and assemble components", "Assist inspections", "Follow tagging rules"],
         qual="A scaffolding certificate plus height-safety training; supervised roles only.",
         prog=["Scaffold Assistant", "Scaffolder", "Scaffold Supervisor"],
         reqs=[("safety", 5, 0.40), ("tools", 4, 0.25), ("teamwork", 4, 0.20), ("troubleshoot", 3, 0.15)],
         tags=["mechanical"], holland="RCE", cluster="cons"),
    dict(title="Interior Fit-Out Assistant", category="Engineering", sector="Construction & Built Env.", icon="wrench",
         summary="Install partitions, furniture and finishes to drawings.",
         resp=["Install fittings to spec", "Check finishes against samples", "Record defects for rectification"],
         qual="A carpentry/joinery SKM or furniture-making certificate.",
         prog=["Fit-Out Assistant", "Fit-Out Technician", "Fit-Out Supervisor"],
         reqs=[("tools", 5, 0.30), ("safety", 4, 0.25), ("reporting", 3, 0.20), ("teamwork", 3, 0.25)],
         tags=["mechanical", "creative"], holland="RCE", cluster="cons"),

    # --- Agriculture & Agrotech ---
    dict(title="Agrotech Field Assistant", category="Engineering", sector="Agriculture & Agrotech", icon="wrench",
         summary="Support smart-farming systems from soil sensors to drones.",
         resp=["Check and clean sensors", "Record crop data", "Assist drone field runs"],
         qual="An agri-tech certificate; drone roles need operator registration.",
         prog=["Field Assistant", "Agrotech Technician", "Farm Operations Lead"],
         reqs=[("sensors", 4, 0.25), ("reporting", 4, 0.25), ("electrical", 3, 0.20), ("safety", 4, 0.15), ("teamwork", 3, 0.15)],
         tags=["mechanical", "electronics"], holland="RCI", cluster="agri"),
    dict(title="Farm Operations Assistant", category="Engineering", sector="Agriculture & Agrotech", icon="wrench",
         summary="Keep planting, feeding and harvesting schedules on track.",
         resp=["Follow crop schedules", "Operate basic machinery", "Log yields and inputs"],
         qual="An agricultural certificate or practical farm experience.",
         prog=["Farm Assistant", "Farm Supervisor", "Farm Manager"],
         reqs=[("safety", 4, 0.25), ("tools", 4, 0.25), ("reporting", 3, 0.25), ("teamwork", 3, 0.25)],
         tags=["mechanical"], holland="RCE", cluster="agri"),
    dict(title="Post-Harvest Handling Assistant", category="Business", sector="Agriculture & Agrotech", icon="briefcase",
         summary="Grade, pack and track produce from farm to customer.",
         resp=["Grade and pack produce", "Track cold-chain records", "Report wastage"],
         qual="An agribusiness certificate; food-hygiene handling training provided.",
         prog=["Handling Assistant", "Packhouse Supervisor", "Ops Executive"],
         reqs=[("safety", 4, 0.30), ("reporting", 4, 0.25), ("excel", 3, 0.25), ("teamwork", 3, 0.20)],
         tags=["business", "mechanical"], holland="CSE", cluster="agri"),
    dict(title="Precision Agriculture Data Assistant", category="Technology", sector="Agriculture & Agrotech", icon="chart",
         summary="Turn field data into maps and decisions for farm teams.",
         resp=["Process field data", "Prepare yield maps", "Summarise trial results"],
         qual="A diploma in agriculture or data; spreadsheet fluency is core.",
         prog=["Data Assistant", "Agri-Analyst", "Agronomy Data Lead"],
         reqs=[("excel", 5, 0.30), ("data-viz", 4, 0.25), ("sql", 3, 0.15), ("reporting", 4, 0.15), ("communication", 3, 0.15)],
         tags=["data", "technology"], holland="ICE", cluster="agri"),
    dict(title="Livestock Husbandry Assistant", category="Engineering", sector="Agriculture & Agrotech", icon="wrench",
         summary="Care for animal health records and daily feeding routines.",
         resp=["Follow feeding routines", "Record animal health checks", "Keep housing clean"],
         qual="An animal husbandry certificate; biosecurity training is standard.",
         prog=["Husbandry Assistant", "Livestock Supervisor", "Farm Manager"],
         reqs=[("safety", 4, 0.30), ("reporting", 4, 0.25), ("teamwork", 3, 0.25), ("tools", 3, 0.20)],
         tags=["mechanical", "business"], holland="RCE", cluster="agri"),
    dict(title="Aquaculture Technician (Junior)", category="Engineering", sector="Agriculture & Agrotech", icon="wrench",
         summary="Monitor water quality and feeding in farm ponds or tanks.",
         resp=["Test water parameters", "Feed and monitor stocks", "Log growth data"],
         qual="An aquaculture certificate; coastal sites need swimming fitness.",
         prog=["Technician Assistant", "Aquaculture Technician", "Farm Supervisor"],
         reqs=[("sensors", 4, 0.25), ("reporting", 4, 0.25), ("safety", 4, 0.25), ("teamwork", 3, 0.25)],
         tags=["mechanical", "electronics"], holland="RCI", cluster="agri"),

    # --- additional templates (65 -> 125): Software & Data + tech ---
    dict(title="Junior Machine Learning Assistant", category="Technology", sector="Technology & Data", icon="chart",
         summary="Prepare datasets and run experiments under data-science supervision.",
         resp=["Clean and label datasets", "Run notebook experiments", "Document experiment results"],
         qual="A degree or diploma with Python coursework; a personal ML notebook portfolio helps.",
         prog=["ML Assistant", "Junior Data Scientist", "Data Scientist"],
         reqs=[("python", 5, 0.35), ("sql", 3, 0.15), ("data-viz", 4, 0.20), ("reporting", 3, 0.15), ("communication", 3, 0.15)],
         tags=["data", "technology"], holland="IRC", cluster="soft"),
    dict(title="Junior Data Engineer", category="Technology", sector="Technology & Data", icon="chart",
         summary="Move and shape data between systems so analysts always have clean inputs.",
         resp=["Build data pipelines", "Monitor pipeline jobs", "Fix data breakages"],
         qual="A computing qualification with SQL and Python practice; cloud basics valued.",
         prog=["Data Engineer (Junior)", "Data Engineer", "Senior Data Engineer"],
         reqs=[("sql", 5, 0.30), ("python", 4, 0.25), ("troubleshoot", 4, 0.20), ("teamwork", 3, 0.15), ("reporting", 3, 0.10)],
         tags=["data", "technology"], holland="IRC", cluster="soft"),
    dict(title="Reporting Analyst", category="Technology", sector="Technology & Data", icon="chart",
         summary="Own the weekly and monthly numbers the business runs on.",
         resp=["Prepare recurring reports", "Investigate variances", "Automate routine extraction"],
         qual="A business/analytics diploma and strong spreadsheet reporting examples.",
         prog=["Reporting Assistant", "Reporting Analyst", "Reporting Lead"],
         reqs=[("excel", 5, 0.30), ("sql", 4, 0.25), ("reporting", 4, 0.25), ("communication", 3, 0.20)],
         tags=["data", "business"], holland="CES", cluster="soft"),
    dict(title="Junior DevOps Assistant", category="Technology", sector="Web & Software", icon="code",
         summary="Help release software smoothly and keep systems observable.",
         resp=["Maintain build pipelines", "Monitor dashboards and alerts", "Document runbooks"],
         qual="A computing diploma; Linux and scripting self-study is a strong signal.",
         prog=["DevOps Assistant", "Junior DevOps Engineer", "DevOps Engineer"],
         reqs=[("python", 4, 0.25), ("networking", 3, 0.20), ("troubleshoot", 5, 0.25), ("reporting", 3, 0.15), ("teamwork", 3, 0.15)],
         tags=["technology"], holland="RIC", cluster="soft"),
    dict(title="Junior Mobile Developer", category="Technology", sector="Web & Software", icon="code",
         summary="Build simple app screens and features for phones.",
         resp=["Implement app screens", "Fix UI bugs", "Test on real devices"],
         qual="A computing diploma or a published personal app on a store.",
         prog=["Mobile Developer (Junior)", "Mobile Developer", "Mobile Lead"],
         reqs=[("javascript", 4, 0.30), ("web", 3, 0.20), ("troubleshoot", 4, 0.20), ("teamwork", 3, 0.15), ("communication", 3, 0.15)],
         tags=["technology", "creative"], holland="IRA", cluster="soft"),
    dict(title="Technical Support Engineer (Junior)", category="Technology", sector="IT Services", icon="monitor",
         summary="Resolve escalated technical issues for business customers.",
         resp=["Handle escalated tickets", "Reproduce issues in a lab", "Write fix notes for customers"],
         qual="An IT diploma plus demonstrated diagnostic troubleshooting.",
         prog=["Support Engineer (Junior)", "Support Engineer", "Technical Account Manager"],
         reqs=[("troubleshoot", 5, 0.30), ("networking", 4, 0.20), ("communication", 4, 0.25), ("reporting", 3, 0.15), ("teamwork", 3, 0.10)],
         tags=["technology", "business"], holland="RCI", cluster="soft"),
    dict(title="Service Desk Analyst", category="Technology", sector="IT Services", icon="monitor",
         summary="Log, route and resolve first-line IT issues for an office.",
         resp=["Log and classify tickets", "Resolve routine issues", "Route escalations correctly"],
         qual="An IT certificate or diploma; clear writing matters as much as tech skill.",
         prog=["Service Desk Agent", "Service Desk Analyst", "Service Desk Lead"],
         reqs=[("communication", 4, 0.30), ("troubleshoot", 4, 0.25), ("excel", 3, 0.20), ("teamwork", 3, 0.25)],
         tags=["technology", "business"], holland="SEC", cluster="soft"),
    dict(title="Junior Database Administrator", category="Technology", sector="Technology & Data", icon="chart",
         summary="Keep databases healthy, backed up and performing.",
         resp=["Run backups and restores", "Monitor database health", "Apply maintenance scripts"],
         qual="A computing diploma with strong SQL; certification helps but is optional.",
         prog=["DBA Assistant", "Junior DBA", "Database Administrator"],
         reqs=[("sql", 5, 0.35), ("troubleshoot", 4, 0.20), ("python", 3, 0.15), ("reporting", 3, 0.15), ("teamwork", 3, 0.15)],
         tags=["data", "technology"], holland="CIR", cluster="soft"),
    dict(title="Junior UX Designer", category="Creative", sector="Web & Software", icon="spark",
         summary="Study users and sketch flows that make products easier.",
         resp=["Run simple user interviews", "Wireframe key flows", "Test designs with users"],
         qual="A design or HCI qualification, or a portfolio of UX case studies.",
         prog=["UX Designer (Junior)", "UX Designer", "UX Lead"],
         reqs=[("web", 3, 0.20), ("communication", 4, 0.25), ("content", 3, 0.15), ("troubleshoot", 3, 0.15), ("teamwork", 3, 0.25)],
         tags=["creative", "technology"], holland="AIE", cluster="soft"),
    dict(title="Junior QA Automation Assistant", category="Technology", sector="Web & Software", icon="code",
         summary="Write the small scripts that check the app nightly.",
         resp=["Maintain automated checks", "Triage failing runs", "Report coverage gaps"],
         qual="A computing diploma with scripting practice; manual QA experience translates well.",
         prog=["Automation Assistant", "Automation Tester", "SDET"],
         reqs=[("javascript", 4, 0.30), ("python", 3, 0.20), ("troubleshoot", 4, 0.25), ("reporting", 3, 0.25)],
         tags=["technology", "data"], holland="IRC", cluster="soft"),
    dict(title="Junior ERP Consultant", category="Technology", sector="Web & Software", icon="briefcase",
         summary="Configure business systems so departments work in one place.",
         resp=["Configure system modules", "Train users on basics", "Log configuration decisions"],
         qual="A business IT diploma; exposure to any ERP as a user or admin helps.",
         prog=["ERP Assistant", "ERP Consultant", "Functional Lead"],
         reqs=[("excel", 4, 0.25), ("sql", 3, 0.15), ("communication", 4, 0.25), ("reporting", 4, 0.20), ("teamwork", 3, 0.15)],
         tags=["business", "technology"], holland="ESC", cluster="soft"),
    dict(title="Junior Product Analyst", category="Technology", sector="Technology & Data", icon="chart",
         summary="Measure how features are used and what to build next.",
         resp=["Define feature metrics", "Analyse usage funnels", "Present findings to product teams"],
         qual="An analytics or business diploma; curiosity and clarity are key.",
         prog=["Product Analyst (Junior)", "Product Analyst", "Product Data Lead"],
         reqs=[("sql", 4, 0.25), ("data-viz", 4, 0.25), ("excel", 3, 0.15), ("communication", 4, 0.20), ("python", 3, 0.15)],
         tags=["data", "business"], holland="ICE", cluster="soft"),
    dict(title="Junior Cybersecurity Analyst", category="Technology", sector="IT Services", icon="monitor",
         summary="Watch alerts and help close the small gaps attackers look for.",
         resp=["Triage security alerts", "Run patch checks", "Document incidents"],
         qual="A networking/security certificate or degree; home-lab evidence is welcomed.",
         prog=["SOC Analyst (L1)", "SOC Analyst (L2)", "Security Engineer"],
         reqs=[("networking", 4, 0.30), ("troubleshoot", 4, 0.25), ("reporting", 4, 0.20), ("python", 3, 0.15), ("communication", 3, 0.10)],
         tags=["technology"], holland="CIR", cluster="soft"),

    # --- additional media/creative ---
    dict(title="Broadcast Operations Assistant", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Keep programmes on air by preparing content and logs.",
         resp=["Prepare playlists and logs", "Monitor transmissions", "Report faults quickly"],
         qual="A broadcast or media technology certificate; shift work is standard.",
         prog=["Ops Assistant", "Broadcast Technician", "Operations Producer"],
         reqs=[("troubleshoot", 4, 0.25), ("reporting", 3, 0.20), ("communication", 4, 0.30), ("teamwork", 4, 0.25)],
         tags=["technology", "creative"], holland="CER", cluster="media"),
    dict(title="Market Research Assistant", category="Business", sector="Marketing & Media", icon="chart",
         summary="Run surveys and tabulate what customers actually think.",
         resp=["Prepare survey forms", "Collect and clean responses", "Tabulate results"],
         qual="A business or statistics diploma; spreadsheet fluency is core.",
         prog=["Research Assistant", "Research Executive", "Insights Lead"],
         reqs=[("excel", 5, 0.30), ("reporting", 4, 0.25), ("communication", 3, 0.25), ("data-viz", 3, 0.20)],
         tags=["data", "business"], holland="CES", cluster="media"),
    dict(title="Multimedia Content Producer", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Produce graphics, audio and short video for brand channels.",
         resp=["Storyboard content", "Produce final assets", "Archive and tag content"],
         qual="A multimedia diploma or an active content portfolio channel.",
         prog=["Content Producer (Junior)", "Content Producer", "Creative Lead"],
         reqs=[("content", 4, 0.30), ("web", 3, 0.20), ("communication", 3, 0.20), ("teamwork", 3, 0.15), ("marketing", 3, 0.15)],
         tags=["creative"], holland="AEI", cluster="media"),
    dict(title="Localization Editor", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Adapt content between English and Bahasa Malaysia without losing meaning.",
         resp=["Translate and adapt copy", "Check cultural fit", "Maintain term glossaries"],
         qual="A linguistics or translation qualification; bilingual fluency is required.",
         prog=["Localization Editor (Junior)", "Localization Editor", "Localization Lead"],
         reqs=[("content", 5, 0.40), ("communication", 4, 0.25), ("excel", 3, 0.15), ("teamwork", 3, 0.20)],
         tags=["creative", "business"], holland="ASC", cluster="media"),
    dict(title="Marketing Analytics Assistant", category="Business", sector="Marketing & Media", icon="chart",
         summary="Pull campaign numbers and turn them into readable reports.",
         resp=["Export campaign data", "Build monthly decks", "Spot unusual trends"],
         qual="A marketing or analytics diploma with spreadsheet reporting practice.",
         prog=["Analytics Assistant", "Marketing Analyst", "Growth Lead"],
         reqs=[("excel", 4, 0.30), ("data-viz", 4, 0.20), ("reporting", 4, 0.25), ("marketing", 3, 0.25)],
         tags=["data", "business"], holland="CES", cluster="media"),
    dict(title="Brand Executive (Junior)", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Keep brand materials consistent across every touchpoint.",
         resp=["Maintain brand assets", "Brief internal teams", "Review materials for compliance"],
         qual="A marketing or communications diploma; an eye for detail matters.",
         prog=["Brand Assistant", "Brand Executive", "Brand Manager"],
         reqs=[("communication", 4, 0.25), ("content", 3, 0.20), ("marketing", 4, 0.25), ("teamwork", 3, 0.15), ("excel", 3, 0.15)],
         tags=["creative", "business"], holland="EAC", cluster="media"),

    # --- additional logistics/business ---
    dict(title="Supply Planning Assistant", category="Business", sector="Logistics & Supply Chain", icon="briefcase",
         summary="Turn forecasts into purchase and delivery plans.",
         resp=["Update supply plans", "Track order coverage", "Flag shortage risks"],
         qual="A supply chain diploma; strong spreadsheet modelling is the daily tool.",
         prog=["Planning Assistant", "Planner", "Supply Planning Manager"],
         reqs=[("excel", 5, 0.30), ("reporting", 4, 0.25), ("troubleshoot", 3, 0.20), ("communication", 3, 0.25)],
         tags=["data", "business"], holland="CES", cluster="logi"),
    dict(title="Last-Mile Delivery Coordinator", category="Business", sector="Logistics & Supply Chain", icon="briefcase",
         summary="Keep parcels moving from hub to doorstep on time.",
         resp=["Assign delivery runs", "Track rider progress", "Resolve failed deliveries"],
         qual="SPM or diploma; dispatch or rider experience is a direct advantage.",
         prog=["Dispatch Assistant", "Delivery Coordinator", "Ops Manager"],
         reqs=[("communication", 4, 0.30), ("excel", 3, 0.20), ("troubleshoot", 4, 0.25), ("teamwork", 4, 0.25)],
         tags=["business"], holland="ESC", cluster="logi"),
    dict(title="Warehouse Inventory Auditor", category="Business", sector="Logistics & Supply Chain", icon="briefcase",
         summary="Audit stock records so the system matches the shelves.",
         resp=["Plan audit counts", "Reconcile variances", "Report root causes"],
         qual="A diploma or audit experience; precision beats speed in this role.",
         prog=["Audit Assistant", "Inventory Auditor", "Inventory Control Lead"],
         reqs=[("excel", 5, 0.30), ("reporting", 4, 0.30), ("troubleshoot", 3, 0.20), ("teamwork", 3, 0.20)],
         tags=["data", "business"], holland="CSE", cluster="logi"),
    dict(title="Export Documentation Officer", category="Business", sector="Logistics & Supply Chain", icon="briefcase",
         summary="Prepare the paperwork that moves goods across borders.",
         resp=["Prepare export documents", "Check permit requirements", "File declarations"],
         qual="A logistics or international-trade diploma; accuracy is legally important.",
         prog=["Documentation Clerk", "Export Officer", "Trade Compliance Lead"],
         reqs=[("excel", 4, 0.25), ("reporting", 4, 0.25), ("communication", 4, 0.25), ("troubleshoot", 3, 0.25)],
         tags=["business", "data"], holland="CSE", cluster="logi"),
    dict(title="Retail Store Supervisor (Assistant)", category="Business", sector="Business Operations", icon="briefcase",
         summary="Lead the shift, keep shelves full and tills honest.",
         resp=["Run shift briefings", "Manage stock on shelves", "Resolve customer issues"],
         qual="SPM plus retail experience; employer supervisory training provided.",
         prog=["Senior Crew", "Shift Supervisor", "Store Manager"],
         reqs=[("teamwork", 5, 0.30), ("communication", 4, 0.25), ("excel", 3, 0.20), ("troubleshoot", 3, 0.25)],
         tags=["business"], holland="ESC", cluster="logi"),
    dict(title="Admin Executive", category="Business", sector="Business Operations", icon="briefcase",
         summary="Keep office administration, filings and records in order.",
         resp=["Maintain office records", "Coordinate meetings", "Prepare routine paperwork"],
         qual="An administrative or business certificate/diploma with tidy work habits.",
         prog=["Admin Assistant", "Admin Executive", "Office Manager"],
         reqs=[("excel", 4, 0.30), ("communication", 4, 0.25), ("reporting", 3, 0.25), ("teamwork", 3, 0.20)],
         tags=["business"], holland="CES", cluster="logi"),
    dict(title="HR Assistant", category="Business", sector="Business Operations", icon="briefcase",
         summary="Support hiring paperwork and keep employee records current.",
         resp=["Prepare onboarding files", "Track leave records", "Answer staff queries"],
         qual="An HR or business administration diploma; confidentiality is essential.",
         prog=["HR Assistant", "HR Executive", "HR Business Partner"],
         reqs=[("excel", 4, 0.30), ("communication", 4, 0.30), ("reporting", 3, 0.20), ("teamwork", 3, 0.20)],
         tags=["business"], holland="SEC", cluster="logi"),
    dict(title="Payroll Assistant", category="Business", sector="Business Operations", icon="chart",
         summary="Process monthly payroll accurately and on time.",
         resp=["Verify attendance inputs", "Process payroll runs", "Reconcile statutory filings"],
         qual="A payroll or accounting certificate; error-free maths is the job.",
         prog=["Payroll Assistant", "Payroll Executive", "Payroll Lead"],
         reqs=[("excel", 5, 0.35), ("reporting", 4, 0.30), ("communication", 3, 0.15), ("troubleshoot", 3, 0.20)],
         tags=["data", "business"], holland="CES", cluster="logi"),
    dict(title="Accounts Assistant", category="Business", sector="Business Operations", icon="chart",
         summary="Keep the ledgers tidy and suppliers paid.",
         resp=["Enter invoices", "Match payments", "Prepare month-end schedules"],
         qual="An accounting diploma or LCCI; a head for numbers and patience for detail.",
         prog=["Accounts Assistant", "Accounts Executive", "Accountant"],
         reqs=[("excel", 5, 0.35), ("reporting", 4, 0.25), ("communication", 3, 0.20), ("troubleshoot", 3, 0.20)],
         tags=["data", "business"], holland="CES", cluster="logi"),

    # --- additional engineering / manufacturing / TVET ---
    dict(title="CNC Machine Operator", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Run CNC machines to cut parts accurately and safely.",
         resp=["Load programmes and stock", "Run first articles", "Measure output quality"],
         qual="A machining SKM or diploma; programming skills grow over time.",
         prog=["CNC Operator", "CNC Setter", "CNC Programmer"],
         reqs=[("tools", 5, 0.30), ("safety", 4, 0.20), ("reporting", 3, 0.15), ("sensors", 3, 0.15), ("troubleshoot", 4, 0.20)],
         tags=["mechanical"], holland="RCI", cluster="semi"),
    dict(title="Welding Technician", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Join metal safely to code on fabrications and structures.",
         resp=["Prepare weld joints", "Weld to procedure", "Inspect and record welds"],
         qual="A welding certificate (e.g. 6G pathways) with safety training.",
         prog=["Welder", "Certified Welder", "Welding Inspector"],
         reqs=[("tools", 5, 0.30), ("safety", 5, 0.30), ("reporting", 3, 0.15), ("teamwork", 3, 0.25)],
         tags=["mechanical"], holland="RCE", cluster="cons"),
    dict(title="Mould Maintenance Technician", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Keep injection moulds clean, correct and production-ready.",
         resp=["Strip and clean moulds", "Replace worn parts", "Record mould history"],
         qual="A tool-making SKM or mechanical diploma; precision is everything.",
         prog=["Mould Assistant", "Mould Technician", "Tooling Lead"],
         reqs=[("tools", 5, 0.30), ("troubleshoot", 4, 0.20), ("safety", 4, 0.20), ("reporting", 3, 0.15), ("sensors", 3, 0.15)],
         tags=["mechanical", "electronics"], holland="RCI", cluster="semi"),
    dict(title="Rework Technician (Electronics)", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Repair and rework failed boards so they pass again.",
         resp=["Diagnose failed units", "Replace components", "Record rework steps"],
         qual="An electronics SKM/certificate; fine soldering skills required.",
         prog=["Rework Operator", "Rework Technician", "Failure Analysis Technician"],
         reqs=[("electrical", 4, 0.25), ("troubleshoot", 5, 0.25), ("safety", 4, 0.20), ("reporting", 3, 0.15), ("sensors", 3, 0.15)],
         tags=["electronics"], holland="RCI", cluster="semi"),
    dict(title="Process Technician (Semiconductor)", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Keep process steps within spec and investigate drift.",
         resp=["Monitor process parameters", "Run SPC charts", "Assist process engineers"],
         qual="A technical diploma in electronics/chemistry; SPC training provided.",
         prog=["Process Technician", "Senior Technician", "Process Engineer (bridge)"],
         reqs=[("sensors", 4, 0.25), ("reporting", 4, 0.25), ("excel", 3, 0.20), ("safety", 4, 0.15), ("troubleshoot", 3, 0.15)],
         tags=["electronics", "data"], holland="CIR", cluster="semi"),
    dict(title="Test Equipment Maintenance Assistant", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Keep test rigs calibrated so results can be trusted.",
         resp=["Follow calibration schedules", "Replace consumables", "Log calibration history"],
         qual="A metrology or electronics certificate; methodical habits matter.",
         prog=["Calibration Assistant", "Calibration Technician", "Metrology Lead"],
         reqs=[("sensors", 5, 0.30), ("reporting", 4, 0.25), ("tools", 3, 0.20), ("safety", 4, 0.25)],
         tags=["electronics", "mechanical"], holland="CIR", cluster="semi"),
    dict(title="Mechanical Fitter", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Fit, align and assemble mechanical equipment precisely.",
         resp=["Read fit drawings", "Assemble to tolerance", "Record alignment checks"],
         qual="A mechanical fitting SKM or fitter diploma; tools discipline is core.",
         prog=["Fitter Assistant", "Fitter", "Fitting Supervisor"],
         reqs=[("tools", 5, 0.35), ("safety", 4, 0.20), ("reporting", 3, 0.15), ("troubleshoot", 3, 0.15), ("teamwork", 3, 0.15)],
         tags=["mechanical"], holland="RCE", cluster="cons"),
    dict(title="Rotating Equipment Technician", category="Engineering", sector="Oil, Gas & Energy", icon="wrench",
         summary="Maintain pumps, compressors and motors that plants depend on.",
         resp=["Assist overhauls", "Measure vibration readings", "Record maintenance history"],
         qual="A mechanical diploma/SKM; plant permits govern work scope.",
         prog=["Maintenance Assistant", "Rotating Equipment Technician", "Machinery Specialist"],
         reqs=[("tools", 5, 0.25), ("sensors", 4, 0.20), ("safety", 5, 0.25), ("reporting", 3, 0.15), ("troubleshoot", 3, 0.15)],
         tags=["mechanical", "electronics"], holland="RCI", cluster="oil"),
    dict(title="Electrical Maintenance Technician", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Keep plant power and control circuits safe and running.",
         resp=["Trace circuit faults", "Replace components under permit", "Test after repairs"],
         qual="An electrical SKM/diploma; supervision rules apply to live systems.",
         prog=["Electrical Technician", "Senior Technician", "Electrical Supervisor"],
         reqs=[("electrical", 5, 0.35), ("safety", 5, 0.25), ("troubleshoot", 4, 0.20), ("tools", 3, 0.20)],
         tags=["electronics", "mechanical"], holland="RIC", cluster="semi"),
    dict(title="Panel Wiring Technician", category="Engineering", sector="Manufacturing & TVET", icon="wrench",
         summary="Wire control panels neatly to schematic drawings.",
         resp=["Read wiring diagrams", "Wire and label panels", "Continuity-test work"],
         qual="An electrical SKM; workshop-based with quality sign-off.",
         prog=["Panel Wirer", "Panel Technician", "Panel Shop Lead"],
         reqs=[("electrical", 5, 0.35), ("tools", 4, 0.20), ("safety", 4, 0.25), ("reporting", 3, 0.20)],
         tags=["electronics", "mechanical"], holland="RCE", cluster="semi"),
    dict(title="Diesel Mechanic (Junior)", category="Engineering", sector="Automotive & TVET", icon="wrench",
         summary="Service trucks and heavy equipment engines and systems.",
         resp=["Service engines and brakes", "Diagnose faults with tools", "Record repairs"],
         qual="A heavy-vehicle SKM; licence endorsements help for test drives.",
         prog=["Mechanic Assistant", "Diesel Mechanic", "Workshop Foreman"],
         reqs=[("auto", 4, 0.25), ("tools", 5, 0.25), ("safety", 4, 0.20), ("troubleshoot", 4, 0.20), ("sensors", 3, 0.10)],
         tags=["automotive", "mechanical"], holland="RCI", cluster="logi"),
    dict(title="Motorcycle Technician", category="Engineering", sector="Automotive & TVET", icon="wrench",
         summary="Service and diagnose motorcycles and small engines.",
         resp=["Service bikes to schedule", "Diagnose running faults", "Record jobs done"],
         qual="A motorcycle SKM or apprenticeship in a workshop.",
         prog=["Bike Technician", "Senior Technician", "Shop Lead"],
         reqs=[("auto", 4, 0.30), ("tools", 4, 0.25), ("troubleshoot", 4, 0.20), ("safety", 4, 0.15), ("electrical", 3, 0.10)],
         tags=["automotive", "mechanical"], holland="RCI", cluster="auto"),
    dict(title="Vehicle Body Repair Assistant", category="Engineering", sector="Automotive & TVET", icon="wrench",
         summary="Restore damaged vehicle panels and paint surfaces.",
         resp=["Prepare panels", "Assist painting under supervision", "Check finish quality"],
         qual="A body repair/paint SKM; spray environments need safety training.",
         prog=["Panel Assistant", "Panel Technician", "Paint Specialist"],
         reqs=[("tools", 4, 0.30), ("safety", 5, 0.25), ("troubleshoot", 3, 0.20), ("reporting", 3, 0.25)],
         tags=["automotive", "mechanical"], holland="RCE", cluster="auto"),
    dict(title="Automotive Parts Advisor", category="Business", sector="Automotive & TVET", icon="briefcase",
         summary="Match the right part to the right vehicle every time.",
         resp=["Look up parts in catalogues", "Advise customers", "Manage parts stock"],
         qual="SPM plus parts counter experience or an automotive certificate.",
         prog=["Parts Assistant", "Parts Advisor", "Parts Manager"],
         reqs=[("communication", 4, 0.30), ("excel", 4, 0.25), ("auto", 3, 0.20), ("troubleshoot", 3, 0.25)],
         tags=["automotive", "business"], holland="ESC", cluster="auto"),
    dict(title="EV Charging Station Technician", category="Engineering", sector="Oil, Gas & Energy", icon="wrench",
         summary="Install and service EV charging points safely.",
         resp=["Install charge points", "Test and inspect", "Log service records"],
         qual="An electrical certificate plus EV-specific training; live work is authorised.",
         prog=["Assistant Technician", "EV Technician", "EV Infrastructure Lead"],
         reqs=[("electrical", 5, 0.30), ("safety", 5, 0.25), ("sensors", 3, 0.15), ("troubleshoot", 4, 0.15), ("tools", 3, 0.15)],
         tags=["electronics", "mechanical"], holland="RCI", cluster="oil"),
    dict(title="Building Services Assistant", category="Engineering", sector="Construction & Built Env.", icon="wrench",
         summary="Keep building systems - pumps, lifts, AHUs - serviced and safe.",
         resp=["Run daily plant checks", "Assist contractors", "Log defects and fixes"],
         qual="A building services or electrical/mechanical certificate.",
         prog=["Services Assistant", "Building Technician", "Facilities Executive"],
         reqs=[("safety", 4, 0.25), ("tools", 4, 0.25), ("electrical", 3, 0.20), ("reporting", 3, 0.15), ("troubleshoot", 4, 0.15)],
         tags=["mechanical", "electronics"], holland="RCE", cluster="cons"),
    dict(title="Land Survey Assistant", category="Engineering", sector="Construction & Built Env.", icon="chart",
         summary="Support survey crews measuring sites accurately.",
         resp=["Carry and set up equipment", "Record survey readings", "Mark points on site"],
         qual="A geomatics or civil diploma; outdoor work in all weather.",
         prog=["Survey Assistant", "Survey Technician", "Licensed Surveyor"],
         reqs=[("tools", 4, 0.25), ("reporting", 4, 0.25), ("excel", 3, 0.25), ("safety", 4, 0.25)],
         tags=["mechanical", "data"], holland="RIC", cluster="cons"),
    dict(title="Concrete Technician", category="Engineering", sector="Construction & Built Env.", icon="wrench",
         summary="Test concrete and materials so structures meet spec.",
         resp=["Cast test cubes", "Run slump and strength tests", "Report results"],
         qual="A civil/materials certificate; lab discipline is required.",
         prog=["Lab Assistant", "Concrete Technician", "QA Supervisor"],
         reqs=[("reporting", 4, 0.30), ("safety", 4, 0.25), ("tools", 4, 0.25), ("excel", 3, 0.20)],
         tags=["mechanical", "data"], holland="CIR", cluster="cons"),

    # --- additional hospitality / healthcare / agri ---
    dict(title="Guest Relations Officer", category="Hospitality", sector="Hospitality & Tourism", icon="briefcase",
         summary="Make guests feel known, welcomed and looked after.",
         resp=["Greet VIP guests", "Handle preferences and requests", "Follow up on feedback"],
         qual="A hospitality diploma; additional languages are an advantage.",
         prog=["GRO", "Guest Relations Lead", "Front Office Manager"],
         reqs=[("communication", 5, 0.35), ("teamwork", 4, 0.25), ("excel", 3, 0.15), ("troubleshoot", 3, 0.25)],
         tags=["business", "creative"], holland="SEC", cluster="hosp"),
    dict(title="Pastry Assistant", category="Hospitality", sector="Hospitality & Tourism", icon="wrench",
         summary="Bake and finish pastries to a consistent standard.",
         resp=["Prep doughs and batters", "Bake to schedule", "Finish and display items"],
         qual="A pastry certificate or bakery apprenticeship.",
         prog=["Pastry Commis", "Pastry Chef de Partie", "Head Pastry"],
         reqs=[("safety", 5, 0.30), ("tools", 4, 0.25), ("teamwork", 4, 0.25), ("communication", 3, 0.20)],
         tags=["creative", "business"], holland="RCS", cluster="hosp"),
    dict(title="Hotel Reservations Assistant", category="Business", sector="Hospitality & Tourism", icon="briefcase",
         summary="Book rooms accurately and keep rates straight.",
         resp=["Process bookings", "Manage room inventory", "Reconcile OTA records"],
         qual="A hospitality certificate; system training provided, accuracy expected.",
         prog=["Reservations Agent", "Reservations Supervisor", "Revenue Coordinator"],
         reqs=[("excel", 4, 0.30), ("communication", 4, 0.30), ("reporting", 3, 0.20), ("teamwork", 3, 0.20)],
         tags=["business", "data"], holland="ESC", cluster="hosp"),
    dict(title="Theme Park Operations Crew", category="Hospitality", sector="Hospitality & Tourism", icon="briefcase",
         summary="Run rides, queues and guest flow safely every day.",
         resp=["Operate ride stations", "Manage queue safety", "Complete daily checks"],
         qual="SPM; employers provide ride certification and safety training.",
         prog=["Crew", "Senior Crew", "Area Supervisor"],
         reqs=[("safety", 5, 0.35), ("communication", 4, 0.25), ("teamwork", 4, 0.25), ("troubleshoot", 3, 0.15)],
         tags=["business", "mechanical"], holland="RCE", cluster="hosp"),
    dict(title="Retail Pharmacy Counter Assistant", category="Healthcare", sector="Healthcare Support", icon="monitor",
         summary="Serve the counter so the pharmacist can focus on care.",
         resp=["Serve customers", "Manage shelf stock", "Record sales records"],
         qual="A pharmacy retail certificate; poison schedules require supervision.",
         prog=["Counter Assistant", "Senior Assistant", "Store Supervisor"],
         reqs=[("communication", 4, 0.30), ("excel", 3, 0.20), ("safety", 4, 0.25), ("teamwork", 3, 0.25)],
         tags=["business"], holland="SEC", cluster="health"),
    dict(title="Dental Clinic Assistant", category="Healthcare", sector="Healthcare Support", icon="monitor",
         summary="Prepare the chair side so dentists work smoothly.",
         resp=["Prepare instruments", "Assist during procedures", "Sterilise and log"],
         qual="A dental nursing certificate; registration requirements apply.",
         prog=["Assistant", "Senior Chairside Assistant", "Clinic Coordinator"],
         reqs=[("safety", 5, 0.30), ("communication", 4, 0.25), ("teamwork", 4, 0.25), ("reporting", 3, 0.20)],
         tags=["business"], holland="SEC", cluster="health"),
    dict(title="Occupational Safety Assistant", category="Healthcare", sector="Healthcare Support", icon="wrench",
         summary="Keep the site's safety paperwork and inspections moving.",
         resp=["Run toolbox checks", "Maintain safety registers", "Report near misses"],
         qual="A safety officer (green book) pathway or OSH certificate.",
         prog=["Safety Assistant", "Safety Officer", "Safety Manager"],
         reqs=[("safety", 5, 0.35), ("reporting", 4, 0.30), ("communication", 4, 0.20), ("excel", 3, 0.15)],
         tags=["business", "mechanical"], holland="CSE", cluster="cons"),
    dict(title="Optical Assistant", category="Healthcare", sector="Healthcare Support", icon="monitor",
         summary="Help customers see better, from frame choice to lens checks.",
         resp=["Assist frame selection", "Take basic measurements", "Manage lens orders"],
         qual="An optical dispensing certificate; refraction stays with optometrists.",
         prog=["Optical Assistant", "Dispensing Optician (pathway)", "Store Lead"],
         reqs=[("communication", 4, 0.30), ("excel", 3, 0.20), ("safety", 4, 0.25), ("teamwork", 3, 0.25)],
         tags=["business", "creative"], holland="SEC", cluster="health"),
    dict(title="Hydroponics Grower Assistant", category="Engineering", sector="Agriculture & Agrotech", icon="wrench",
         summary="Run soilless growing systems from seed to harvest.",
         resp=["Monitor nutrient solutions", "Manage crop cycles", "Record growth data"],
         qual="An agri-tech certificate; controlled-environment experience helps.",
         prog=["Grower Assistant", "Grower", "Farm Manager"],
         reqs=[("sensors", 4, 0.25), ("reporting", 4, 0.25), ("safety", 4, 0.25), ("troubleshoot", 3, 0.25)],
         tags=["mechanical", "electronics"], holland="RCI", cluster="agri"),
    dict(title="Fertiliser and Agro Input Sales Assistant", category="Business", sector="Agriculture & Agrotech", icon="briefcase",
         summary="Help farmers buy the right inputs for their crops.",
         resp=["Advise on product use", "Prepare quotations", "Track field trials"],
         qual="An agriculture diploma; field credibility builds sales.",
         prog=["Sales Assistant", "Technical Sales Executive", "Area Lead"],
         reqs=[("communication", 4, 0.30), ("excel", 4, 0.25), ("reporting", 3, 0.25), ("teamwork", 3, 0.20)],
         tags=["business", "mechanical"], holland="ESC", cluster="agri"),
    dict(title="Cold Room Technician (Junior)", category="Engineering", sector="Agriculture & Agrotech", icon="wrench",
         summary="Keep cold storage at the right temperature and records.",
         resp=["Monitor cold rooms", "Service refrigeration units", "Log temperatures"],
         qual="A refrigeration certificate; gas handling certification required.",
         prog=["Junior Tech", "Refrigeration Technician", "Cold Chain Lead"],
         reqs=[("electrical", 4, 0.25), ("safety", 5, 0.25), ("sensors", 4, 0.25), ("troubleshoot", 4, 0.25)],
         tags=["mechanical", "electronics"], holland="RCI", cluster="agri"),

    dict(title="Disaster Relief Logistics Assistant", category="Business", sector="Logistics & Supply Chain", icon="briefcase",
         summary="Move relief goods quickly when and where they are needed most.",
         resp=["Track relief stock", "Coordinate distribution points", "Report delivery status"],
         qual="A logistics or administration certificate; deployment readiness expected.",
         prog=["Relief Assistant", "Relief Coordinator", "Operations Lead"],
         reqs=[("excel", 4, 0.25), ("communication", 4, 0.25), ("teamwork", 4, 0.25), ("troubleshoot", 3, 0.25)],
         tags=["business", "data"], holland="ESC", cluster="logi"),
    dict(title="Junior Animator", category="Creative", sector="Marketing & Media", icon="spark",
         summary="Animate characters and motion for shorts and campaigns.",
         resp=["Create in-between frames", "Polish motion passes", "Follow animation bibles"],
         qual="An animation diploma or a strong motion reel.",
         prog=["Junior Animator", "Animator", "Animation Lead"],
         reqs=[("content", 3, 0.20), ("web", 3, 0.15), ("communication", 3, 0.20), ("teamwork", 4, 0.25), ("troubleshoot", 3, 0.20)],
         tags=["creative", "technology"], holland="AEI", cluster="media"),
    dict(title="Greenhouse Automation Assistant", category="Engineering", sector="Agriculture & Agrotech", icon="wrench",
         summary="Run the controllers that water, shade and feed greenhouse crops.",
         resp=["Monitor climate controllers", "Adjust irrigation schedules", "Log system alerts"],
         qual="An agri-tech or electrical certificate; controller training provided.",
         prog=["Automation Assistant", "Greenhouse Technician", "Operations Lead"],
         reqs=[("sensors", 5, 0.30), ("electrical", 4, 0.20), ("reporting", 3, 0.20), ("troubleshoot", 4, 0.15), ("safety", 4, 0.15)],
         tags=["electronics", "mechanical"], holland="RIC", cluster="agri"),
]

# ---------------------------------------------------------------- variant generation
def slugify(text):
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", text.lower())).strip("-")

def pick_state(cluster):
    # weight by atlas demand for the cluster blended with live DOSM state demand index
    weights = []
    for code, s in states.items():
        base = s["demandIndex"]
        # nudge by cluster presence states from seed atlas (rough, illustrative)
        w = base + (25 if code in ("SEL", "KUL", "PNG", "JHR") and cluster in ("soft", "semi", "media", "logi") else 0)
        weights.append(w)
    return random.choices(list(states.keys()), weights=weights, k=1)[0]

def pick_employers(state_code, count=3):
    pool = STATE_EMPLOYERS.get(state_code, list(EMPLOYER_NAMES.keys()))
    if len(pool) < count:
        extra = [e for e in EMPLOYER_NAMES if e not in pool]
        pool = pool + random.sample(extra, count - len(pool))
    return random.sample(pool, count)

VARIANT_STATE_HINTS = ["", " - Remote friendly", " - Site based", " - Shift based", " - Contract", " - Internship pathway",
                       " - Part-time to full-time", " - Regional travel"]

PROJECTS = [
    ("{d} a small portfolio piece showing this work and document your process.",
     "Ask a mentor or supervisor to review it and record the feedback you acted on."),
]
def make_projects(title):
    d = {"Analyst": "Analyse", "Developer": "Build", "Technician": "Service", "Assistant": "Document",
         "Coordinator": "Coordinate", "Officer": "Draft", "Executive": "Plan", "Clerk": "Organise",
         "Operator": "Operate", "Chef": "Cook", "Crew": "Serve", "Writer": "Write", "Designer": "Design",
         "Helper": "Assist", "Setter": "Set up"}.get(title.split()[0].rstrip("s"), "Document")
    a, b = PROJECTS[0]
    return [a.format(d=d), b]

jobs = []
for t in TEMPLATES:
    base_id = slugify(t["title"])
    for v in range(8):
        state_code = pick_state(t["cluster"])
        s = states[state_code]
        suffix = VARIANT_STATE_HINTS[v]
        title = t["title"] + suffix
        job_id = f"{base_id}-{v+1:02d}"
        # small deterministic jitter on requirement levels (keep weights fixed; they already sum to 1)
        reqs = []
        for skill_id, level, weight in t["reqs"]:
            lvl = min(5, max(1, level + random.choice([-1, 0, 0, 0, 1])))
            reqs.append((skill_id, lvl, weight))
        employers = pick_employers(state_code)
        jobs.append(dict(
            id=job_id, title=title, category=t["category"], sector=t["sector"], icon=t["icon"],
            summary=t["summary"], responsibilities=t["resp"], qualification=t["qual"],
            progression=t["prog"], requirements=reqs, tags=t["tags"], hollandCode=t["holland"],
            employers=employers, project=make_projects(t["title"]),
            state=s["state"], stateCode=state_code, demandIndex=s["demandIndex"],
            labourForce=s["labourForce"], employed=s["employed"], uRate=s["uRate"], pRate=s["pRate"],
        ))

jobs.sort(key=lambda j: (j["category"], j["sector"], j["id"]))
assert len(jobs) == 1000, len(jobs)
assert len({j["id"] for j in jobs}) == 1000
for j in jobs:
    total = sum(w for _, _, w in j["requirements"])
    assert abs(total - 1.0) < 1e-9, (j["id"], total)
    assert all(sid in SKILLS for sid, _, _ in j["requirements"])
    assert all(e in EMPLOYER_NAMES for e in j["employers"])
    assert all(tag in INTERESTS for tag in j["tags"])

# ---------------------------------------------------------------- workbook build
wb = Workbook()

def write_table(ws, title, headers, rows, number_cols=(), fmt_map=None, caption=None, freeze="C5"):
    last_col = len(headers) + 1
    setup_sheet(ws, title=title, last_col=last_col)
    for col_idx, h in enumerate(headers, start=2):
        ws.cell(row=4, column=col_idx, value=h)
    style_header_row(ws, row_num=4, col_start=2, col_end=last_col)
    for i, row_data in enumerate(rows):
        row_num = 5 + i
        for col_idx, value in enumerate(row_data, start=2):
            cell = ws.cell(row=row_num, column=col_idx, value=value)
        style_data_row(ws, row_num=row_num, col_start=2, col_end=last_col, row_index=i)
        for nc in number_cols:
            c = ws.cell(row=row_num, column=nc)
            c.alignment = align_number()
            if fmt_map and nc in fmt_map:
                c.number_format = fmt_map[nc]
    if caption:
        cap_row = 5 + len(rows) + 1
        ws.cell(row=cap_row, column=2, value=caption).font = font_caption()
        ws.cell(row=cap_row, column=2).alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
        ws.merge_cells(start_row=cap_row, start_column=2, end_row=cap_row, end_column=last_col)
    auto_fit_columns(ws, min_width=8, max_width=42, header_row=4, data_start_row=5)
    auto_fit_row_heights(ws, header_row=4, data_start_row=5)
    ws.freeze_panes = freeze
    return 5 + len(rows) - 1

# ---- Sheet 1: Jobs (1000 rows, seed-job field format) ----
ws = wb.active
ws.title = "Jobs"
headers = ["Job ID", "Title", "Category", "Sector", "Icon", "Summary", "Responsibilities",
           "Qualification", "Progression", "Requirements", "Tags", "Holland Code", "Employers",
           "Project Briefs", "State (OpenDOSM)", "Demand Index (0-100)", "Labour Force ('000)",
           "Employed ('000)", "Unemployment Rate %", "Participation Rate %"]
rows = []
for j in jobs:
    rows.append([
        j["id"], j["title"], j["category"], j["sector"], j["icon"], j["summary"],
        " | ".join(j["responsibilities"]),
        j["qualification"],
        " > ".join(j["progression"]),
        " | ".join(f"{SKILLS[sid]}: level {lvl} (weight {w:.2f})" for sid, lvl, w in j["requirements"]),
        " | ".join(INTERESTS[t] for t in j["tags"]),
        j["hollandCode"],
        " | ".join(EMPLOYER_NAMES[e] for e in j["employers"]),
        " | ".join(j["project"]),
        j["state"], j["demandIndex"], j["labourForce"], j["employed"], j["uRate"], j["pRate"],
    ])
write_table(ws, "Job Catalogue - 1000 Illustrative Jobs (seed-job schema, calibrated to OpenDOSM 2026-Q3)",
            headers, rows, number_cols=(17, 18, 19, 20, 21),
            fmt_map={18: "0", 19: "#,##0.0", 20: "#,##0.0", 21: "0.0", 22: "0.0"},
            caption="Requirements use the seed-job format [skill: level 1-5, weight; weights sum to 1.00]. "
                    "Employers are the 20 logo-backed employers on the website. State, demand index and labour-force figures from "
                    "OpenDOSM lfs_qtr_state (latest quarter " + latest + ", api.data.gov.my). Jobs are illustrative, not live vacancies.",
            freeze="D5")

# ---- Sheet 2: Job Requirements detail ----
ws2 = wb.create_sheet("Job Requirements")
h2 = ["Job ID", "Title", "Skill 1", "Level 1", "Weight 1", "Skill 2", "Level 2", "Weight 2",
      "Skill 3", "Level 3", "Weight 3", "Skill 4", "Level 4", "Weight 4", "Skill 5", "Level 5", "Weight 5",
      "Skill 6", "Level 6", "Weight 6", "Weight Total"]
r2 = []
for j in jobs:
    req = j["requirements"] + [("-", "", "")] * (6 - len(j["requirements"]))
    row = [j["id"], j["title"]]
    for sid, lvl, w in req:
        row += [SKILLS.get(sid, sid), lvl, w]
    row.append(round(sum(x[2] for x in j["requirements"]), 2))
    r2.append(row)
write_table(ws2, "Job Requirements Detail (levels 1-5, weights sum to 1.00)",
            h2, r2, number_cols=tuple(range(5, 23)),
            fmt_map={c: "0.00" for c in range(5, 23, 3)},
            caption="Blank skill slots are '-' with empty level/weight; Weight Total must equal 1.00 for every row.",
            freeze="C5")

# ---- Sheet 3: Reference Jobs (the website's 8) ----
ws3 = wb.create_sheet("Reference Jobs (8)")
h3 = ["Job ID", "Title", "Category", "Sector", "Icon", "Summary", "Responsibilities",
      "Qualification", "Progression", "Requirements", "Tags", "Holland Code", "Employers", "Project Briefs"]
r3 = []
for j in SEED_JOBS:
    r3.append([
        j["id"], j["title"], j["category"], j["sector"], j["icon"], j["summary"],
        " | ".join(j["responsibilities"]), j["qualification"], " > ".join(j["progression"]),
        " | ".join(f"{SKILLS[sid]}: level {lvl} (weight {w:.2f})" for sid, lvl, w in j["requirements"]),
        " | ".join(INTERESTS[t] for t in j["tags"]), j["hollandCode"],
        " | ".join(EMPLOYER_NAMES[e] for e in j["employers"]),
        " | ".join(j["project"]),
    ])
write_table(ws3, "Reference Jobs - the 8 seed jobs from the website (backend/src/db/seed-data.js)",
            h3, r3, caption="Verbatim field content of the 8 seed jobs; the 1000 generated jobs follow this exact schema and field style.")

# ---- Sheet 4: OpenDOSM States ----
ws4 = wb.create_sheet("OpenDOSM States")
h4 = ["State Code", "State", "Quarter", "Labour Force ('000)", "Employed ('000)", "Unemployed ('000)",
      "Unemployment Rate %", "Participation Rate %", "Demand Index (0-100)", "Jobs in Catalogue"]
count_by_code = {}
for j in jobs:
    count_by_code[j["stateCode"]] = count_by_code.get(j["stateCode"], 0) + 1
r4 = []
for code in sorted(states, key=lambda c: -states[c]["demandIndex"]):
    s = states[code]
    r4.append([code, s["state"], s["date"], s["labourForce"], s["employed"], s["unemployed"],
               s["uRate"], s["pRate"], s["demandIndex"], count_by_code.get(code, 0)])
# totals row (computed values - programmatic verification exception)
tot_row = 5 + len(r4)
r4.append(["", "Total / national", latest,
           round(sum(s["labourForce"] for s in states.values()), 1),
           round(sum(s["employed"] for s in states.values()), 1),
           round(sum(s["unemployed"] for s in states.values()), 1),
           round(tot_unemp / tot_lf * 100, 1), "",
           round(sum(s["demandIndex"] for s in states.values()) / len(states), 1), len(jobs)])
write_table(ws4, "OpenDOSM Labour Force by State - " + latest + " (lfs_qtr_state, api.data.gov.my)",
            h4, r4, number_cols=(4, 5, 6, 7, 8, 9, 10, 11),
            fmt_map={5: "#,##0.0", 6: "#,##0.0", 7: "#,##0.0", 8: "0.0", 9: "0.0", 10: "0", 11: "0"},
            caption="Source: OpenDOSM / Department of Statistics Malaysia (fetched " +
                    __import__("datetime").date.today().isoformat() +
                    "). Demand index replicates backend/src/services/dosm-service.js: employment size x labour-market tightness x participation, "
                    "relative to the national average, rescaled 0-100. W.P. Labuan and W.P. Putrajaya have no atlas logo-backed employer pool and are excluded from the catalogue.")
style_total_row(ws4, row_num=tot_row, col_start=2, col_end=11)
for nc in (4, 5, 6, 7, 8, 9, 10, 11):
    c = ws4.cell(row=tot_row, column=nc)
    c.alignment = align_number()
    if nc in (5, 6, 7):
        c.number_format = "#,##0.0"
    elif nc in (8,):
        c.number_format = "0.0"

# ---- Sheet 5: Summary pivot (counts by sector and state) ----
ws5 = wb.create_sheet("Summary")
setup_sheet(ws5, title="Catalogue Summary", last_col=8)
ws5.cell(row=3, column=2, value=f"1000 jobs | {len(states)} states | {latest} OpenDOSM quarter | generated {__import__('datetime').date.today().isoformat()}").font = font_caption()
sector_counts = {}
for j in jobs:
    sector_counts[j["sector"]] = sector_counts.get(j["sector"], 0) + 1
row = 5
ws5.cell(row=row, column=2, value="Jobs by Sector").font = font_subheader()
row += 1
hdr = ["Sector", "Jobs"]
for col_idx, h in enumerate(hdr, start=2):
    ws5.cell(row=row, column=col_idx, value=h)
style_header_row(ws5, row_num=row, col_start=2, col_end=3)
row += 1
for i, (sec, n) in enumerate(sorted(sector_counts.items(), key=lambda kv: -kv[1])):
    ws5.cell(row=row, column=2, value=sec)
    ws5.cell(row=row, column=3, value=n).alignment = align_number()
    style_data_row(ws5, row_num=row, col_start=2, col_end=3, row_index=i)
    row += 1
ws5.cell(row=row, column=2, value="Total")
ws5.cell(row=row, column=3, value=sum(sector_counts.values())).alignment = align_number()
style_total_row(ws5, row_num=row, col_start=2, col_end=3)
row += 3
ws5.cell(row=row, column=2, value="Jobs by State").font = font_subheader()
row += 1
for col_idx, h in enumerate(["State", "Jobs", "Demand Index (0-100)"], start=2):
    ws5.cell(row=row, column=col_idx, value=h)
style_header_row(ws5, row_num=row, col_start=2, col_end=4)
row += 1
for i, code in enumerate(sorted(states, key=lambda c: -count_by_code.get(c, 0))):
    s = states[code]
    ws5.cell(row=row, column=2, value=s["state"])
    ws5.cell(row=row, column=3, value=count_by_code.get(code, 0)).alignment = align_number()
    ws5.cell(row=row, column=4, value=s["demandIndex"]).alignment = align_number()
    style_data_row(ws5, row_num=row, col_start=2, col_end=4, row_index=i)
    row += 1
ws5.cell(row=row, column=2, value="Total")
ws5.cell(row=row, column=3, value=len(jobs)).alignment = align_number()
style_total_row(ws5, row_num=row, col_start=2, col_end=4)
auto_fit_columns(ws5, min_width=8, max_width=34, header_row=6, data_start_row=7)
auto_fit_row_heights(ws5, header_row=6, data_start_row=7)

# ---- Sheet 6: Read Me ----
ws6 = wb.create_sheet("Read Me")
setup_sheet(ws6, title="Read Me - How This Catalogue Was Generated", last_col=3)
notes = [
    ("Purpose", "1000 illustrative job listings for the YTL-Hackathon job catalogue, following the exact schema and field style of the website's 8 seed jobs."),
    ("Source of schema", "backend/src/db/seed-data.js - jobs: id, title, category, sector, icon, summary, responsibilities (3), qualification, progression (3), requirements (skill, level 1-5, weight), tags, hollandCode, employers (3), project briefs (2)."),
    ("Source of reference content", "The 8 seed jobs are reproduced verbatim on the 'Reference Jobs (8)' sheet. All 18 skills, 7 interest tags and 20 employers used in the generated jobs come from the website's catalogues; employers are limited to those with logo assets on the site."),
    ("OpenDOSM calibration", "State assignment is weighted by the same demand index the backend's dosm-service computes: employment size x labour-market tightness ((100-u_rate)/100) x participation rate, relative to the national average, rescaled to 0-100. Live figures from lfs_qtr_state, quarter " + latest + ", fetched 2026-12-07 from api.data.gov.my (Department of Statistics Malaysia). Each job row carries its state's actual labour-force, employment, unemployment-rate and participation-rate figures."),
    ("Generation method", "125 base job templates across the website's 10 atlas clusters (Software & Data, Digital Media, Logistics, Semiconductor & E&E, Automotive, Oil Gas & Energy, Hospitality, Healthcare Support, Construction, Agriculture & Agrotech) x 8 variants each = 1000 unique jobs. Variant titles add work-arrangement suffixes (site based, shift based, contract, and so on); requirement levels vary +/-1 within the 1-5 scale while weights stay fixed and always sum to 1.00."),
    ("Determinism", "Generated with a fixed random seed (20261207) so the file can be reproduced exactly from the script scripts/generate-jobs-xlsx.py."),
    ("Caution", "These are illustrative jobs for demo/seed purposes, not live vacancies. Employer names appear only as examples of who hires for these roles, matching the website's presentation."),
]
r = 4
for label, text in notes:
    ws6.cell(row=r, column=2, value=label).font = font_subheader()
    c = ws6.cell(row=r, column=3, value=text)
    c.font = font_body()
    c.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)
    ws6.column_dimensions["B"].width = 26
    ws6.column_dimensions["C"].width = 110
    est_lines = math.ceil(len(text) / 105) + 1
    ws6.row_dimensions[r].height = max(22, est_lines * 16)
    r += 1
ws6.sheet_view.showGridLines = False

wb.properties.creator = "ILMUcode"
out = os.path.join(ROOT, "jobs-catalogue-1000.xlsx")
wb.save(out)
print("saved:", out)
print("jobs:", len(jobs), "| states:", len(states), "| quarter:", latest)
from collections import Counter
print("by sector:", dict(Counter(j["sector"] for j in jobs)))
print("top states:", Counter(j["stateCode"] for j in jobs).most_common(5))
