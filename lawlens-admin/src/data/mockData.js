// ---------------------------------------------------------------------------
// LawLens AI — Admin Dashboard mock data
// ---------------------------------------------------------------------------
// This file stands in for the FastAPI + MySQL backend. Every record shape
// here is what the real API responses should mirror, so swapping the
// services in /src/services/* from mock reads to real fetch() calls later
// should not require touching any component or page.
//
// All data below is clearly synthetic / for demo purposes only.
// ---------------------------------------------------------------------------

export const DEMO_DATA_NOTICE = 'Demo data — not connected to a live backend';

// --- Admin account(s) --------------------------------------------------
export const mockAdmins = [
  {
    id: 'adm_001',
    name: 'Meera Kulkarni',
    email: 'admin@lawlens.ai',
    password: 'LawLens@2026', // demo only — never store plaintext passwords like this in production
    role: 'Super Admin',
    avatarColor: '#4FA8FF',
  },
];

// --- Users ----------------------------------------------------------------
const userNames = [
  'Aarav Sharma', 'Priya Nair', 'Rohan Mehta', 'Sneha Iyer', 'Vikram Singh',
  'Ananya Rao', 'Karan Malhotra', 'Divya Menon', 'Arjun Kapoor', 'Ishita Bose',
  'Nikhil Verma', 'Tanya Chawla', 'Siddharth Joshi', 'Pooja Desai', 'Rahul Gupta',
  'Meenal Kulkarni', 'Aditya Pillai', 'Neha Kaur', 'Varun Reddy', 'Kavya Pandey',
];

const cities = ['Mumbai', 'Delhi', 'Bengaluru', 'Nashik', 'Pune', 'Hyderabad', 'Chennai', 'Ahmedabad'];
const planTypes = ['Free', 'Pro', 'Enterprise'];
const userStatuses = ['Active', 'Suspended', 'Pending Verification'];

export const mockUsers = userNames.map((name, i) => ({
  id: `usr_${String(i + 1).padStart(3, '0')}`,
  name,
  email: `${name.toLowerCase().replace(/\s/g, '.')}@example.com`,
  phone: `+91 9${(800000000 + i * 137).toString().slice(0, 9)}`,
  city: cities[i % cities.length],
  plan: planTypes[i % planTypes.length],
  status: userStatuses[i % userStatuses.length === 2 && i % 5 !== 0 ? 0 : i % userStatuses.length],
  joinedOn: new Date(2024, (i * 2) % 12, (i * 3) % 27 + 1).toISOString(),
  lastActive: new Date(2026, 8, Math.max(1, (i * 5) % 26)).toISOString(),
  totalQueries: 12 + ((i * 7) % 140),
  documentsGenerated: (i * 3) % 22,
  avatarColor: ['#4FA8FF', '#6BB6FF', '#8FCBFF', '#2E86F0'][i % 4],
}));

// Legal chat history per user (sensitive — only shown in admin detail view)
const sampleChatTopics = [
  'Reviewing a residential rental agreement clause',
  'Understanding termination notice period under labor law',
  'Drafting a non-disclosure agreement for a freelance contract',
  'Query on trademark infringement remedies',
  'Clarifying GST implications on a services contract',
  'Explaining grounds for anticipatory bail',
  'Checking validity of a verbal employment offer',
  'Understanding consumer protection claim process',
  'Drafting a legal notice for unpaid invoice',
  'Interpreting a non-compete clause enforceability',
];

export const mockChatHistory = {};
mockUsers.forEach((u, idx) => {
  const count = 2 + (idx % 4);
  mockChatHistory[u.id] = Array.from({ length: count }).map((_, j) => ({
    id: `chat_${u.id}_${j}`,
    topic: sampleChatTopics[(idx + j) % sampleChatTopics.length],
    date: new Date(2026, 8, Math.max(1, (idx + j * 3) % 26)).toISOString(),
    messageCount: 4 + ((idx + j) % 12),
    summary:
      'AI legal assistant provided general guidance based on applicable statutes; user was advised to consult a licensed attorney for case-specific advice.',
  }));
});

export const mockUserActivity = {};
mockUsers.forEach((u, idx) => {
  mockUserActivity[u.id] = [
    { id: 'a1', action: 'Logged in', date: new Date(2026, 8, Math.max(1, 26 - idx)).toISOString() },
    { id: 'a2', action: 'Generated a document: Rental Agreement Draft', date: new Date(2026, 8, Math.max(1, 24 - idx)).toISOString() },
    { id: 'a3', action: 'Ran contract analysis on uploaded PDF', date: new Date(2026, 8, Math.max(1, 20 - idx)).toISOString() },
    { id: 'a4', action: 'Updated profile phone number', date: new Date(2026, 7, Math.max(1, 15 - (idx % 10))).toISOString() },
  ];
});

// --- Complaints -------------------------------------------------------
const complaintSubjects = [
  'AI gave conflicting advice on tenancy dispute',
  'Unable to download generated contract PDF',
  'Lawyer did not respond after consultation request',
  'Billing charged twice for Pro subscription',
  'Chat history missing after app update',
  'Contract analysis flagged wrong clause as risky',
  'Requesting account data deletion',
  'App crashed during document generation',
];

export const mockComplaints = complaintSubjects.map((subject, i) => {
  const user = mockUsers[(i * 3) % mockUsers.length];
  return {
    id: `cmp_${String(i + 1).padStart(3, '0')}`,
    subject,
    userId: user.id,
    userName: user.name,
    priority: ['Low', 'Medium', 'High', 'Critical'][i % 4],
    status: ['Open', 'In Review', 'Resolved', 'Closed'][i % 4],
    category: ['Billing', 'AI Accuracy', 'Technical', 'Lawyer Conduct', 'Account'][i % 5],
    submittedOn: new Date(2026, 8, Math.max(1, (i * 4) % 26)).toISOString(),
    details:
      'User reported an issue while using the LawLens AI platform. Full description and any attached evidence would appear here in the live system.',
    resolutionNotes: i % 4 >= 2 ? 'Issue reviewed by support team and resolved. User was notified via email with next steps.' : '',
  };
});

// --- Feedback -----------------------------------------------------------
const feedbackComments = [
  'The AI explanations were really clear and easy to follow.',
  'Would like faster response times for contract analysis.',
  'Great experience overall, helped me understand my lease terms.',
  'The lawyer verification process gave me confidence to book a consult.',
  'UI could use better mobile support for document viewing.',
  'Saved me a lot of money compared to a traditional consultation.',
  'AI missed some nuance in a state-specific regulation.',
  'Loved the document generation feature, very professional output.',
];

export const mockFeedback = feedbackComments.map((comment, i) => {
  const user = mockUsers[(i * 5) % mockUsers.length];
  return {
    id: `fb_${String(i + 1).padStart(3, '0')}`,
    userId: user.id,
    userName: user.name,
    rating: [5, 4, 5, 5, 3, 5, 2, 4][i % 8],
    comment,
    feature: ['AI Chat', 'Document Generation', 'Contract Analysis', 'Lawyer Booking', 'Mobile App'][i % 5],
    submittedOn: new Date(2026, 8, Math.max(1, (i * 3) % 26)).toISOString(),
  };
});

// --- Lawyers --------------------------------------------------------------
const lawyerNames = [
  'Adv. Kavita Deshmukh', 'Adv. Rajesh Iyer', 'Adv. Simran Kaur', 'Adv. Manish Agarwal',
  'Adv. Fatima Sheikh', 'Adv. Suresh Nambiar', 'Adv. Ritu Chatterjee', 'Adv. Devansh Oberoi',
];
const specializations = ['Corporate Law', 'Family Law', 'Criminal Law', 'Intellectual Property', 'Real Estate', 'Labor Law', 'Tax Law', 'Civil Litigation'];

export const mockLawyers = lawyerNames.map((name, i) => ({
  id: `law_${String(i + 1).padStart(3, '0')}`,
  name,
  email: `${name.replace('Adv. ', '').toLowerCase().replace(/\s/g, '.')}@lawfirm.example.com`,
  phone: `+91 9${(700000000 + i * 211).toString().slice(0, 9)}`,
  specialization: specializations[i % specializations.length],
  barCouncilId: `BCI/${2010 + i}/${10000 + i * 37}`,
  experienceYears: 4 + (i * 3) % 20,
  city: cities[i % cities.length],
  status: ['Pending', 'Approved', 'Approved', 'Approved', 'Suspended', 'Pending', 'Approved', 'Rejected'][i % 8],
  rating: (3.6 + (i % 5) * 0.3).toFixed(1),
  consultsCompleted: (i * 9) % 140,
  appliedOn: new Date(2026, (i * 2) % 8, (i * 3) % 27 + 1).toISOString(),
  documents: [
    { name: 'Bar Council Certificate.pdf', type: 'Certification', uploadedOn: new Date(2026, (i * 2) % 8, 2).toISOString() },
    { name: 'Government ID Proof.pdf', type: 'Identity', uploadedOn: new Date(2026, (i * 2) % 8, 2).toISOString() },
    { name: 'Practice License.pdf', type: 'Certification', uploadedOn: new Date(2026, (i * 2) % 8, 3).toISOString() },
  ],
  bio: `${name.replace('Adv. ', '')} is a practicing advocate specializing in ${specializations[i % specializations.length].toLowerCase()} with ${4 + (i * 3) % 20} years of experience.`,
}));

// --- Legal activity: AI queries, generated documents, contract analysis --
const queryTexts = [
  'What is the notice period for terminating a month-to-month tenancy?',
  'Can my employer change my role without consent?',
  'How do I register a trademark for my small business?',
  'What are my rights if a builder delays possession of my flat?',
  'Is a verbal contract enforceable in court?',
  'What documents are needed to file for divorce by mutual consent?',
];

export const mockAiQueries = queryTexts.map((text, i) => {
  const user = mockUsers[(i * 6) % mockUsers.length];
  return {
    id: `qry_${String(i + 1).padStart(3, '0')}`,
    userId: user.id,
    userName: user.name,
    query: text,
    category: ['Tenancy', 'Employment', 'Intellectual Property', 'Real Estate', 'Contracts', 'Family Law'][i % 6],
    date: new Date(2026, 8, Math.max(1, (i * 4) % 26)).toISOString(),
    responseTimeMs: 800 + (i * 137) % 2200,
    flagged: i % 5 === 0,
  };
});

const docTypes = ['Rental Agreement', 'Non-Disclosure Agreement', 'Employment Offer Letter', 'Legal Notice', 'Power of Attorney', 'Partnership Deed'];
export const mockGeneratedDocuments = docTypes.map((type, i) => {
  const user = mockUsers[(i * 4) % mockUsers.length];
  return {
    id: `doc_${String(i + 1).padStart(3, '0')}`,
    userId: user.id,
    userName: user.name,
    documentType: type,
    generatedOn: new Date(2026, 8, Math.max(1, (i * 5) % 26)).toISOString(),
    status: ['Completed', 'Completed', 'Draft', 'Completed'][i % 4],
    pages: 2 + (i % 6),
  };
});

const contractNames = ['Vendor Supply Agreement.pdf', 'Office Lease Contract.pdf', 'Freelance Services Contract.pdf', 'Loan Agreement.pdf', 'Employment Contract.pdf'];
export const mockContractAnalyses = contractNames.map((name, i) => {
  const user = mockUsers[(i * 7) % mockUsers.length];
  return {
    id: `ctr_${String(i + 1).padStart(3, '0')}`,
    userId: user.id,
    userName: user.name,
    fileName: name,
    analyzedOn: new Date(2026, 8, Math.max(1, (i * 6) % 26)).toISOString(),
    riskLevel: ['Low', 'Medium', 'High', 'Medium', 'Low'][i % 5],
    clausesFlagged: (i * 2) % 9,
    summary: 'Automated clause-by-clause review completed; potential risk areas and non-standard terms were highlighted for user review.',
  };
});

// --- Reports (aggregate, generated on the fly from the above in reportService) ---

// --- Notifications ----------------------------------------------------
export const mockNotifications = [
  { id: 'ntf_001', title: 'New lawyer application', body: 'Adv. Devansh Oberoi submitted verification documents.', type: 'Lawyer', date: new Date(2026, 8, 25).toISOString(), read: false },
  { id: 'ntf_002', title: 'Critical complaint filed', body: 'Billing charged twice for Pro subscription — flagged Critical.', type: 'Complaint', date: new Date(2026, 8, 24).toISOString(), read: false },
  { id: 'ntf_003', title: 'Weekly report ready', body: 'Platform analytics report for last week is ready to view.', type: 'Report', date: new Date(2026, 8, 22).toISOString(), read: true },
  { id: 'ntf_004', title: 'New low rating received', body: 'A user rated the AI Chat experience 2 stars.', type: 'Feedback', date: new Date(2026, 8, 21).toISOString(), read: true },
  { id: 'ntf_005', title: 'Unusual query volume detected', body: 'AI query volume spiked 40% above weekly average.', type: 'System', date: new Date(2026, 8, 19).toISOString(), read: true },
];

// --- Settings (admin profile + platform toggles) -----------------------
export const mockSettings = {
  platformName: 'LawLens AI',
  supportEmail: 'support@lawlens.ai',
  maintenanceMode: false,
  allowNewSignups: true,
  requireLawyerVerification: true,
  aiDisclaimerEnabled: true,
  notifyOnNewComplaint: true,
  notifyOnLawyerApplication: true,
};
