export function initials(name) {
  return name
    .replace(/^Adv\.\s*/, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
}

export function formatINR(amount) {
  return '₹' + Number(amount).toLocaleString('en-IN')
}

export function avatarGradient(seed = '') {
  const gradients = [
    'from-skyline-400 to-navy-600',
    'from-skyline-300 to-skyline-600',
    'from-navy-500 to-skyline-500',
    'from-skyline-500 to-navy-700',
  ]
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  return gradients[Math.abs(hash) % gradients.length]
}
