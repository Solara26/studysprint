/**
 * Examination Academy — CSEC (Caribbean Secondary Education
 * Certificate) curriculum data (Phase 4).
 *
 * Topic lists follow the section structure of the CXC syllabuses.
 * CSEC Mathematics is a pilot subject (full topic detail); the rest
 * carry strand-level topic lists. Exam-format and marking notes are
 * curriculum-level guidance for students, not official CXC mark
 * schemes — Karlene (the teacher) reviews this content before it
 * faces students (roadmap approval item A6).
 */

import type { CurriculumSubject, TrackGuidance } from './types'

export const CSEC_GUIDANCE: TrackGuidance = {
  track: 'CSEC',
  title: 'CSEC — Caribbean Secondary Education Certificate',
  overview:
    'CSEC examinations are set by the Caribbean Examinations Council (CXC) and taken at the end of secondary school, usually in May–June. Most subjects combine two written papers with a School-Based Assessment (SBA) completed during the course.',
  grading:
    'Subjects are graded I–VI overall, with Grades I–III generally accepted as passes for further study and employment. Alongside the overall grade, CXC reports profile grades showing your strength in each area of the subject (for example Knowledge, Comprehension and Application in Mathematics).',
  markingStyle:
    'CXC mark schemes split marks between method and accuracy in calculation subjects: correct working earns its marks even when a final answer slips, so show every step. In essay subjects, marks climb a ladder — knowledge, then application, then analysis and judgement — and answers grounded in Caribbean examples and the question\u2019s scenario outscore generic definitions.',
}

export const CSEC_SUBJECTS: CurriculumSubject[] = [
  {
    id: 'csec-mathematics',
    name: 'CSEC Mathematics',
    track: 'CSEC',
    pilot: true,
    examFormat:
      'Paper 01: 60 multiple-choice items in 1 hour 30 minutes. Paper 02: structured questions in 2 hours 40 minutes — Section I has eight compulsory questions; Section II offers a choice of questions on Algebra & Graphs, Geometry & Trigonometry, and Vectors & Matrices. Paper 03 is the School-Based Assessment (SBA) project. Papers 01 and 02 together carry about 80% of the final grade; the SBA carries about 20%.',
    markingGuidance:
      'Mark schemes split marks between method (M) and accuracy (A): a correct method with one numerical slip still earns the method marks, so show all working, line by line — an answer with no working can earn almost nothing when it is wrong. Give final answers to the accuracy the question implies (3 significant figures unless stated; money to the nearest cent). In Paper 02 Section II, choose the questions whose topics you have genuinely covered — unanswered parts earn zero, so attempt every part of your chosen questions.',
    topics: [
      {
        id: 'number-theory',
        title: 'Number theory & computation',
        summary: 'Types of numbers, fractions, decimals and percentages, ratio, indices and standard form, HCF and LCM, number bases.',
      },
      {
        id: 'consumer-arithmetic',
        title: 'Consumer arithmetic',
        summary: 'Profit and loss, discount, sales tax, hire purchase, wages and salaries, insurance, currency conversion and simple interest.',
      },
      {
        id: 'sets',
        title: 'Sets',
        summary: 'Set notation and operations, Venn diagrams with two and three sets, solving word problems with sets.',
      },
      {
        id: 'measurement',
        title: 'Measurement',
        summary: 'Units and conversions, perimeter and area (including circles and composite shapes), volume and surface area, speed, density and scale drawings.',
      },
      {
        id: 'statistics-probability',
        title: 'Statistics & probability',
        summary: 'Collecting and presenting data, mean / median / mode, cumulative frequency and quartiles, probability of single and combined events.',
      },
      {
        id: 'algebra',
        title: 'Algebra',
        summary: 'Expressions and substitution, expanding and factorising, solving linear, simultaneous and quadratic equations, inequalities, changing the subject of a formula.',
      },
      {
        id: 'relations-functions-graphs',
        title: 'Relations, functions & graphs',
        summary: 'Functions and mappings, gradient and intercepts, graphs of linear and quadratic functions, solving equations graphically, distance–time and speed–time graphs.',
      },
      {
        id: 'geometry-trigonometry',
        title: 'Geometry & trigonometry',
        summary: 'Angles and polygons, constructions, transformations, circle theorems at a basic level, Pythagoras, sine and cosine rules, bearings and angles of elevation/depression.',
      },
      {
        id: 'vectors-matrices',
        title: 'Vectors & matrices',
        summary: 'Vector notation, addition and scalar multiplication, position vectors; matrix operations, determinants and inverses of 2×2 matrices, matrix transformations.',
      },
    ],
  },
  {
    id: 'csec-english-a',
    name: 'CSEC English A',
    track: 'CSEC',
    examFormat:
      'Paper 01: 60 multiple-choice items on language structure and comprehension (1 hour 30 minutes). Paper 02 (2 hours 40 minutes) has five sections: summary writing, comprehension of a prose passage, comprehension of a poem, an argumentative or discursive essay, and a short story. There is no SBA in English A.',
    markingGuidance:
      'Summary marks reward selecting the main points and restating them in your own words inside the word limit — copying chunks of the passage earns little. Essays are marked for content, organisation and language: a clear structure with developed ideas and accurate sentences outscores ambitious vocabulary with no argument. Comprehension answers must be grounded in the passage; quote briefly, then explain in your own words.',
    topics: [
      { id: 'comprehension', title: 'Reading comprehension', summary: 'Literal and inferential questions on prose and poetry; writer\u2019s purpose, tone and attitude.' },
      { id: 'summary', title: 'Summary writing', summary: 'Selecting main points, paraphrasing, and writing a connected summary within the word limit.' },
      { id: 'short-story', title: 'Short story writing', summary: 'Plot, character and setting; building tension and ending effectively within the word range.' },
      { id: 'argumentative', title: 'Argumentative & discursive writing', summary: 'Taking a position, developing reasons, handling the opposing view, persuasive language.' },
      { id: 'language-structure', title: 'Language structure & usage', summary: 'Grammar, sentence structure, punctuation and vocabulary as tested in Paper 01.' },
    ],
  },
  {
    id: 'csec-english-b',
    name: 'CSEC English B',
    track: 'CSEC',
    examFormat:
      'Paper 01: 60 multiple-choice items across drama, poetry and prose fiction (1 hour 30 minutes). Paper 02 (2 hours 40 minutes): three essay questions — one on the drama text, one on poetry, one on prose fiction — chosen from options on the set texts you studied.',
    markingGuidance:
      'Essays are marked for knowledge of the text, quality of analysis and personal response — retelling the plot earns little. Support every point with a quotation or close reference, and analyse how the writer\u2019s choices (imagery, structure, narration, stagecraft) create the effect you are claiming.',
    topics: [
      { id: 'drama', title: 'Drama: analysis & essay writing', summary: 'Themes, character, conflict and stagecraft in the set play.' },
      { id: 'poetry', title: 'Poetry: analysis & essay writing', summary: 'Comparing set poems by theme, mood, imagery and form.' },
      { id: 'prose', title: 'Prose fiction: analysis & essay writing', summary: 'Narrative voice, characterisation, setting and theme in the set novel or stories.' },
      { id: 'literary-devices', title: 'Literary devices & terminology', summary: 'The critical vocabulary — metaphor, irony, symbolism, foreshadowing — used accurately in essays.' },
    ],
  },
  {
    id: 'csec-integrated-science',
    name: 'CSEC Integrated Science',
    track: 'CSEC',
    examFormat:
      'Paper 01: 60 multiple-choice items (1 hour 15 minutes). Paper 02: six structured questions (2 hours). Paper 03 is the School-Based Assessment of practical skills, marked by your teacher across the course.',
    markingGuidance:
      'Structured questions often start from a diagram, table or experiment: read the data before answering, and tie conclusions to the numbers given. The SBA assesses practical skills — observation and recording, analysis and interpretation, and planning and design — so neat tables, labelled diagrams and honest results matter as much as correct ones.',
    topics: [
      { id: 'living-organisms', title: 'Living organisms & the environment', summary: 'Characteristics of living things, ecosystems, food chains and webs, conservation.' },
      { id: 'human-body', title: 'The human body & health', summary: 'Nutrition, the digestive, respiratory and circulatory systems, disease and hygiene.' },
      { id: 'energy', title: 'Energy: forms, transfer & use', summary: 'Forms of energy, electricity in the home, heat transfer, renewable and non-renewable sources.' },
      { id: 'materials', title: 'Materials & their uses', summary: 'States of matter, mixtures and separation, metals and non-metals, acids and alkalis in everyday life.' },
      { id: 'earth-space', title: 'Earth, weather & space', summary: 'The water cycle, weather and climate, the solar system, tides and seasons.' },
    ],
  },
  {
    id: 'csec-biology',
    name: 'CSEC Biology',
    track: 'CSEC',
    examFormat:
      'Paper 01: 60 multiple-choice items (1 hour 15 minutes). Paper 02: structured and data-analysis questions (2 hours). Paper 03 is the School-Based Assessment of laboratory skills across the course.',
    markingGuidance:
      'Data-analysis questions credit three separate things: reading values correctly from the graph or table, doing the right calculation or comparison, and stating a conclusion the data actually supports. Biological terms must be precise — write "water potential" and "active transport", not vague descriptions — because the mark scheme lists the exact terms it is looking for.',
    topics: [
      { id: 'cells-life-processes', title: 'Cells & life processes', summary: 'Cell structure, enzymes, nutrition and photosynthesis, respiration, transport in plants and animals.' },
      { id: 'coordination-control', title: 'Coordination, control & excretion', summary: 'The nervous and endocrine systems, homeostasis, the kidney and excretion, drugs and health.' },
      { id: 'reproduction-growth', title: 'Reproduction & growth', summary: 'Sexual and asexual reproduction, the human reproductive system, growth and development, STIs and contraception.' },
      { id: 'heredity-variation', title: 'Heredity & variation', summary: 'Genes and chromosomes, monohybrid crosses, variation, natural selection and genetic engineering.' },
      { id: 'disease', title: 'Disease & its control', summary: 'Pathogens, transmission, immunity and vaccination, chronic and lifestyle diseases.' },
      { id: 'environment', title: 'Organisms & their environment', summary: 'Ecosystems, nutrient cycles, pollution and conservation of Caribbean environments.' },
    ],
  },
  {
    id: 'csec-chemistry',
    name: 'CSEC Chemistry',
    track: 'CSEC',
    examFormat:
      'Paper 01: 60 multiple-choice items (1 hour 15 minutes). Paper 02: structured questions (2 hours). Paper 03 is the School-Based Assessment of laboratory skills across the course.',
    markingGuidance:
      'Equations must be balanced, with state symbols when the question asks for them — an unbalanced equation usually loses the mark entirely. Mole and concentration calculations earn method marks step by step: write the formula, substitute, then answer with its unit. Observation questions ("what do you see?") credit what is visible — colour change, effervescence — not the name of the product formed.',
    topics: [
      { id: 'states-atomic', title: 'States of matter & atomic structure', summary: 'Particle theory, atoms and ions, electron configuration, the periodic table and trends.' },
      { id: 'bonding-structure', title: 'Bonding & structure', summary: 'Ionic, covalent and metallic bonding; how structure explains properties of substances.' },
      { id: 'acids-bases-salts', title: 'Acids, bases & salts', summary: 'Properties and reactions, preparation of salts, pH and indicators, qualitative analysis of ions.' },
      { id: 'redox-electrochemistry', title: 'Oxidation, reduction & electrochemistry', summary: 'Oxidation numbers, redox reactions, electrolysis and its industrial uses.' },
      { id: 'rates-energetics', title: 'Rates of reaction & energetics', summary: 'Factors affecting rate, collision theory, exothermic and endothermic reactions, energy profiles.' },
      { id: 'metals-organic', title: 'Metals & organic chemistry', summary: 'The reactivity series and extraction of metals; hydrocarbons, alcohols and carboxylic acids, polymers.' },
    ],
  },
  {
    id: 'csec-physics',
    name: 'CSEC Physics',
    track: 'CSEC',
    examFormat:
      'Paper 01: 60 multiple-choice items (1 hour 15 minutes). Paper 02: structured questions (2 hours). Paper 03 is the School-Based Assessment of practical skills (observation/recording, analysis/interpretation, planning/design).',
    markingGuidance:
      'Every calculation is marked in stages: correct formula, correct substitution, correct answer WITH its unit — the unit carries its own mark and is the one students lose most. Graphs must have labelled axes with units and a best-fit line; plotting points alone does not earn the analysis marks.',
    topics: [
      { id: 'measurement-units', title: 'Measurement & units', summary: 'SI units, precision, vectors vs scalars, reading instruments accurately.' },
      { id: 'mechanics', title: 'Mechanics: forces, motion & energy', summary: 'Speed, velocity and acceleration, Newton\u2019s laws, momentum, work, energy and power, machines.' },
      { id: 'thermal', title: 'Thermal physics & energy transfer', summary: 'Temperature and heat, expansion, conduction, convection and radiation, specific heat capacity.' },
      { id: 'electricity-magnetism', title: 'Electricity & magnetism', summary: 'Circuits, Ohm\u2019s law, series and parallel, electromagnetism, motors and transformers, household electricity.' },
      { id: 'waves-optics', title: 'Waves, light & sound', summary: 'Wave properties, reflection and refraction, lenses and the eye, sound and the electromagnetic spectrum.' },
      { id: 'atomic-physics', title: 'Atomic & nuclear physics', summary: 'Atomic structure, radioactivity, half-life and nuclear energy.' },
    ],
  },
  {
    id: 'csec-social-studies',
    name: 'CSEC Social Studies',
    track: 'CSEC',
    examFormat:
      'Paper 01: 60 multiple-choice items (1 hour 15 minutes). Paper 02: structured questions and extended-writing questions (2 hours 10 minutes). Paper 03 is the School-Based Assessment: a research project on a problem in your community or school.',
    markingGuidance:
      'Structured questions climb a ladder — knowledge first, then application, then analysis — so the last parts of a question are worth the most and need developed answers with Caribbean examples. For the SBA, marks are spread across the statement of the problem, method of investigation, data presentation, analysis and recommendations: a tidy, complete project outscores a brilliant but unfinished one.',
    topics: [
      { id: 'individual-family', title: 'The individual, family & social groups', summary: 'Socialisation, family types and functions, social groups and institutions.' },
      { id: 'government-institutions', title: 'Government & social institutions', summary: 'Systems of government, electoral processes, education, health and justice systems.' },
      { id: 'development-resources', title: 'Sustainable development & use of resources', summary: 'Population, resources, agriculture, industry, tourism and environmental sustainability.' },
      { id: 'regional-integration', title: 'Regional integration & common heritage', summary: 'Caribbean history and culture, CARICOM and the OECS, benefits and challenges of integration.' },
      { id: 'consumer-communication', title: 'Consumer affairs, communication & tourism', summary: 'Consumer rights and protection, mass media and technology, the tourism product.' },
    ],
  },
  {
    id: 'csec-principles-of-business',
    name: 'CSEC Principles of Business',
    track: 'CSEC',
    examFormat:
      'Paper 01: 60 multiple-choice items (1 hour 15 minutes). Paper 02: structured, case-based questions (2 hours). Paper 03 is the School-Based Assessment: a proposal for establishing a business or a report on an existing one.',
    markingGuidance:
      'Paper 02 questions are built on a case: marks go to answers applied to the business in the scenario, using its details. The same point made generically scores less. In the SBA, every section of the required profile (description, organisation, marketing, finance) carries its own marks — complete all of them.',
    topics: [
      { id: 'business-environment', title: 'The business environment & entrepreneurship', summary: 'Why businesses exist, types of economic systems, the entrepreneur, stakeholders and social responsibility.' },
      { id: 'establishing-business', title: 'Establishing & organising a business', summary: 'Forms of business organisation, business documents, feasibility and business plans, departments and structure.' },
      { id: 'legal-aspects', title: 'Legal aspects of business', summary: 'Contracts, insurance, taxation basics, employment law and consumer protection.' },
      { id: 'marketing', title: 'Marketing', summary: 'The marketing mix, market research, advertising and promotion, e-commerce and customer service.' },
      { id: 'finance', title: 'Business finance & accounts', summary: 'Sources of finance, budgeting, financial statements, ratios and break-even analysis.' },
      { id: 'production-trade', title: 'Production, logistics & trade', summary: 'Production methods and productivity, supply chains, domestic and international trade, logistics.' },
    ],
  },
  {
    id: 'csec-information-technology',
    name: 'CSEC Information Technology',
    track: 'CSEC',
    examFormat:
      'Paper 01: 60 multiple-choice items (1 hour 15 minutes). Paper 02: structured theory questions (2 hours 15 minutes). Paper 03 is the School-Based Assessment: practical tasks in word processing, spreadsheets, databases, programming and web documents, completed during the course.',
    markingGuidance:
      'Structured answers must use the correct technical terms — "primary storage" and "secondary storage" score where "memory" alone may not. SBA practical tasks are marked against a feature checklist: every required feature (a formula, a query, a mail merge field) must actually be present and working in the file you submit.',
    topics: [
      { id: 'computer-systems', title: 'Computer systems, hardware & software', summary: 'The CPU and storage, input/output devices, operating systems and types of software.' },
      { id: 'data-databases', title: 'Data, files & databases', summary: 'Data representation, file organisation, database design, queries and reports.' },
      { id: 'networks-internet', title: 'Networks & the internet', summary: 'Network types and topologies, internet services, the web, security threats and protection.' },
      { id: 'programming', title: 'Programming concepts & problem solving', summary: 'Algorithms, pseudocode and flowcharts, program constructs, testing and documentation.' },
      { id: 'productivity-tools', title: 'Productivity tools', summary: 'Word processing, spreadsheets with formulas and charts, presentations and web page creation.' },
      { id: 'impacts', title: 'Impacts of IT', summary: 'Effects on jobs and society, privacy, intellectual property, health and safety, careers in IT.' },
    ],
  },
  {
    id: 'csec-spanish',
    name: 'CSEC Spanish',
    track: 'CSEC',
    examFormat:
      'Paper 01: multiple-choice listening and reading comprehension (1 hour 15 minutes). Paper 02: free-response writing — a dialogue completion, a letter or email, guided compositions and a contextualised gap-fill (1 hour 30 minutes). Paper 03 is the school-based oral examination: a prepared topic conversation and reading aloud, assessed by your teacher.',
    markingGuidance:
      'Writing is marked for communication, vocabulary range and accuracy together. Complete the whole task first — an answer that covers every bullet point beats a shorter, polished one that misses two. In the oral, marks reward sustaining the conversation and using a range of tenses, not memorised speeches delivered perfectly.',
    topics: [
      { id: 'listening', title: 'Listening comprehension', summary: 'Announcements, dialogues and short passages; listening for gist, detail and inference.' },
      { id: 'reading', title: 'Reading comprehension', summary: 'Signs, adverts, letters and short texts; vocabulary in context.' },
      { id: 'directed-writing', title: 'Directed writing: dialogues, letters & emails', summary: 'Completing dialogues naturally and writing letters/emails that cover every set point.' },
      { id: 'composition', title: 'Guided composition', summary: 'Writing connected paragraphs from picture or written stimuli, in past and future frames.' },
      { id: 'grammar-vocabulary', title: 'Grammar & vocabulary in context', summary: 'Present, preterite, imperfect and future tenses; ser vs estar; high-frequency themes: home, school, health, travel, environment.' },
    ],
  },
  {
    id: 'csec-caribbean-history',
    name: 'CSEC Caribbean History',
    track: 'CSEC',
    examFormat:
      'Paper 01: 60 multiple-choice items (1 hour 15 minutes). Paper 02: structured questions and essay questions organised by theme (2 hours 10 minutes). Paper 03 is the School-Based Assessment: a research project on a historical topic or local study.',
    markingGuidance:
      'Essay marks climb a ladder: accurate knowledge first, then explanation of causes and consequences, then judgement — weighing evidence and reaching a supported conclusion about the exact question asked. Structured questions pair sources with knowledge questions; source answers must work with the source (who made it, why, what it shows) rather than retelling it.',
    topics: [
      { id: 'indigenous-peoples', title: 'The Indigenous Peoples & European arrival', summary: 'Taino and Kalinago societies, Columbus and colonisation, the encomienda and demographic collapse.' },
      { id: 'slavery', title: 'Slavery & the plantation system', summary: 'The transatlantic slave trade, plantation life and economy, resistance and revolt.' },
      { id: 'emancipation', title: 'Emancipation & its aftermath', summary: 'Abolition, apprenticeship, free villages, and the post-1838 labour problem.' },
      { id: 'alternatives-immigration', title: 'Alternatives to sugar & immigration', summary: 'Indentured immigration from India, China and Africa; peasantries and new industries.' },
      { id: 'federation-independence', title: 'Federation, independence & integration', summary: 'The West Indies Federation, independence movements, CARICOM and regional identity.' },
      { id: 'us-caribbean', title: 'The US in the Caribbean & Caribbean identity', summary: 'US influence and intervention, migration, cultural expression and Caribbean identity today.' },
    ],
  },
]
