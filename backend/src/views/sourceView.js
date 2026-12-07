export function presentSource(source) {
  return {
    id: source.id,
    name: source.name,
  }
}

export function presentSourceList({ total, sources }) {
  return {
    total,
    sources: sources.map(presentSource),
  }
}