/**
 * Examination Academy — New York Regents curriculum data (Phase 4).
 *
 * Topic lists follow the structure of the NYSED course outlines for
 * each Regents subject. Regents Algebra I is a pilot subject (full
 * topic detail); the rest carry strand-level topic lists. Exam-format
 * and marking notes are curriculum-level guidance for students, not
 * official NYSED scoring documents — Karlene (the teacher) reviews
 * this content before it faces students (roadmap approval item A6).
 */

import type { CurriculumSubject, TrackGuidance } from './types'

export const REGENTS_GUIDANCE: TrackGuidance = {
  track: 'Regents',
  title: 'New York Regents Exams',
  overview:
    'Regents Examinations are New York State secondary school exams, administered by NYSED, usually taken at the end of the course in January, June or August. Most diplomas require passing scores on a set of Regents exams across English, mathematics, science and social studies.',
  grading:
    'Each exam is scored from raw credits and converted to a scaled score of 0–100. A scaled score of 65 is the standard passing mark for a Regents diploma. Your school reports the scaled score, not the raw credit total.',
  markingStyle:
    'Multiple-choice parts are machine-scored. Constructed-response parts are marked by teachers against a state rubric, and partial credit is real: a correct method with one slip usually still earns most of a question\u2019s credits. Showing your working is never wasted on a Regents paper.',
}

export const REGENTS_SUBJECTS: CurriculumSubject[] = [
  {
    id: 'regents-algebra-i',
    name: 'Regents Algebra I',
    track: 'Regents',
    pilot: true,
    examFormat:
      'Four parts in 3 hours. Part I: 24 multiple-choice questions (2 credits each). Part II: 8 short constructed-response questions (2 credits each). Part III: 4 extended-response questions (4 credits each). Part IV: 1 extended-response question (6 credits). The 86 raw credits are converted to a scaled score of 0–100; 65 passes.',
    markingGuidance:
      'Constructed-response parts award partial credit: a correct method with one arithmetic slip still earns most of the credit, so show every step. Graphing questions credit correct shape and key features even with a labelling slip. Where a question says "justify" or "explain", a correct answer with no reasoning earns little — write the equation or property you used.',
    topics: [
      {
        id: 'real-numbers-expressions',
        title: 'The real number system & expressions',
        summary: 'Rational vs irrational numbers, evaluating and simplifying expressions, properties of operations and exponents.',
      },
      {
        id: 'linear-equations-inequalities',
        title: 'Solving linear equations & inequalities',
        summary: 'One- and multi-step equations, literal equations, inequalities and compound inequalities, solution sets on a number line.',
      },
      {
        id: 'functions-intro',
        title: 'Functions: notation, domain & range',
        summary: 'Recognising functions from tables, graphs and mappings; evaluating f(x); reading domain and range.',
      },
      {
        id: 'linear-functions',
        title: 'Linear functions & their graphs',
        summary: 'Slope and intercepts, slope-intercept / point-slope / standard form, horizontal and vertical lines, modelling with linear functions.',
      },
      {
        id: 'systems',
        title: 'Systems of equations & inequalities',
        summary: 'Solving by graphing, substitution and elimination; systems of inequalities; real-world constraints problems.',
      },
      {
        id: 'sequences',
        title: 'Sequences',
        summary: 'Arithmetic and geometric sequences, explicit and recursive formulas, sequences as functions.',
      },
      {
        id: 'polynomials-factoring',
        title: 'Polynomials & factoring',
        summary: 'Adding, subtracting and multiplying polynomials; factoring by GCF, trinomials and difference of squares.',
      },
      {
        id: 'quadratics',
        title: 'Quadratic functions & equations',
        summary: 'Graphs and transformations, solving by factoring, completing the square and the quadratic formula, the discriminant, linear–quadratic systems.',
      },
      {
        id: 'exponentials',
        title: 'Exponential functions',
        summary: 'Exponential growth and decay, graphs and key features, comparing linear vs exponential models.',
      },
      {
        id: 'radicals',
        title: 'Irrational numbers & radicals',
        summary: 'Simplifying square roots, operations with radicals, square root functions and their graphs.',
      },
      {
        id: 'statistics',
        title: 'Statistics & data analysis',
        summary: 'Dot plots, box plots and histograms; mean, median, mode, IQR and standard deviation; scatter plots, line of best fit, correlation vs causation, residuals and two-way tables.',
      },
    ],
  },
  {
    id: 'regents-geometry',
    name: 'Regents Geometry',
    track: 'Regents',
    examFormat:
      'Four parts in 3 hours. Part I: 24 multiple-choice questions (2 credits each). Part II: 7 constructed-response questions (2 credits each). Part III: 3 questions (4 credits each). Part IV: 1 question (6 credits). The 80 raw credits convert to a scaled score of 0–100; 65 passes.',
    markingGuidance:
      'Proof questions earn credit step by step: each justified statement in a correct chain earns its mark even if the final step is missing. Constructions are marked on the visible compass arcs and lines — never erase your construction marks. Diagram questions credit a correct setup (equation or marked diagram) even when the arithmetic slips.',
    topics: [
      { id: 'transformations-congruence', title: 'Transformations & congruence', summary: 'Translations, reflections, rotations and dilations; proving triangles congruent.' },
      { id: 'constructions', title: 'Euclidean constructions', summary: 'Copying segments and angles, bisectors, perpendicular and parallel lines, inscribed polygons.' },
      { id: 'proof', title: 'Proof: formal & coordinate', summary: 'Two-column and paragraph proofs; proving geometric relationships with coordinates, slope and distance.' },
      { id: 'similarity-trigonometry', title: 'Similarity & right-triangle trigonometry', summary: 'Similar triangles, proportions, sine / cosine / tangent, solving real-world angle-of-elevation problems.' },
      { id: 'circles', title: 'Circles', summary: 'Arcs and angles, chords, secants and tangents, arc length and sector area, equations of circles.' },
      { id: 'area-volume', title: 'Area, surface area & volume', summary: 'Perimeter and area of polygons, volume and surface area of prisms, cylinders, pyramids, cones and spheres, density and design problems.' },
    ],
  },
  {
    id: 'regents-algebra-ii',
    name: 'Regents Algebra II',
    track: 'Regents',
    examFormat:
      'Four parts in 3 hours. Part I: 24 multiple-choice questions (2 credits each). Part II: 8 constructed-response questions (2 credits each). Part III: 4 questions (4 credits each). Part IV: 1 question (6 credits). The 86 raw credits convert to a scaled score of 0–100; 65 passes.',
    markingGuidance:
      'Partial credit rewards correct method: set up the right equation, logarithm or distribution and you earn most of the credits even with a slip at the end. For statistics questions, name the distribution or procedure you are using — markers credit correct reasoning about simulation, margin of error and normal models.',
    topics: [
      { id: 'functions-inverses', title: 'Functions, inverses & transformations', summary: 'Function families, inverses, transformations of graphs, average rate of change.' },
      { id: 'polynomials-rational', title: 'Polynomial & rational expressions', summary: 'Factoring and dividing polynomials, remainder theorem, rational expressions and equations.' },
      { id: 'radicals-complex', title: 'Radicals & complex numbers', summary: 'Radical equations, rational exponents, imaginary and complex arithmetic.' },
      { id: 'exponentials-logs', title: 'Exponential & logarithmic functions', summary: 'Logarithm laws, solving exponential and logarithmic equations, modelling growth and decay.' },
      { id: 'sequences-series', title: 'Sequences & series', summary: 'Sigma notation, arithmetic and geometric series, finite and infinite sums.' },
      { id: 'trigonometry', title: 'Trigonometry & the unit circle', summary: 'Radian measure, unit circle values, graphs of sine and cosine, trigonometric identities and equations.' },
      { id: 'probability-statistics', title: 'Probability & statistical inference', summary: 'Normal distribution, regression, probability models, simulation and inference.' },
    ],
  },
  {
    id: 'regents-ela',
    name: 'Regents English Language Arts (ELA)',
    track: 'Regents',
    examFormat:
      'Three parts in 3 hours. Part 1 (Reading): 24 multiple-choice questions over several literary and informational texts. Part 2 (Writing from Sources): one argument essay built from provided sources. Part 3 (Text Analysis): one response analysing a single text\u2019s central idea and writing strategy.',
    markingGuidance:
      'Essays are scored holistically on content, analysis, use of evidence, organisation and language. A claim earns marks only when it is backed with direct text evidence that you explain — a quotation dropped in without commentary scores far less. In Part 2, use most of the sources and acknowledge an opposing claim.',
    topics: [
      { id: 'reading-central-ideas', title: 'Reading: central ideas & analysis', summary: 'Identifying central ideas, author\u2019s purpose and how details develop a text.' },
      { id: 'text-evidence', title: 'Citing text evidence', summary: 'Choosing the strongest quotations and connecting them to a claim.' },
      { id: 'vocabulary-context', title: 'Vocabulary in context', summary: 'Working out word meaning from context, connotation and tone.' },
      { id: 'argument-essay', title: 'Part 2: argument essay from sources', summary: 'Building a claim, using source evidence, addressing counterclaims, organising an essay.' },
      { id: 'text-analysis', title: 'Part 3: text-analysis response', summary: 'Analysing a central idea and one writing strategy (imagery, structure, point of view) with evidence.' },
      { id: 'language-conventions', title: 'Language & conventions', summary: 'Sentence control, clarity and editing your own writing under time pressure.' },
    ],
  },
  {
    id: 'regents-global-history',
    name: 'Regents Global History & Geography',
    track: 'Regents',
    examFormat:
      'Three parts in 3 hours. Part I: 28 stimulus-based multiple-choice questions. Part II: short-answer CRQ (constructed-response) sets based on documents. Part III: an Enduring Issues essay drawn from a set of documents.',
    markingGuidance:
      'CRQ answers earn credit for an accurate claim backed by evidence from the document — cite the document, don\u2019t just copy it. Sourcing questions credit identifying the author\u2019s purpose, audience or bias. The Enduring Issues essay is scored on a rubric: define the issue, take a position, and support it with specific historical evidence from at least three documents.',
    topics: [
      { id: 'ancient-medieval', title: 'Ancient & medieval worlds', summary: 'Early civilisations, belief systems, classical empires, feudalism and trade networks.' },
      { id: 'early-modern', title: 'Early modern era & global exchange', summary: 'Renaissance, exploration, the Columbian Exchange, absolutism and the Ottoman and Mughal worlds.' },
      { id: 'revolutions', title: 'Enlightenment & revolutions', summary: 'Scientific Revolution, Enlightenment ideas, American, French, Haitian and Latin American revolutions.' },
      { id: 'industrialization-imperialism', title: 'Industrialization & imperialism', summary: 'The Industrial Revolution, capitalism and socialism, imperialism in Africa and Asia, Meiji Japan.' },
      { id: 'world-wars', title: 'World wars & the interwar period', summary: 'Causes and consequences of WWI, the Russian Revolution, totalitarianism, WWII and the Holocaust.' },
      { id: 'cold-war', title: 'Cold War & decolonization', summary: 'Superpower rivalry, independence movements in Asia and Africa, the Middle East, communist China.' },
      { id: 'globalization', title: 'Globalization & contemporary issues', summary: 'Economic interdependence, human rights, terrorism, migration, environmental challenges.' },
      { id: 'enduring-issues', title: 'Enduring issues essay', summary: 'Identifying an enduring issue across documents and arguing its significance and impact over time.' },
    ],
  },
  {
    id: 'regents-us-history',
    name: 'Regents U.S. History & Government',
    track: 'Regents',
    examFormat:
      'Three parts in 3 hours. Part I: 28 stimulus-based multiple-choice questions. Part II: short-answer CRQ sets based on documents. Part III: a Civic Literacy essay drawn from a set of documents about a constitutional or civic issue.',
    markingGuidance:
      'CRQs credit accurate claims supported with document evidence; sourcing questions credit purpose, audience and reliability. The Civic Literacy essay is scored on a rubric: explain the constitutional issue, discuss the differing perspectives in the documents, and support your analysis with outside historical knowledge as well as the documents.',
    topics: [
      { id: 'foundations', title: 'Colonial era & the Constitution', summary: 'Colonisation, the Revolution, the Articles of Confederation, the Constitution and the Bill of Rights.' },
      { id: 'expansion-civil-war', title: 'Expansion, Civil War & Reconstruction', summary: 'Manifest Destiny, sectionalism, the Civil War, Reconstruction and its amendments.' },
      { id: 'industrialization', title: 'Industrialization & immigration', summary: 'Big business, labour movements, urbanisation, immigration and the Gilded Age.' },
      { id: 'reform-world-wars', title: 'Reform movements & the world wars', summary: 'Progressivism, imperialism and WWI, the 1920s, and the road into WWII.' },
      { id: 'depression-cold-war', title: 'Great Depression, WWII & the Cold War', summary: 'The New Deal, WWII at home and abroad, containment, Korea and Vietnam.' },
      { id: 'modern-america', title: 'Civil rights & modern America', summary: 'The civil rights movement, the Great Society, Watergate, the conservative resurgence and contemporary issues.' },
      { id: 'civic-literacy', title: 'Civic literacy essay & CRQs', summary: 'Analysing constitutional issues — rights, federalism, checks and balances — from documents.' },
    ],
  },
  {
    id: 'regents-living-environment',
    name: 'Regents Living Environment',
    track: 'Regents',
    examFormat:
      'Four parts in 3 hours: Part A (30 multiple-choice), Part B-1 (13 multiple-choice), Part B-2 (13 short-answer), Part C (17 short-answer) and Part D (15 lab-based questions built on the four required laboratory activities). Raw credits convert to a scaled score of 0–100; 65 passes.',
    markingGuidance:
      'Short answers are marked against a state answer key, so precise scientific vocabulary earns the credit — "homeostasis" scores where "balance" may not. Graph questions credit correctly plotted, labelled data with a line drawn as directed. Part D rewards having actually done and understood the required labs (beads, beaks, chromatography, gel electrophoresis).',
    topics: [
      { id: 'cells-homeostasis', title: 'Cells & homeostasis', summary: 'Cell structure and function, enzymes, diffusion, feedback mechanisms and body systems working together.' },
      { id: 'genetics', title: 'Genetics & heredity', summary: 'DNA and protein synthesis, mutations, genetic crosses, biotechnology and genetic engineering.' },
      { id: 'reproduction-development', title: 'Reproduction & development', summary: 'Mitosis and meiosis, asexual vs sexual reproduction, embryonic development, reproductive technologies.' },
      { id: 'evolution', title: 'Evolution & classification', summary: 'Natural selection, speciation, evidence for evolution, classification of organisms.' },
      { id: 'ecology', title: 'Ecology & human impact', summary: 'Energy flow, food webs, biodiversity, carrying capacity, pollution, climate change and resource use.' },
      { id: 'experiments-labs', title: 'Scientific method & required labs', summary: 'Experimental design, variables and data analysis; the four required laboratory activities.' },
    ],
  },
  {
    id: 'regents-earth-science',
    name: 'Regents Earth Science',
    track: 'Regents',
    examFormat:
      'A written exam in three parts (multiple-choice and short-answer, 85 credits) taken in 3 hours, plus a separate performance test (lab practical) at stations. The Earth Science Reference Tables (ESRT) are provided and are essential throughout; raw credits convert to a scaled score of 0–100.',
    markingGuidance:
      'Many answers come straight from the Reference Tables — markers expect you to use them, and measurement/map questions allow small tolerance ranges when your method is right. Always include units. Short answers credit specific ESRT-based evidence (for example, naming the exact rock property or map symbol you used).',
    topics: [
      { id: 'rocks-minerals', title: 'Rocks, minerals & Earth\u2019s interior', summary: 'Mineral properties, the rock cycle, igneous / sedimentary / metamorphic identification, Earth\u2019s layers.' },
      { id: 'plate-tectonics', title: 'Plate tectonics & landscape', summary: 'Plate boundaries, earthquakes and volcanoes, landscape regions and topographic maps.' },
      { id: 'weathering-erosion', title: 'Weathering, erosion & deposition', summary: 'Weathering processes, stream erosion, glaciers, wind and wave action, sorting of sediments.' },
      { id: 'earth-history', title: 'Earth history & the rock record', summary: 'Relative and absolute dating, fossils, geologic time scale, correlation of rock layers.' },
      { id: 'astronomy', title: 'Astronomy & Earth\u2019s motions', summary: 'Rotation and revolution, seasons, the Moon and tides, the solar system and stars.' },
      { id: 'weather-climate', title: 'Weather & climate', summary: 'Atmospheric variables, air masses and fronts, weather maps, climate factors and change.' },
      { id: 'maps-measurement', title: 'Maps, measurement & the ESRT', summary: 'Latitude/longitude, contour lines, gradient and profile calculations, using the Reference Tables fluently.' },
    ],
  },
  {
    id: 'regents-chemistry',
    name: 'Regents Chemistry',
    track: 'Regents',
    examFormat:
      'Four parts in 3 hours: Part A (30 multiple-choice), Part B-1 (20 multiple-choice), Part B-2 (15 short-answer) and Part C (15 short-answer) — 85 credits, converted to a scaled score of 0–100. The Chemistry Reference Tables are provided.',
    markingGuidance:
      'Calculation questions award credit for the correct setup — formula, substitution with units — even when the final arithmetic slips, so always show the setup and round to the correct significant figures. Balanced equations need correct formulas first: an equation built on a wrong formula earns no credit, so check charges and diatomics before balancing.',
    topics: [
      { id: 'atomic-structure', title: 'Atomic structure & the periodic table', summary: 'Subatomic particles, electron configurations, isotopes, periodic trends and properties of groups.' },
      { id: 'bonding', title: 'Chemical bonding', summary: 'Ionic, covalent and metallic bonding, Lewis structures, molecular polarity and intermolecular forces.' },
      { id: 'matter-energy', title: 'Matter, energy & phase changes', summary: 'States of matter, gas laws, heat calculations, phase diagrams and solutions.' },
      { id: 'kinetics-equilibrium', title: 'Kinetics & equilibrium', summary: 'Collision theory, reaction rates, potential energy diagrams, Le Chatelier\u2019s principle, entropy.' },
      { id: 'acids-bases', title: 'Acids, bases & salts', summary: 'Arrhenius and Bronsted behaviour, pH, titrations, indicators and electrolytes.' },
      { id: 'redox-organic', title: 'Redox & organic chemistry', summary: 'Oxidation numbers, electrochemical cells, hydrocarbon families and organic reactions.' },
    ],
  },
  {
    id: 'regents-physics',
    name: 'Regents Physics',
    track: 'Regents',
    examFormat:
      'Four parts in 3 hours: Part A (35 multiple-choice), Part B-1 (15 multiple-choice), Part B-2 (15 short-answer) and Part C (20 credits of extended questions) — 85 credits, converted to a scaled score of 0–100. The Physics Reference Tables are provided.',
    markingGuidance:
      'Show the equation, substitution with units, and the final answer with units — each stage carries credit, and a correct numerical answer with the wrong unit loses its mark. Vector questions credit correct diagrams and direction; graph questions credit reading slope and area for their physical meanings.',
    topics: [
      { id: 'kinematics', title: 'Motion & kinematics', summary: 'Displacement, velocity, acceleration, motion graphs and projectile motion.' },
      { id: 'forces', title: 'Forces & Newton\u2019s laws', summary: 'Force diagrams, friction, Newton\u2019s three laws, gravitation and circular motion.' },
      { id: 'energy-momentum', title: 'Work, energy & momentum', summary: 'Work and power, kinetic and potential energy, conservation of energy and momentum, collisions.' },
      { id: 'electricity', title: 'Electricity & circuits', summary: 'Charge and fields, current, voltage and resistance, series and parallel circuits, electric power.' },
      { id: 'waves', title: 'Waves: sound & light', summary: 'Wave properties, reflection, refraction, diffraction, resonance and the electromagnetic spectrum.' },
      { id: 'modern-physics', title: 'Modern physics & the standard model', summary: 'The photoelectric effect, atomic models, energy levels, and the particles of the standard model.' },
    ],
  },
  {
    id: 'regents-spanish',
    name: 'Regents Spanish',
    track: 'Regents',
    examFormat:
      'The Checkpoint B examination: a listening section and a reading section of multiple-choice questions based on authentic material, plus two writing tasks — a short note or message and a longer composition. Speaking is assessed by your teacher across the school year.',
    markingGuidance:
      'Writing is scored on task completion, vocabulary range and grammatical accuracy together. Comprehensible Spanish with some errors scores far better than very short, safe sentences: attempt every bullet of the task, use connectors, and vary your verbs. In listening and reading, answers must come from the passage — outside knowledge earns nothing.',
    topics: [
      { id: 'listening', title: 'Listening comprehension', summary: 'Understanding announcements, conversations and narratives; listening for gist and detail.' },
      { id: 'reading', title: 'Reading comprehension', summary: 'Reading adverts, articles and stories; inferring meaning and purpose.' },
      { id: 'writing', title: 'Guided writing: notes & compositions', summary: 'Writing notes, messages, emails and short compositions that cover every task bullet.' },
      { id: 'speaking', title: 'Speaking (school-based checkpoint)', summary: 'Sustaining conversation, narrating in past tenses, asking and answering questions.' },
      { id: 'grammar-context', title: 'Grammar & vocabulary in context', summary: 'Present, preterite and imperfect tenses, ser vs estar, object pronouns, high-frequency vocabulary themes.' },
    ],
  },
]
