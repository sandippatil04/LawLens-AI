
export const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

export const categories = [
  { id: 'consumer', label: 'Consumer Law' },
  { id: 'employment', label: 'Employment & Labour' },
  { id: 'property', label: 'Property & Rental' },
  { id: 'contract', label: 'Contract & Business' },
]

export const languages = [
  { code: 'en', label: 'English', sarvamCode: 'en-IN', voice: true },
  { code: 'hi', label: 'Hindi', sarvamCode: 'hi-IN', voice: true },
  { code: 'mr', label: 'Marathi', sarvamCode: 'mr-IN', voice: true },
  { code: 'bn', label: 'Bengali', sarvamCode: 'bn-IN', voice: true },
  { code: 'gu', label: 'Gujarati', sarvamCode: 'gu-IN', voice: true },
  { code: 'kn', label: 'Kannada', sarvamCode: 'kn-IN', voice: true },
  { code: 'ml', label: 'Malayalam', sarvamCode: 'ml-IN', voice: true },
  { code: 'od', label: 'Odia', sarvamCode: 'od-IN', voice: true },
  { code: 'pa', label: 'Punjabi', sarvamCode: 'pa-IN', voice: true },
  { code: 'ta', label: 'Tamil', sarvamCode: 'ta-IN', voice: true },
  { code: 'te', label: 'Telugu', sarvamCode: 'te-IN', voice: true },
]

export const documentTypes = [
  'Non-Disclosure Agreement (NDA)',
  'Rental / Leave and License Agreement',
  'Employment Agreement',
  'Service Agreement',
  'Freelance Agreement',
  'Privacy Policy',
  'Terms and Conditions',
  'Affidavit',
  'Demand / Legal Notice',
]
