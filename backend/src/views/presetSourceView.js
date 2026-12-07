function presentRelation(relation) {
  return {
    presetId: relation.presetId,
    presetName: relation.presetName,
    sourceId: relation.sourceId,
    sourceName: relation.sourceName,
  }
}

export function presentPresetSourceList({ total, presetSources }) {
  return {
    total,
    presetSources: presetSources.map(presentRelation),
  }
}

export function presentPresetSourceDetail(relation) {
  return presentRelation(relation)
}