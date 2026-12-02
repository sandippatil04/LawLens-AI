// Mock "session" data for the lawyer currently signed in to the dashboard.
// Replace with the authenticated user payload from the FastAPI backend.

export const currentLawyer = {
  id: 'lwr-self',
  name: 'Adv. Ananya Kelkar',
  email: 'ananya.kelkar@lawlens.in',
  phone: '+91 98765 43210',
  avatarSeed: 'AnanyaKelkar',
  barCouncilId: 'MH/2847/2012',
  verified: true,
  verificationStatus: 'verified', // 'pending' | 'verified' | 'rejected'
  specializations: ['Family & Divorce', 'Property & Real Estate'],
  experienceYears: 12,
  city: 'Pune',
  languages: ['Marathi', 'Hindi', 'English'],
  feePerConsult: 1500,
  rating: 4.7,
  reviewCount: 132,
  bio: 'Family and property law practitioner based in Pune, focused on mediation-first outcomes for clients navigating divorce, custody and inheritance disputes.',
  education: [
    { degree: 'LL.B.', institute: 'ILS Law College, Pune', year: 2011 },
    { degree: 'LL.M., Family Law', institute: 'Symbiosis Law School', year: 2013 },
  ],
  practiceAreas: ['Family & Divorce', 'Property & Real Estate', 'Civil Litigation'],
  online: true,
  documents: [
    { id: 'doc-1', name: 'Bar Council Certificate.pdf', status: 'verified', uploadedOn: '2026-01-14' },
    { id: 'doc-2', name: 'Government ID.pdf', status: 'verified', uploadedOn: '2026-01-14' },
    { id: 'doc-3', name: 'Address Proof.pdf', status: 'verified', uploadedOn: '2026-01-14' },
  ],
}

export const dashboardStats = {
  totalConsultations: 486,
  consultationsThisMonth: 34,
  pendingRequests: 5,
  upcomingBookings: 3,
  totalEarnings: 612400,
  earningsThisMonth: 51000,
  averageRating: 4.7,
  responseRate: 96,
}
