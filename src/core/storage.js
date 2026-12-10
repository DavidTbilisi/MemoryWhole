export function readJson(key, fallback = {}) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : fallback
  } catch {
    return fallback
  }
}

export function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function readDeckMap(key, deck) {
  const root = readJson(key, {})
  return root[deck] || {}
}

export function writeDeckMap(key, deck, value) {
  const root = readJson(key, {})
  root[deck] = value
  writeJson(key, root)
}

// Split a string into pieces of at most `size` chars without cutting an emoji's surrogate pair.
export function splitChunks(str, size) {
  const parts = []
  let i = 0
  while (i < str.length) {
    let end = Math.min(i + size, str.length)
    const code = str.charCodeAt(end - 1)
    if (end < str.length && code >= 0xd800 && code <= 0xdbff) end -= 1
    parts.push(str.slice(i, end))
    i = end
  }
  return parts.length ? parts : ['']
}
