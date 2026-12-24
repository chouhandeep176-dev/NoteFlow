export const MOCK_NOTEBOOKS = [
  {
    id: 'nb-cs301',
    title: 'Algorithms & Data Structures',
    courseCode: 'CS 301',
    color: 'bg-indigo-500',
    description: 'Graph algorithms, dynamic programming, amortized analysis, and midterm review.',
    updatedAt: '2 hours ago',
    pages: [
      {
        id: 'pg-dijkstra',
        notebookId: 'nb-cs301',
        title: "Dijkstra's Shortest Path & Priority Queues",
        updatedAt: '2 hours ago',
        wordCount: 412,
        excerpt: 'Greedy single-source shortest path algorithm for graphs with non-negative edge weights.',
        content: `<h1>Dijkstra's Shortest Path &amp; Priority Queues</h1><p>Dijkstra's algorithm finds the shortest path from a source vertex <strong>s</strong> to all other vertices in a weighted graph with <em>non-negative</em> edge weights.</p><h2>Key Invariant</h2><ul><li>Maintain a set of visited vertices whose shortest distance from <code>s</code> is finalized.</li><li>Use a min-priority queue keyed by tentative distance <code>dist[v]</code>.</li><li>Relax every outgoing edge <code>(u, v)</code> when <code>u</code> is extracted.</li></ul><blockquote>Time Complexity: O((V + E) log V) using a binary heap.</blockquote>`,
      },
      {
        id: 'pg-dp',
        notebookId: 'nb-cs301',
        title: 'Dynamic Programming: Memoization vs Tabulation',
        updatedAt: 'Yesterday',
        wordCount: 538,
        excerpt: 'Comparing top-down recursive caching with bottom-up iterative table filling.',
        content: `<h1>Dynamic Programming: Memoization vs Tabulation</h1><p>Dynamic programming solves optimization problems by breaking them into overlapping subproblems with optimal substructure.</p><h2>Comparison</h2><ul><li><strong>Memoization (Top-Down):</strong> Computes only reachable subproblems recursively.</li><li><strong>Tabulation (Bottom-Up):</strong> Avoids recursion stack overhead and improves cache locality.</li></ul>`,
      },
      {
        id: 'pg-trees',
        notebookId: 'nb-cs301',
        title: 'Red-Black Trees & Balancing Rotations',
        updatedAt: '3 days ago',
        wordCount: 290,
        excerpt: 'Self-balancing binary search tree invariants and O(log n) worst-case guarantees.',
        content: `<h1>Red-Black Trees &amp; Balancing Rotations</h1><p>Every path from root to null leaf contains the same number of black nodes, ensuring height remains O(log n).</p>`,
      },
    ],
  },
  {
    id: 'nb-bio204',
    title: 'Cellular & Molecular Biology',
    courseCode: 'BIO 204',
    color: 'bg-emerald-500',
    description: 'Transcription regulation, CRISPR-Cas9 mechanisms, and metabolic pathways.',
    updatedAt: 'Yesterday',
    pages: [
      {
        id: 'pg-crispr',
        notebookId: 'nb-bio204',
        title: 'CRISPR-Cas9 Gene Editing Mechanism',
        updatedAt: 'Yesterday',
        wordCount: 385,
        excerpt: 'Guide RNA targeting, PAM sequence recognition, and NHEJ vs HDR repair pathways.',
        content: `<h1>CRISPR-Cas9 Gene Editing Mechanism</h1><p>The Cas9 endonuclease uses a synthetic single-guide RNA (sgRNA) to locate a complementary 20-nucleotide DNA target adjacent to a PAM sequence (5'-NGG-3').</p><h2>Repair Pathways</h2><ul><li><strong>NHEJ:</strong> Fast, error-prone, often creates indels for gene knockouts.</li><li><strong>HDR:</strong> Uses a donor template for precise nucleotide insertion.</li></ul>`,
      },
      {
        id: 'pg-atp',
        notebookId: 'nb-bio204',
        title: 'Oxidative Phosphorylation & Electron Transport',
        updatedAt: '4 days ago',
        wordCount: 460,
        excerpt: 'Proton gradient across the inner mitochondrial membrane driving ATP synthase.',
        content: `<h1>Oxidative Phosphorylation</h1><p>Complexes I–IV transfer electrons from NADH and FADH2 to O2 while pumping protons into the intermembrane space.</p>`,
      },
    ],
  },
  {
    id: 'nb-econ102',
    title: 'Macroeconomics & Policy',
    courseCode: 'ECON 102',
    color: 'bg-amber-500',
    description: 'IS-LM framework, monetary transmission, inflation dynamics, and fiscal multipliers.',
    updatedAt: '5 days ago',
    pages: [
      {
        id: 'pg-islm',
        notebookId: 'nb-econ102',
        title: 'IS-LM Model & Monetary Policy Shocks',
        updatedAt: '5 days ago',
        wordCount: 340,
        excerpt: 'Equilibrium in goods and money markets under short-run sticky prices.',
        content: `<h1>IS-LM Model &amp; Monetary Policy Shocks</h1><p>An expansionary monetary policy shifts the LM curve right, lowering real interest rates and stimulating investment.</p>`,
      },
    ],
  },
];

export const ALL_MOCK_PAGES = MOCK_NOTEBOOKS.flatMap((nb) =>
  nb.pages.map((page) => ({
    ...page,
    notebookTitle: nb.title,
    courseCode: nb.courseCode,
    notebookColor: nb.color,
  }))
);

export const MOCK_TRASH_ITEMS = [
  { id: 'tr-1', title: 'Draft Essay Outline — Midterm', type: 'Page', notebook: 'ECON 102', deletedAt: '2 days ago' },
  { id: 'tr-2', title: 'Week 1 Lab Scratchpad', type: 'Page', notebook: 'BIO 204', deletedAt: '5 days ago' },
  { id: 'tr-3', title: 'Summer Reading Archive', type: 'Notebook', notebook: 'General', deletedAt: '1 week ago' },
];

export const MOCK_ARCHIVE_ITEMS = [
  { id: 'ar-1', title: 'Fall Semester Syllabus & Schedule', type: 'Page', notebook: 'CS 301', archivedAt: '1 week ago' },
  { id: 'ar-2', title: 'Intro to Microeconomics (2025)', type: 'Notebook', notebook: 'ECON 101', archivedAt: '3 weeks ago' },
];

export const MOCK_NOTIFICATIONS = [
  { id: 'n-1', title: 'AI Study Guide Ready', desc: 'Your summary for CS 301 Dijkstra notes is ready to review.', time: '12m ago', unread: true },
  { id: 'n-2', title: 'Weekly Review Streak', desc: 'You edited notes 5 days in a row. Keep it up!', time: '3h ago', unread: true },
  { id: 'n-3', title: 'Template Added', desc: 'Cornell Method v2 template is now available in New Note.', time: '1d ago', unread: false },
];

export const NOTE_TEMPLATES = [
  {
    id: 'tpl-lecture',
    title: 'Lecture Notes',
    category: 'Academic',
    description: 'Structured sections for key concepts, examples, questions, and post-lecture summary.',
  },
  {
    id: 'tpl-cornell',
    title: 'Cornell Method',
    category: 'Study System',
    description: 'Cue column for recall questions, main notes area, and bottom synthesis block.',
  },
  {
    id: 'tpl-exam',
    title: 'Exam Study Guide',
    category: 'Revision',
    description: 'Topic checklist, core formulas, practice prompts, and weak-spot tracker.',
  },
  {
    id: 'tpl-lab',
    title: 'Lab Report',
    category: 'STEM',
    description: 'Hypothesis, apparatus, methodology, observations, and error analysis.',
  },
];
