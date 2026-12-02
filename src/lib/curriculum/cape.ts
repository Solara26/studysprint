/**
 * Examination Academy — CAPE (Caribbean Advanced Proficiency
 * Examination) curriculum data (Phase 4).
 *
 * Topic lists follow the module structure of the CXC syllabuses.
 * CAPE Biology Unit 1 is a pilot subject (full topic detail, mapped
 * to its three modules); the rest carry strand-level topic lists
 * spanning the units in the app catalog. Exam-format and marking
 * notes are curriculum-level guidance for students, not official CXC
 * mark schemes — Karlene (the teacher) reviews this content before
 * it faces students (roadmap approval item A6).
 */

import type { CurriculumSubject, TrackGuidance } from './types'

export const CAPE_GUIDANCE: TrackGuidance = {
  track: 'CAPE',
  title: 'CAPE — Caribbean Advanced Proficiency Examination',
  overview:
    'CAPE is CXC\u2019s advanced-level qualification, taken after CSEC in sixth form or community college. Each subject is divided into Units (usually two), and each Unit into three Modules. Most units combine two written papers with a School-Based Assessment.',
  grading:
    'Units are graded I–VII overall, with Grades I–V accepted as passes. CXC also reports a grade for each Module, so your results show exactly which third of the unit was strongest — useful evidence when you revise for the next unit.',
  markingStyle:
    'CAPE marking is banded and analytical: answers are placed in bands by the quality of knowledge, application and evaluation, not by counting facts alone. Extended answers reach the top bands through linked reasoning — observation, mechanism, consequence — and precise technical language. As at CSEC, calculation questions award method marks step by step.',
}

export const CAPE_SUBJECTS: CurriculumSubject[] = [
  {
    id: 'cape-biology',
    name: 'CAPE Biology',
    track: 'CAPE',
    pilot: true,
    examFormat:
      'Unit 1: Paper 01 — 45 multiple-choice items (1 hour 30 minutes). Paper 02 — structured questions and extended essays (2 hours 30 minutes). Paper 03 — the School-Based Assessment: laboratory investigations marked across the course. Grades are reported overall and per Module (Module 1: Cell and Molecular Biology; Module 2: Genetics, Variation and Natural Selection; Module 3: Reproduction and Development).',
    markingGuidance:
      'Mark schemes reward precise biological language and linked reasoning: state the observation, then the mechanism, then the consequence. Data questions credit correct manipulation — rates, ratios, percentage change, chi-squared — with the working shown. Essays are banded: a structured argument built on named examples and correct terminology reaches the top band, while a list of memorised facts stays in the middle bands however long it is. Practical (SBA) work is marked on planning, manipulation, analysis and presentation — raw results tables must be complete and honestly recorded.',
    topics: [
      {
        id: 'cell-structure',
        title: 'Module 1 · Cell structure & organisation',
        summary: 'Ultrastructure of plant and animal cells, organelle functions, microscopy and magnification calculations, levels of organisation.',
      },
      {
        id: 'biomolecules',
        title: 'Module 1 · Biological molecules',
        summary: 'Carbohydrates, lipids and proteins: structure, bonding and function; biochemical tests; the properties and roles of water.',
      },
      {
        id: 'enzymes',
        title: 'Module 1 · Enzymes',
        summary: 'Mode of action, factors affecting activity, competitive and non-competitive inhibition, immobilised enzymes and industrial uses.',
      },
      {
        id: 'membranes-transport',
        title: 'Module 1 · Cell membranes & transport',
        summary: 'The fluid mosaic model, diffusion, osmosis and water potential, active transport, endocytosis and exocytosis.',
      },
      {
        id: 'nucleic-acids',
        title: 'Module 1 · Nucleic acids & protein synthesis',
        summary: 'DNA and RNA structure, semi-conservative replication, transcription and translation, the genetic code, gene mutation.',
      },
      {
        id: 'cell-division',
        title: 'Module 1 · Cell division: mitosis & meiosis',
        summary: 'The cell cycle, stages and significance of mitosis and meiosis, and how meiosis generates variation.',
      },
      {
        id: 'inheritance',
        title: 'Module 2 · Genetic inheritance',
        summary: 'Monohybrid and dihybrid crosses, codominance and multiple alleles, sex linkage, epistasis, and chi-squared tests of ratios.',
      },
      {
        id: 'variation-selection',
        title: 'Module 2 · Variation & natural selection',
        summary: 'Continuous and discontinuous variation, mutation and recombination as sources, selection pressures, evolution and speciation.',
      },
      {
        id: 'gene-technology',
        title: 'Module 2 · Genetic engineering & biotechnology',
        summary: 'Recombinant DNA technology, PCR and gel electrophoresis, gene therapy and GM organisms, ethical and social issues.',
      },
      {
        id: 'reproduction-development',
        title: 'Module 3 · Reproduction & development',
        summary: 'Gametogenesis and fertilisation in mammals and flowering plants, hormonal control, early development and growth.',
      },
    ],
  },
  {
    id: 'cape-chemistry',
    name: 'CAPE Chemistry',
    track: 'CAPE',
    examFormat:
      'Each Unit: Paper 01 — 45 multiple-choice items (1 hour 30 minutes). Paper 02 — structured questions and extended responses (2 hours 30 minutes). Paper 03 — the School-Based Assessment of laboratory work. Grades are reported overall and per Module.',
    markingGuidance:
      'Calculations are marked stepwise — formula, substitution, answer with unit and sensible significant figures — so a single slip costs one mark, not the question. Organic mechanism questions credit correct curly-arrow direction and named intermediates; descriptive answers reach the top bands when properties are explained from structure and bonding, not just stated.',
    topics: [
      { id: 'atomic-bonding', title: 'Atomic structure & bonding', summary: 'Atomic orbitals and electronic structure, shapes of molecules, intermolecular forces and their effects on properties.' },
      { id: 'mole-stoichiometry', title: 'The mole & stoichiometry', summary: 'Mole calculations, empirical and molecular formulas, titrations and back-titration, gas volumes.' },
      { id: 'energetics', title: 'Energetics & thermochemistry', summary: 'Enthalpy changes, Hess\u2019s law, bond enthalpies, calorimetry and entropy at an introductory level.' },
      { id: 'kinetics', title: 'Reaction kinetics', summary: 'Rate laws and orders of reaction, rate-determining steps, catalysis and experimental determination of rates.' },
      { id: 'equilibrium-acids', title: 'Equilibrium, acids & bases', summary: 'Equilibrium constants, Le Chatelier applications, pH calculations, buffers and indicators.' },
      { id: 'redox-electrochemistry', title: 'Redox & electrochemistry', summary: 'Oxidation states, standard electrode potentials, cells and electrolysis calculations.' },
    ],
  },
  {
    id: 'cape-pure-mathematics',
    name: 'CAPE Pure Mathematics',
    track: 'CAPE',
    examFormat:
      'Each Unit: Paper 01 — 45 multiple-choice items (1 hour 30 minutes). Paper 02 — structured and extended-response questions (2 hours 30 minutes). Paper 03 is the School-Based Assessment (an internal assignment; some centres sit the alternative Paper 032). Grades are reported overall and per Module.',
    markingGuidance:
      'Full method must be shown: CAPE awards method marks for each correct step of a standard procedure, so an unsupported final answer earns at most the accuracy mark. In proof and identity questions, work from one side only and state the identities you use — "fudging" both sides to meet in the middle earns nothing.',
    topics: [
      { id: 'algebra-functions', title: 'Algebra, functions & inequalities', summary: 'Functions and their inverses, modulus, quadratic theory, partial fractions, indices and logarithms.' },
      { id: 'coordinate-geometry', title: 'Coordinate geometry', summary: 'Straight lines, circles and parametric equations; loci and intersections.' },
      { id: 'trigonometry', title: 'Trigonometry & identities', summary: 'Compound and double-angle identities, solving trigonometric equations, graphs and radian measure.' },
      { id: 'differentiation', title: 'Differentiation & applications', summary: 'Rules of differentiation, tangents and normals, maxima/minima, rates of change, implicit and parametric differentiation.' },
      { id: 'integration', title: 'Integration & applications', summary: 'Standard integrals, substitution and parts, areas and volumes, simple differential equations.' },
      { id: 'sequences-series', title: 'Sequences, series & binomial expansion', summary: 'Arithmetic and geometric series, convergence, binomial expansions for rational indices, approximations.' },
    ],
  },
  {
    id: 'cape-communication-studies',
    name: 'CAPE Communication Studies',
    track: 'CAPE',
    examFormat:
      'Paper 01: multiple-choice and short-answer items on language and communication concepts (1 hour 30 minutes). Paper 02: essays — expository and argumentative (2 hours 30 minutes). Paper 03 is the School-Based Assessment: a portfolio built around a chosen theme, containing an exposition, a reflection and a creative/production piece.',
    markingGuidance:
      'Analysis answers must name the language feature AND its effect on audience and purpose — feature-spotting without effect earns about half the value. Essays are banded on content, organisation and language together. In the portfolio, the reflection carries real weight: markers reward honest evaluation of your own communicative choices, tied to your theme.',
    topics: [
      { id: 'language-concepts', title: 'Concepts of language & communication', summary: 'Registers and dialects, language functions, communicative behaviours, Caribbean language situations (Creole and Standard English).' },
      { id: 'comprehension-analysis', title: 'Comprehension & analysis of texts', summary: 'Analysing purpose, audience, tone and language devices in spoken and written texts, including media texts.' },
      { id: 'essay-writing', title: 'Expository & argumentative essays', summary: 'Structuring exposition and argument, developing a thesis, integrating evidence and examples.' },
      { id: 'portfolio', title: 'Portfolio (SBA): theme, reflection & creative piece', summary: 'Choosing a theme, writing the exposition and reflection, and producing the creative piece to deadline.' },
      { id: 'media-society', title: 'Media & communication in Caribbean society', summary: 'Mass media forms, new media, advertising, and the social impact of communication technologies.' },
    ],
  },
  {
    id: 'cape-caribbean-studies',
    name: 'CAPE Caribbean Studies',
    track: 'CAPE',
    examFormat:
      'Paper 01: 45 multiple-choice items (1 hour 30 minutes). Paper 02: structured data-response and essay questions (2 hours 30 minutes). Paper 03 is the School-Based Assessment: an independent research investigation on a Caribbean issue, written up as a report.',
    markingGuidance:
      'Data-response questions credit accurate extraction from the stimulus first, then interpretation — say what the data shows before you explain it. Essays reach the top bands by evaluating competing explanations of a development issue with Caribbean evidence, not by listing factors. The SBA is marked across problem statement, methodology, data presentation, analysis and conclusions: a complete, methodical investigation outscores an ambitious unfinished one.',
    topics: [
      { id: 'society-culture', title: 'Caribbean society & culture', summary: 'Cultural diversity and hybridity, social stratification, family, religion, festivals and Caribbean identity.' },
      { id: 'development-issues', title: 'Issues in Caribbean development', summary: 'Tourism, agriculture, debt, crime, migration, health and education as development challenges.' },
      { id: 'concepts-theories', title: 'Concepts & theories', summary: 'Development and its indicators, globalisation, regional integration, sustainable development, dependency and modernisation perspectives.' },
      { id: 'research-methods', title: 'Research methods & the SBA investigation', summary: 'Framing a research question, choosing methods, sampling, ethics, presenting and analysing data.' },
    ],
  },
]
