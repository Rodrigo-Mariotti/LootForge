function presentPreset(preset) {
  return {
    id: preset.id,
    name: preset.name,
    description: preset.description,
    color: preset.color,
    config: preset.config,
    createdAt: preset.createdAt,
    updatedAt: preset.updatedAt,
  }
}

export function presentPresetList({ total, presets }) {
  return { total, presets: presets.map(presentPreset) }
}

export function presentPresetDetail(preset) {
  return presentPreset(preset)
}