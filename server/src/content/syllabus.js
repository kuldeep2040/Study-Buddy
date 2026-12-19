// Built-in syllabus lists (owner's list, 2026-12-17): the official NTA units for JEE Main and NEET UG.
// Physics and Chemistry are the SAME units for both exams, so a student with both exams has one
// status per chapter. Only the student's changes are stored (models/SyllabusChapter.js); the lists
// themselves live here, so a fix to a name reaches every student at once.
// The DSA interview list (one section per pattern) lives in syllabusDsa.js.
//
// ⚠️ Chapter ids are stored in the database: NEVER change or reuse an id. Renaming `name` is fine.
import { DSA_SECTIONS } from './syllabusDsa.js';

const PHYSICS = {
  subject: 'Physics',
  chapters: [
    ['phy-units-measurements', 'Units and Measurements (Physics and Measurement)'],
    ['phy-kinematics', 'Kinematics'],
    ['phy-laws-of-motion', 'Laws of Motion'],
    ['phy-work-energy-power', 'Work, Energy and Power'],
    ['phy-rotational-motion', 'Rotational Motion'],
    ['phy-gravitation', 'Gravitation'],
    ['phy-solids-liquids', 'Properties of Solids and Liquids'],
    ['phy-thermodynamics', 'Thermodynamics'],
    ['phy-kinetic-theory', 'Kinetic Theory of Gases'],
    ['phy-oscillations-waves', 'Oscillations and Waves'],
    ['phy-electrostatics', 'Electrostatics'],
    ['phy-current-electricity', 'Current Electricity'],
    ['phy-magnetism', 'Magnetic Effects of Current and Magnetism'],
    ['phy-emi-ac', 'Electromagnetic Induction and Alternating Currents'],
    ['phy-em-waves', 'Electromagnetic Waves'],
    ['phy-optics', 'Optics'],
    ['phy-dual-nature', 'Dual Nature of Matter and Radiation'],
    ['phy-atoms-nuclei', 'Atoms and Nuclei'],
    ['phy-electronic-devices', 'Electronic Devices'],
    ['phy-experimental-skills', 'Experimental Skills'],
  ],
};

const CHEMISTRY = {
  subject: 'Chemistry',
  groups: [
    {
      group: 'Physical',
      chapters: [
        ['chem-basic-concepts', 'Some Basic Concepts of Chemistry'],
        ['chem-atomic-structure', 'Atomic Structure'],
        ['chem-bonding', 'Chemical Bonding and Molecular Structure'],
        ['chem-thermodynamics', 'Chemical Thermodynamics'],
        ['chem-solutions', 'Solutions'],
        ['chem-equilibrium', 'Equilibrium'],
        ['chem-redox-electrochem', 'Redox Reactions and Electrochemistry'],
        ['chem-kinetics', 'Chemical Kinetics'],
      ],
    },
    {
      group: 'Inorganic',
      chapters: [
        ['chem-periodicity', 'Classification of Elements and Periodicity'],
        ['chem-p-block', 'p-Block Elements'],
        ['chem-d-f-block', 'd- and f-Block Elements'],
        ['chem-coordination', 'Coordination Compounds'],
      ],
    },
    {
      group: 'Organic',
      chapters: [
        ['chem-purification', 'Purification and Characterisation of Organic Compounds'],
        ['chem-basic-organic', 'Basic Principles of Organic Chemistry'],
        ['chem-hydrocarbons', 'Hydrocarbons'],
        ['chem-halogens', 'Organic Compounds Containing Halogens'],
        ['chem-oxygen', 'Organic Compounds Containing Oxygen'],
        ['chem-nitrogen', 'Organic Compounds Containing Nitrogen'],
        ['chem-biomolecules', 'Biomolecules'],
        ['chem-practical', 'Principles Related to Practical Chemistry'],
      ],
    },
  ],
};

const BIOLOGY = {
  subject: 'Biology',
  chapters: [
    ['bio-diversity', 'Diversity in the Living World'],
    ['bio-structural-organisation', 'Structural Organisation in Animals and Plants'],
    ['bio-cell', 'Cell Structure and Function'],
    ['bio-plant-physiology', 'Plant Physiology'],
    ['bio-human-physiology', 'Human Physiology'],
    ['bio-reproduction', 'Reproduction'],
    ['bio-genetics-evolution', 'Genetics and Evolution'],
    ['bio-human-welfare', 'Biology and Human Welfare'],
    ['bio-biotechnology', 'Biotechnology and Its Applications'],
    ['bio-ecology', 'Ecology and Environment'],
  ],
};

const MATHEMATICS = {
  subject: 'Mathematics',
  chapters: [
    ['math-sets-functions', 'Sets, Relations and Functions'],
    ['math-complex-quadratic', 'Complex Numbers and Quadratic Equations'],
    ['math-matrices', 'Matrices and Determinants'],
    ['math-permutations', 'Permutations and Combinations'],
    ['math-binomial', 'Binomial Theorem'],
    ['math-sequences', 'Sequences and Series'],
    ['math-limits', 'Limits, Continuity and Differentiability'],
    ['math-integral', 'Integral Calculus'],
    ['math-differential-eq', 'Differential Equations'],
    ['math-coordinate', 'Coordinate Geometry'],
    ['math-3d', 'Three-Dimensional Geometry'],
    ['math-vectors', 'Vector Algebra'],
    ['math-stats-probability', 'Statistics and Probability'],
    ['math-trigonometry', 'Trigonometry'],
  ],
};

/** Which exam names switch on which list. Order of `subjects` = order on screen. */
export const SYLLABUSES = {
  jee: { key: 'jee', label: 'JEE Main', subjects: [PHYSICS, CHEMISTRY, MATHEMATICS] },
  neet: { key: 'neet', label: 'NEET UG', subjects: [PHYSICS, CHEMISTRY, BIOLOGY] },
  dsa: { key: 'dsa', label: 'DSA Interview', subjects: DSA_SECTIONS },
};
const SYLLABUS_ORDER = ['jee', 'neet', 'dsa'];

/** Screen order when a student has several lists. */
const SUBJECT_ORDER = [PHYSICS, CHEMISTRY, BIOLOGY, MATHEMATICS, ...DSA_SECTIONS];

/** Every built-in chapter by id: { id, subject, group, name, order }. */
export const BUILTIN_CHAPTERS = new Map();
for (const section of SUBJECT_ORDER) {
  const groups = section.groups ?? [{ group: null, chapters: section.chapters }];
  for (const { group, chapters } of groups) {
    for (const [id, name] of chapters) {
      BUILTIN_CHAPTERS.set(id, { id, subject: section.subject, group, name, order: BUILTIN_CHAPTERS.size });
    }
  }
}

/**
 * Which built-in lists apply, from the student's exam names (past exams count too: a finished
 * JEE Main still means the student follows JEE). "JEE Main", "jee-advanced", "JEEMain 2027" → jee;
 * "NEET UG" → neet; "DSA Interview", "Google interview", "dsa prep" → dsa. The letters must start
 * a word, so "Rajeev's test" doesn't match.
 */
export function detectSyllabuses(examNames) {
  const found = new Set();
  for (const name of examNames) {
    if (/(^|[^a-z])jee/i.test(name)) found.add('jee');
    if (/(^|[^a-z])neet/i.test(name)) found.add('neet');
    if (/(^|[^a-z])(dsa|interview)/i.test(name)) found.add('dsa');
  }
  return SYLLABUS_ORDER.filter((key) => found.has(key));
}

/**
 * The built-in subjects (in screen order) and chapters switched on by these syllabus keys.
 * `unit` is what the app calls one item: 'chapter' (JEE / NEET) or 'question' (DSA).
 */
export function builtinSectionsFor(keys) {
  const subjects = new Set(keys.flatMap((key) => SYLLABUSES[key].subjects));
  return SUBJECT_ORDER.filter((section) => subjects.has(section))
    .map((section) => ({
      subject: section.subject,
      unit: section.unit ?? 'chapter',
      chapters: [...BUILTIN_CHAPTERS.values()].filter((chapter) => chapter.subject === section.subject),
    }));
}

/**
 * Other spellings of a built-in subject, so a chapter added under "Maths" joins the built-in
 * "Mathematics" section instead of making a second one. Keys are lower-case.
 */
export const SUBJECT_ALIASES = {
  maths: 'Mathematics',
  math: 'Mathematics',
  mathematics: 'Mathematics',
  physics: 'Physics',
  chemistry: 'Chemistry',
  biology: 'Biology',
  bio: 'Biology',
  // DSA patterns (only used when the DSA list is switched on)
  dp: 'Dynamic Programming',
  recursion: 'Recursion & Backtracking',
  backtracking: 'Recursion & Backtracking',
  tree: 'Trees',
  graph: 'Graphs',
  heaps: 'Heap',
  'hash map': 'Hash Maps',
  hashmap: 'Hash Maps',
  kadane: "Kadane's Algorithm",
};
