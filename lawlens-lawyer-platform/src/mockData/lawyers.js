// Mock lawyer marketplace data.
// In production this file is replaced by calls to the FastAPI backend
// (e.g. GET /api/lawyers, GET /api/lawyers/:id).

export const SPECIALIZATIONS = [
  'Criminal Law',
  'Family & Divorce',
  'Property & Real Estate',
  'Corporate & Business',
  'Consumer Protection',
  'Labour & Employment',
  'Intellectual Property',
  'Taxation',
  'Civil Litigation',
  'Cyber Law',
]

export const LANGUAGES = ['English', 'Hindi', 'Marathi', 'Gujarati', 'Tamil', 'Bengali']

export const CITIES = [
  'Mumbai', 'Pune', 'Nashik', 'Delhi', 'Bengaluru', 'Ahmedabad', 'Nagpur', 'Jalgaon',
]

const names = [
  'Adv. Meera Kulkarni', 'Adv. Rohan Deshpande', 'Adv. Sana Sheikh', 'Adv. Vikram Rathi',
  'Adv. Priya Nair', 'Adv. Arjun Mehta', 'Adv. Kavita Joshi', 'Adv. Farhan Ansari',
  'Adv. Neha Sharma', 'Adv. Suresh Patil', 'Adv. Ritika Gupta', 'Adv. Aman Bhatt',
]

function seededRandom(seed) {
  let x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

export const lawyers = names.map((name, i) => {
  const spec = SPECIALIZATIONS[i % SPECIALIZATIONS.length]
  const secondarySpec = SPECIALIZATIONS[(i + 3) % SPECIALIZATIONS.length]
  const exp = 3 + Math.floor(seededRandom(i * 7 + 1) * 20)
  const fee = 500 + Math.floor(seededRandom(i * 3 + 2) * 25) * 100
  const rating = (3.8 + seededRandom(i * 5 + 3) * 1.2).toFixed(1)
  const reviews = 12 + Math.floor(seededRandom(i * 11 + 4) * 180)
  return {
    id: `lwr-${i + 1}`,
    name,
    avatarSeed: name.replace(/\s/g, ''),
    specializations: [spec, secondarySpec],
    experienceYears: exp,
    city: CITIES[i % CITIES.length],
    languages: [LANGUAGES[i % LANGUAGES.length], 'English'].filter((v, idx, a) => a.indexOf(v) === idx),
    feePerConsult: fee,
    rating: Number(rating),
    reviewCount: reviews,
    verified: i % 5 !== 0,
    online: i % 3 === 0,
    barCouncilId: `MH/${1200 + i}/2010`,
    tagline: 'Clear, practical counsel — no legal jargon, just the next right step.',
    bio: `${name.split(' ').slice(1).join(' ')} has spent ${exp} years advising individuals and businesses on ${spec.toLowerCase()} matters, with a track record of resolving disputes efficiently and explaining every step in plain language.`,
    education: [
      { degree: 'LL.B.', institute: 'Government Law College, Mumbai', year: 2010 + (i % 8) },
      { degree: 'LL.M.', institute: 'ILS Law College, Pune', year: 2013 + (i % 6) },
    ],
    practiceAreas: [spec, secondarySpec, SPECIALIZATIONS[(i + 6) % SPECIALIZATIONS.length]],
    availableToday: i % 2 === 0,
    nextSlot: i % 2 === 0 ? 'Today, 4:30 PM' : 'Tomorrow, 10:00 AM',
  }
})

export function getLawyerById(id) {
  return lawyers.find((l) => l.id === id)
}
