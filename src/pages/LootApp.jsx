import React, { useEffect, useRef, useState } from 'react'
import { apiDelete, apiGet, apiListAll, apiPatch, apiPost } from '../services/api.js'
import { generateTreasure } from '../loot/treasureTables.js'

const rarities = ['Mundano', 'Comum', 'Incomum', 'Raro', 'Muito Raro', 'Lendário', 'Artefato']
const creatureLabels = {
  Aberration: 'Aberração', Beast: 'Besta', Celestial: 'Celestial', Construct: 'Constructo',
  Dragon: 'Dragão', Elemental: 'Elemental', Fey: 'Fada', Fiend: 'Ínfero', Giant: 'Gigante',
  Humanoid: 'Humanoide', Ooze: 'Limo', Monstrosity: 'Monstruosidade', Plant: 'Planta', Undead: 'Morto-vivo',
}
const creatures = Object.keys(creatureLabels)
const creatureLabel = creature => creatureLabels[creature] ?? creature
const baseSources = ['Player Handbook', 'Dungeon Master Guide', 'Homebrew', 'Suplementos']
const categoryIcons = { Anel: 'ring', Arma: 'sword', Armadura: 'shield', Cajado: 'staff', Cetro: 'scepter', Equipamento: 'gear', 'Item Maravilhoso': 'relic', Pergaminho: 'scroll', Poção: 'potion' }
const itemTypes = Object.keys(categoryIcons)
function itemCategory(item) {
  const original = item.typeLine?.split(/[,(]/)[0].trim()
  if (item.type === 'Implemento') return itemTypes.includes(original) ? original : /^cajado\b/i.test(item.name) ? 'Cajado' : 'Equipamento'
  if (item.type === 'Equipamento' && item.id === 2 && item.name === 'Poção de Cura') return 'Poção'
  return item.type
}
const itemTypeLine = item => item.typeLine?.trim() || [itemCategory(item), item.rarity].filter(Boolean).join(', ')
const itemIcon = item => categoryIcons[itemCategory(item)] || categoryIcons[item.typeLine?.split(/[,(]/)[0].trim()] || item.icon || 'spark'
// Padrões do gerador. Não representam um preset salvo nem uma divulgação.
const defaultConfig = { mode: 'Acumulado', creature: 'Dragon', apl: 5, cr: 5, setting: 'Mid Fantasy', party: 4, sources: [...baseSources], min: 'Comum', max: 'Raro' }
const presentCatalogItem = item => ({
  ...item,
  type: item.category,
  value: Number(item.valueGp ?? 0),
  icon: categoryIcons[item.category],
})
const presentLoot = loot => ({
  id: loot.id,
  name: loot.name ?? '',
  date: loot.publishedAt,
  config: loot.configSnapshot,
  gold: Number(loot.goldGp ?? 0),
  gems: Number(loot.gemsGp ?? 0),
  art: Number(loot.artGp ?? 0),
  items: (loot.items ?? []).map(item => ({
    id: item.catalogItemId ?? item.id,
    catalogItemId: item.catalogItemId,
    position: item.position,
    quantity: item.quantity,
    name: item.nameSnapshot,
    type: item.categorySnapshot,
    rarity: item.raritySnapshot,
    description: item.publishedDescription ?? '',
    catalogSnapshot: item.catalogDescriptionSnapshot,
    icon: categoryIcons[item.categorySnapshot],
  })),
})

// Ícones compartilhados e componentes visuais.
function Icon({ name = 'spark', className = '' }) {
  const paths = {
    spark: 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z',
    dice: 'm12 2 9 5v10l-9 5-9-5V7Zm0 0v10m9-5-9 5-9-5m9 5v10M3 17l9-5 9 5',
    book: 'M4 4h6l2 2 2-2h6v16h-6l-2 2-2-2H4Zm8 2v16',
    clock: 'M12 8v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
    sliders: 'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6',
    coin: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M15 8h-5a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H9m3-10v12',
    gem: 'm3 8 4-5h10l4 5-9 13Zm0 0h18M7 3l5 18 5-18',
    sword: 'M9.5 17V4.5L12 1.5l2.5 3V17M6.5 17h11M10.5 17v3.5m3-3.5v3.5m-3 0h3v2h-3Z',
    shield: 'M12 3 3 7v5c0 5 9 10 9 10s9-5 9-10V7Zm0 4v10',
    ring: 'M8 8a7 7 0 1 0 8 0M9 3h6l2 3-5 5-5-5Zm-2 3h10',
    staff: 'M5 22 11.5 6a4.5 4.5 0 1 1 6.8 5.4 2.5 2.5 0 0 1-3.8-2.8M8.2 14l2.7 1.1m-3.8 1.7 2.7 1.1',
    scepter: 'm12 2 4 4-4 4-4-4Zm-7 5 2 5h10l2-5m-9 5v9h4v-9m-5 9h6',
    relic: 'M5 6h14v14H5Zm0 4h14m-7 2 1 2 2 1-2 1-1 2-1-2-2-1 2-1ZM8 6V4h8v2',
    potion: 'M9 3h6v3H9Zm1 3v4a6 6 0 1 0 4 0V6m-7 9c2-2 4 1 6 0l4-1m-7 4h.01',
    scroll: 'M5 8H4a2.5 2.5 0 1 1 2.5-2.5V19a2 2 0 0 0 2 2H19M4 3h12a2.5 2.5 0 0 1 2.5 2.5V16M19 21a2.5 2.5 0 0 0 2.5-2.5V16h-12v2.5M10 8h5m-5 4h4',
    gear: 'M2 19v-7a5 5 0 0 1 10 0v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM5 7V6a2 2 0 0 1 4 0v1M5 15h4v3H5ZM14 13l6-8 2-1v3l-5 8m-4-3 5 4m-3-2-3 4',
    wand: 'm4 20 13-13 3 3L7 23ZM14 2v3m6-2 1 2M3 7l3 1',
    plus: 'M12 5v14M5 12h14', close: 'm6 6 12 12M6 18 18 6',
    refresh: 'M20 7v5h-5M4 17v-5h5M5 8a8 8 0 0 1 13-3l2 3M4 16l2 3a8 8 0 0 0 13-3',
    arrow: 'M5 12h14m-5-5 5 5-5 5', check: 'm5 12 4 4L19 6',
    chevron: 'm6 9 6 6 6-6', sun: 'M12 3v2m0 14v2M3 12h2m14 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    search: 'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    trash: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    edit: 'm4 16 12-12 4 4L8 20l-5 1Zm10-10 4 4', lock: 'M6 10h12v11H6Zm3 0V6a3 3 0 0 1 6 0v4',
  }
  return <svg className={`h-5 w-5 shrink-0 ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name] || paths.spark} /></svg>
}
const panel = 'rounded-xl border border-[var(--line)] bg-[var(--surface)]'
const input = 'min-h-11 w-full rounded-md border border-[var(--line)] bg-[var(--input)] px-3 text-sm text-[var(--text)] outline-none focus:border-[#d6a45d] focus-visible:ring-2 focus-visible:ring-[#d6a45d]/40'
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[var(--line)] px-3 text-sm font-medium transition hover:bg-[var(--hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6a45d] disabled:cursor-not-allowed disabled:opacity-60'
const primary = `${button} border-transparent! bg-[#d8a65f] text-[#21180d] hover:bg-[#e9b975]!`
const number = value => Number(value).toLocaleString('pt-BR')
function useStored(key, initial) {
  const [value, setValue] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) ?? initial } catch { return initial } })
  const [error, setError] = useState('')
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { setError('Não foi possível salvar neste navegador. Suas alterações estão apenas nesta sessão.') } }, [key, value])
  return [value, setValue, error]
}
function Field({ label, children, hint }) {
  return <label className="block min-w-0 space-y-2 text-sm font-medium"><span className="">{label}</span>{children}{hint && <span className="block text-xs font-normal text-[var(--muted)]">{hint}</span>}</label>
}
function Select({ value, onChange, options, label, formatOption = option => option }) {
  return <select aria-label={label} className={input} value={value} onChange={e => onChange(e.target.value)}>{options.map(option => <option key={option} value={option}>{formatOption(option)}</option>)}</select>
}
function Modal({ title, children, onClose, error }) {
  const ref = useRef(null)
  useEffect(() => {
    const previous = document.activeElement
    const nodes = () => ref.current.querySelectorAll('button, input, select, textarea, [tabindex="0"]')
    nodes()[0]?.focus()
    const keydown = e => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab') {
        const all = nodes(), first = all[0], last = all[all.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', keydown)
    return () => { document.removeEventListener('keydown', keydown); previous?.focus() }
  }, [])
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onMouseDown={e => e.target === e.currentTarget && onClose()}><section ref={ref} role="dialog" aria-modal="true" aria-labelledby="dialog-title" className={`${panel} max-h-[90vh] w-full max-w-xl overflow-y-auto p-6 shadow-2xl`}><div className="mb-5 flex items-center justify-between gap-3"><h2 id="dialog-title" className="font-display text-xl">{title}</h2><button className={button} aria-label="Fechar janela" onClick={onClose}><Icon name="close" /></button></div>{error && <p role="alert" className="mb-4 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm">{error}</p>}{children}</section></div>
}
function catalogDescription(item) {
  return [...new Set([item.description, item.internal].filter(Boolean))].join('\n\n')
}
function ItemCard({ item, editable, catalog, showHistoryDescriptions, onDescription, onReroll, onReplace, onRemove }) {
  const color = item.rarity === 'Raro' ? '#9baaf6' : item.rarity === 'Incomum' ? '#72c5ad' : 'var(--muted)'
  return <article className="min-w-0 rounded-lg border border-[var(--line)] bg-[var(--input)] p-4">
    <div className="flex items-start gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface)]" style={{ color }}><Icon name={itemIcon(item)} className="h-6 w-6" /></div><div className="min-w-0 flex-1"><h3 className="wrap-break-word text-sm font-semibold">{item.name}</h3><p className="mt-1 wrap-break-word text-sm text-[var(--muted)]">{itemTypeLine(item)}</p></div>{editable && <button className="flex min-h-11 min-w-11 items-center justify-center rounded text-[var(--muted)] hover:text-red-300 focus-visible:ring-2" aria-label={`Remover ${item.name}`} onClick={onRemove}><Icon name="close" className="h-4 w-4" /></button>}</div>
    {editable ? <><p className="mt-3 text-xs text-[var(--muted)]">{item.source}</p><div className="my-3 rounded-md border border-[var(--line)] bg-[var(--surface)] p-3"><p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]"><Icon name="lock" className="h-3.5 w-3.5" /> DESCRIÇÃO DO ACERVO</p><p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--muted)]">{catalogDescription(item)}</p></div><Field label="Descrição para os jogadores"><textarea className={`${input} min-h-24 resize-y py-2.5 leading-relaxed`} value={item.playerDescription ?? catalogDescription(item)} onChange={e => onDescription(e.target.value)} /></Field><div className="mt-3 flex flex-wrap gap-2"><button className={`${button} flex-1 text-xs`} onClick={onReroll}><Icon name="refresh" className="h-3.5 w-3.5" /> Rerandomizar</button><button className={`${button} flex-1 text-xs`} onClick={onReplace}><Icon name="book" className="h-3.5 w-3.5" /> Substituir do acervo</button></div></> : showHistoryDescriptions ? <dl className="mt-4 space-y-3 text-sm">{[['Descrição do acervo', item.catalogSnapshot ?? 'Não registrada nesta divulgação.'], ['Descrição divulgada', item.description || 'Sem descrição divulgada.']].map(([label, text]) => <div key={label} className="border-t border-[var(--line)] pt-3"><dt className="font-medium">{label}</dt><dd className="mt-1 wrap-break-word whitespace-pre-wrap leading-relaxed text-[var(--muted)]">{text}</dd></div>)}</dl> : <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--muted)]">{catalog ? catalogDescription(item) : item.description}</p>}
  </article>
}
export default function App({ user, onLogout }) {
  const [theme, setTheme] = useStored('lootforge-theme', 'dark')
  const role = user.role === 'master' ? 'Mestre' : 'Jogador'
  const master = role === 'Mestre'
  const [items, setItems] = useState([])
  const [presets, setPresets] = useState([])
  const [history, setHistory] = useState([])
  const [sources, setSources] = useState([])
  const [catalogResults, setCatalogResults] = useState([])
  const [catalogRevision, setCatalogRevision] = useState(0)
  const [dashboard, setDashboard] = useState(null)
  const [dataLoading, setDataLoading] = useState(true)
  const [dataError, setDataError] = useState('')
  const [dataRetry, setDataRetry] = useState(0)
  const [view, setView] = useState('Dashboard')
  const [config, setConfig] = useState(defaultConfig)
  // A prévia permanece em memória até a confirmação da publicação.
  const [result, setResult] = useState({ gold: 0, gems: 0, art: 0, items: [], config: defaultConfig })
  const [advanced, setAdvanced] = useState(false)
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)
  const [replacementSlot, setReplacementSlot] = useState(null)
  const [selectedItemIds, setSelectedItemIds] = useState(null)
  const replacementHeading = useRef(null)
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState({ source: 'Todas as fontes', type: 'Todos os tipos', rarity: 'Todas as raridades', sort: 'Nome' })
  const [historyType, setHistoryType] = useState('Todos os tipos')
  const sourceNames = [...new Set([...baseSources, ...sources.map(source => source.name)])]
  const replacementTarget = result.items.find(item => item.slot === replacementSlot)
  const addingItems = selectedItemIds !== null
  async function reloadDashboard() {
    const data = await apiGet('/api/dashboard')
    setDashboard(data)
  }
  async function refreshDashboardAfterMutation() {
    try {
      await reloadDashboard()
      setDataError('')
    } catch (refreshError) {
      setDataError(refreshError instanceof Error ? `Dados salvos, mas o dashboard não foi atualizado: ${refreshError.message}` : 'Dados salvos, mas o dashboard não foi atualizado.')
    }
  }
  async function resolveSourceId(name) {
    const normalized = name.trim()
    const existing = sources.find(source => source.name.toLowerCase() === normalized.toLowerCase())
    if (existing) return existing.id
    const created = await apiPost('/api/sources', { name: normalized })
    setSources(current => [...current, created])
    return created.id
  }
  async function saveCatalogItem(draft, currentItem) {
    const sourceId = await resolveSourceId(draft.sourceName)
    const payload = {
      name: draft.name.trim(),
      category: draft.type,
      rarity: draft.rarity,
      sourceId,
      description: draft.description.trim(),
      typeLine: draft.typeLine?.trim() || null,
      valueGp: Number(draft.value),
    }
    const saved = currentItem
      ? await apiPatch(`/api/items/${currentItem.id}`, payload)
      : await apiPost('/api/items', payload)
    const item = presentCatalogItem(saved)
    setItems(current => currentItem
      ? current.map(existing => existing.id === item.id ? item : existing)
      : [item, ...current])
    setCatalogRevision(current => current + 1)
    await refreshDashboardAfterMutation()
    close()
    toast(currentItem ? 'Item atualizado no acervo.' : 'Item salvo no acervo.')
  }
  async function savePreset(payload, currentPreset) {
    const saved = currentPreset
      ? await apiPatch(`/api/presets/${currentPreset.id}`, payload)
      : await apiPost('/api/presets', payload)
    setPresets(current => currentPreset
      ? current.map(preset => preset.id === saved.id ? saved : preset)
      : [saved, ...current])
    await refreshDashboardAfterMutation()
    close()
    toast(currentPreset ? 'Preset atualizado.' : 'Preset salvo com sucesso.')
  }
  async function updatePublishedLoot(currentLoot, changes) {
    const saved = await apiPatch(`/api/published-loots/${currentLoot.id}`, {
      name: changes.name?.trim() || null,
      goldGp: Number(changes.gold),
      gemsGp: Number(changes.gems),
      artGp: Number(changes.art),
      items: changes.items.map((item, position) => ({
        catalogItemId: item.catalogItemId ?? null,
        position,
        quantity: item.quantity ?? 1,
        nameSnapshot: item.name,
        categorySnapshot: item.type,
        raritySnapshot: item.rarity,
        catalogDescriptionSnapshot: item.catalogSnapshot ?? null,
        publishedDescription: item.description ?? '',
      })),
    })
    setHistory(current => current.map(loot => loot.id === saved.id ? presentLoot(saved) : loot))
    await refreshDashboardAfterMutation()
    close()
    toast('Divulgação atualizada no histórico.')
  }
  async function removeEntity(path, id, updateState, message) {
    await apiDelete(`${path}/${id}`)
    updateState(current => current.filter(entity => entity.id !== id))
    await refreshDashboardAfterMutation()
    close()
    toast(message)
  }
  useEffect(() => {
    let active = true
    async function loadData() {
      setDataError('')
      try {
        const [publishedLoots, summary, catalog, savedPresets, savedSources] = await Promise.all([
          apiListAll('/api/published-loots', 'publishedLoots'),
          apiGet('/api/dashboard'),
          master ? apiListAll('/api/items', 'items') : Promise.resolve([]),
          master ? apiListAll('/api/presets', 'presets') : Promise.resolve([]),
          master ? apiListAll('/api/sources', 'sources') : Promise.resolve([]),
        ])
        if (!active) return
        setHistory(publishedLoots.map(presentLoot))
        setDashboard(summary)
        setItems(catalog.map(presentCatalogItem))
        setCatalogResults(catalog.map(presentCatalogItem))
        setPresets(savedPresets)
        setSources(savedSources)
      } catch (loadError) {
        if (active) setDataError(loadError instanceof Error ? loadError.message : 'Não foi possível carregar os dados da API.')
      } finally {
        if (active) setDataLoading(false)
      }
    }
    loadData()
    return () => { active = false }
  }, [master, dataRetry])
  useEffect(() => {
    if (!master || view !== 'Acervo de Itens' || dataLoading) return undefined
    let active = true
    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams({ limit: '100', offset: '0' })
      if (query.trim()) params.set('search', query.trim())
      if (filters.type !== 'Todos os tipos') params.set('category', filters.type)
      if (filters.rarity !== 'Todas as raridades') params.set('rarity', filters.rarity)
      if (filters.source !== 'Todas as fontes') {
        const source = sources.find(entry => entry.name === filters.source)
        if (source) params.set('sourceId', source.id)
      }
      params.set('sort', filters.sort === 'Valor' ? 'value' : filters.sort === 'Raridade' ? 'rarity' : 'name')
      params.set('order', 'asc')
      try {
        const records = await apiListAll(`/api/items?${params}`, 'items')
        if (active) {
          setCatalogResults(records.map(presentCatalogItem))
          setError('')
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Não foi possível buscar os itens.')
      }
    }, 250)
    return () => { active = false; window.clearTimeout(timer) }
  }, [master, view, dataLoading, query, filters, sources, catalogRevision])
  useEffect(() => {
    if (!master || view !== 'Acervo de Itens') {
      setReplacementSlot(null)
      setSelectedItemIds(null)
    } else if (replacementSlot || addingItems) replacementHeading.current?.focus()
  }, [master, view, replacementSlot, addingItems])
  const update = (key, value) => setConfig(current => ({ ...current, [key]: value }))
  const close = () => { setModal(null); setError('') }
  const toast = text => { setNotice(text); setTimeout(() => setNotice(''), 5000) }
  const eligible = cfg => items.filter(item => cfg.sources.includes(item.source) && rarities.indexOf(item.rarity) >= rarities.indexOf(cfg.min) && rarities.indexOf(item.rarity) <= rarities.indexOf(cfg.max))
  // O PDF não fornece uma tabela de itens mágicos: usamos o acervo filtrado
  // como substituto, incluindo itens mágicos de raridade comum.
  function generate(cfg = config) {
    setError('')
    if (rarities.indexOf(cfg.min) > rarities.indexOf(cfg.max)) return setError('A raridade mínima não pode ser maior que a máxima.')
    try {
      const generated = generateTreasure(cfg)
      const pool = eligible(cfg).filter(item => item.rarity !== 'Mundano')
      const notes = [...generated.notes]
      if (generated.itemCount) {
        notes.push(pool.length
          ? `${generated.itemCount} itens mágicos sorteados do acervo filtrado; a tabela de itens mágicos não consta no PDF.`
          : `Na geração faltaram ${generated.itemCount} itens mágicos: nenhum item elegível no acervo filtrado. Adicione-os manualmente.`)
      }
      const picked = pool.length ? Array.from({ length: generated.itemCount }, () => ({
        ...pool[Math.floor(Math.random() * pool.length)], slot: crypto.randomUUID(),
      })) : []
      setResult({ gold: generated.gold, gems: generated.gems, art: generated.art, items: picked, config: { ...cfg, treasureNotes: notes } })
      setView('Gerador de Loot')
      toast('Um novo tesouro foi forjado.')
    } catch (generationError) {
      setError(generationError instanceof Error ? generationError.message : 'Não foi possível gerar o tesouro.')
    }
  }
  // Operações na prévia: os itens do acervo nunca são alterados por esses fluxos.
  function changeSlot(index, item) {
    setResult(current => ({ ...current, items: current.items.map((old, i) => i === index ? { ...item, slot: old.slot } : old) }))
  }
  function openReplacement(slot) {
    setReplacementSlot(slot)
    setQuery('')
    setError('')
    setView('Acervo de Itens')
  }
  function openAddition() {
    setSelectedItemIds([])
    setQuery('')
    setError('')
    setView('Acervo de Itens')
  }
  function toggleItemSelection(id) {
    setSelectedItemIds(current => current.includes(id) ? current.filter(selectedId => selectedId !== id) : [...current, id])
  }
  function confirmAddition() {
    const additions = items.filter(item => selectedItemIds?.includes(item.id)).map(item => ({ ...item, slot: crypto.randomUUID() }))
    if (!additions.length) return
    setResult(current => ({ ...current, items: [...current.items, ...additions] }))
    returnToLoot()
    toast(additions.length === 1 ? 'Item adicionado à prévia.' : `${additions.length} itens adicionados à prévia.`)
  }
  function returnToLoot() {
    close()
    setReplacementSlot(null)
    setSelectedItemIds(null)
    setQuery('')
    setView('Gerador de Loot')
  }
  function confirmReplacement(item) {
    const index = result.items.findIndex(current => current.slot === replacementSlot)
    if (index === -1) {
      returnToLoot()
      setError('O item original não está mais na prévia.')
      return
    }
    changeSlot(index, item)
    returnToLoot()
    toast('Item substituído na prévia do loot.')
  }
  const lootTitle = loot => loot.name?.trim() || `Tesouro ${loot.config.mode.toLowerCase()} · ${creatureLabel(loot.config.creature)}`
  async function publish() {
    if (!result || (!result.items.length && !result.gold && !result.gems && !result.art)) return setError('Gere ou adicione um tesouro antes de divulgar.')
    if (![result.gold, result.gems, result.art].every(value => Number.isFinite(value) && value >= 0 && value <= 99999999.9999)) return setError('Os valores de ouro, gemas e arte devem estar entre 0 e 99999999,9999 gp.')
    setBusy('publish')
    try {
      const loot = await apiPost('/api/published-loots', {
        name: result.name?.trim() || null,
        configSnapshot: result.config,
        goldGp: result.gold,
        gemsGp: result.gems,
        artGp: result.art,
        items: result.items.map((item, position) => ({
          catalogItemId: item.id,
          position,
          quantity: 1,
          nameSnapshot: item.name,
          categorySnapshot: item.category ?? item.type,
          raritySnapshot: item.rarity,
          catalogDescriptionSnapshot: catalogDescription(item),
          publishedDescription: item.playerDescription ?? catalogDescription(item),
        })),
      })
      setHistory(old => [presentLoot(loot), ...old])
      await refreshDashboardAfterMutation()
      close()
      toast('Loot divulgado! Já está disponível no histórico da mesa.')
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : 'Não foi possível divulgar o loot.')
    } finally {
      setBusy('')
    }
  }
  const visibleItems = catalogResults
  const visibleHistory = history.filter(loot => (!master || historyType === 'Todos os tipos' || loot.config.mode === historyType) && [lootTitle(loot), loot.config.creature, creatureLabel(loot.config.creature), ...loot.items.flatMap(item => [item.name, item.description, itemTypeLine(item), master ? item.catalogSnapshot : ''])].some(text => text?.toLowerCase().includes(query.trim().toLowerCase()))).sort((a, b) => new Date(b.date) - new Date(a.date))
  const palette = theme === 'dark' ? { '--bg': '#111216', '--surface': '#191a1f', '--input': '#141519', '--line': '#303035', '--hover': '#26272d', '--text': '#eeeae3', '--muted': '#aaa9b1', '--gold': '#dcad6b' } : { '--bg': '#eee6d7', '--surface': '#f9f2e6', '--input': '#f1e8d8', '--line': '#d2c3a9', '--hover': '#e5d8c1', '--text': '#342b20', '--muted': '#6b5d4b', '--gold': '#805016' }
  if (dataLoading) {
    return <main className="grid min-h-screen place-items-center bg-[#111216] p-5 text-[#eeeae3]" aria-live="polite">Carregando dados da mesa…</main>
  }
  return <div style={palette} className="min-h-screen overflow-x-hidden bg-[var(--bg)] font-sans text-[var(--text)] selection:bg-amber-700/40">
    <header className="border-b border-[var(--line)] bg-[var(--surface)]"><div className="mx-auto flex min-h-20 max-w-[1512px] flex-wrap items-center justify-between gap-4 px-5 py-4 lg:px-10"><a href="#" onClick={e => { e.preventDefault(); setView('Dashboard') }} className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#b98743]/40 bg-[#c08f44]/10 text-[var(--gold)]"><Icon name="dice" className="h-7 w-7" /></div><span className="font-display text-xl font-semibold tracking-wide">LootForge<span className="ml-1 rounded border border-[var(--line)] px-1.5 py-0.5 font-sans text-xs text-[var(--gold)]">5.5e</span></span></a><div className="flex items-center gap-3"><span className="mx-2 hidden h-6 border-l border-[var(--line)] lg:block" /><button className={button} aria-label={theme === 'dark' ? 'Ativar tema sépia' : 'Ativar tema escuro'} onClick={() => setTheme(theme === 'dark' ? 'sepia' : 'dark')}><Icon name="sun" /><span className="hidden md:inline">{theme === 'dark' ? 'Escuro' : 'Claro'}</span></button><div className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--input)] px-3 py-1"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#d6a45d]/15 text-xs text-[var(--gold)]" aria-hidden="true">{master ? 'M' : 'J'}</span><span className="max-w-32 truncate text-sm" title={user.displayName}>{user.displayName}</span><span className="text-xs text-[var(--muted)]">{role}</span></div><button className={button} onClick={async () => { try { await onLogout() } catch (logoutError) { setError(logoutError instanceof Error ? logoutError.message : 'Não foi possível encerrar a sessão.') } }}>Sair</button></div></div></header>
    <main className="mx-auto max-w-[1512px] px-5 py-7 lg:px-10 lg:py-9">
      <nav aria-label="Navegação principal" className="mb-7 flex gap-2 overflow-x-auto border-b border-[var(--line)]">{(master ? [['Dashboard', 'dice'], ['Gerador de Loot', 'dice'], ['Acervo de Itens', 'book'], ['Presets', 'sliders'], ['Histórico da Mesa', 'clock']] : [['Dashboard', 'dice'], ['Histórico da Mesa', 'clock']]).map(([name, icon]) => <button key={name} onClick={() => { setView(name); setQuery(''); setError('') }} className={`flex min-h-13 shrink-0 items-center gap-2 border-b-2 px-4 pb-3 text-sm font-medium focus-visible:ring-2 ${view === name ? 'border-[var(--gold)] text-[var(--gold)]' : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'}`} aria-current={view === name ? 'page' : undefined}><Icon name={icon} className="h-4 w-4" />{name}{name === 'Presets' && <span className="rounded bg-[var(--hover)] px-1.5 text-xs">{presets.length}</span>}</button>)}</nav>
      {((error && !modal) || dataError) && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm"><span>{error && !modal ? error : dataError}</span>{dataError && <button className={button} onClick={() => { setDataLoading(true); setDataRetry(value => value + 1) }}>Tentar carregar novamente</button>}</div>}
      {view === 'Dashboard' && dashboard && <section>
        <SectionHeading title={`Bem-vindo à mesa, ${user.displayName}`} description="Resumo atualizado a partir dos dados persistidos no PostgreSQL." action={<button className={button} onClick={async () => { try { await reloadDashboard(); toast('Dashboard atualizado.') } catch (refreshError) { setError(refreshError instanceof Error ? refreshError.message : 'Não foi possível atualizar o dashboard.') } }}>Atualizar resumo</button>} />
        <div className={`mb-7 grid gap-3 ${master ? 'sm:grid-cols-2 xl:grid-cols-5' : 'sm:grid-cols-3'}`}>
          {(master
            ? [['book', 'Fontes', dashboard.counts.sources], ['book', 'Itens do acervo', dashboard.counts.items], ['sliders', 'Presets', dashboard.counts.presets], ['clock', 'Loots divulgados', dashboard.counts.publishedLoots], ['coin', 'Valor divulgado', `${number(dashboard.totalValueGp)} gp`]]
            : [['dice', 'Loots divulgados', dashboard.counts.publishedLoots], ['coin', 'Valor distribuído', `${number(dashboard.totalValueGp)} gp`], ['book', 'Itens revelados', dashboard.counts.publishedLootItems]]
          ).map(([icon, label, value]) => <article key={label} className={`${panel} flex items-center gap-3 p-4 lg:p-5`}><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#c99a53]/10 text-[var(--gold)]"><Icon name={icon} /></div><div><p className="text-xs text-[var(--muted)]">{label}</p><p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p></div></article>)}
        </div>
        <div className={`${panel} p-5`}><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h3 className="font-display text-lg">Divulgações recentes</h3><button className={button} onClick={() => setView('Histórico da Mesa')}>Abrir histórico</button></div>
          {dashboard.recentLoots.length ? <div className="divide-y divide-[var(--line)]">{dashboard.recentLoots.map(loot => <article key={loot.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><p className="font-medium">{loot.name || 'Tesouro sem título'}</p><p className="mt-1 text-xs text-[var(--muted)]">{new Date(loot.publishedAt).toLocaleString('pt-BR')} · {loot.itemCount} itens</p></div><p className="text-sm text-[var(--gold)]">{number(Number(loot.goldGp) + Number(loot.gemsGp) + Number(loot.artGp))} gp</p></article>)}</div> : <Empty text="Ainda não há tesouros divulgados para esta mesa." />}
        </div>
      </section>}
      {master && view === 'Gerador de Loot' && <div className="grid items-start gap-6 lg:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.7fr)]">
        <section className={`${panel} min-w-0`}><div className="border-b border-[var(--line)] p-5"><h2 className="flex items-center gap-2 font-display text-lg"><Icon name="sliders" className="text-[var(--gold)]" /> Configuração do encontro</h2></div><div className="space-y-5 p-5">
          <div className="flex rounded-lg border border-[var(--line)] bg-[var(--input)] p-1">{['Individual', 'Acumulado'].map(mode => <button key={mode} aria-pressed={config.mode === mode} onClick={() => update('mode', mode)} className={`min-h-11 flex-1 rounded-md text-sm ${config.mode === mode ? 'bg-[#c79b58]/15 font-medium text-[var(--gold)] shadow-sm' : 'text-[var(--muted)]'}`}>{mode === 'Individual' ? 'Tesouro individual' : 'Tesouro acumulado'}</button>)}</div>
          <Field label="Tipo de criatura"><Select value={config.creature} label="Tipo de criatura" options={creatures} formatOption={creatureLabel} onChange={v => update('creature', v)} /></Field>
          <div className="grid grid-cols-2 gap-4"><Field label="Nível médio (APL)"><input className={input} aria-label="APL" type="number" min="1" max="20" value={config.apl} onChange={e => update('apl', +e.target.value)} /></Field><Field label="Nível de desafio (CR)"><input className={input} aria-label="CR" type="number" min="0" max="30" step="0.125" value={config.cr} onChange={e => update('cr', +e.target.value)} /></Field></div>
          <div hidden><span>HAPL · metade do nível médio</span><output>{Math.floor(config.apl / 2)}</output></div>
          <div className="grid grid-cols-2 gap-4"><Field label="Cenário"><Select value={config.setting} label="Cenário" options={['Low Fantasy', 'Mid Fantasy', 'High Fantasy']} onChange={v => update('setting', v)} /></Field><Field label="Tamanho do grupo"><input className={input} aria-label="Tamanho do grupo" type="number" min="1" max="20" disabled={config.mode === 'Individual'} value={config.party} onChange={e => update('party', +e.target.value)} /></Field></div>
          <div><p className="mb-2.5 text-sm font-medium">Fontes do tesouro</p><div className="flex flex-wrap gap-2">{sourceNames.map(source => <button key={source} aria-pressed={config.sources.includes(source)} onClick={() => update('sources', config.sources.includes(source) ? config.sources.filter(s => s !== source) : [...config.sources, source])} className={`flex min-h-11 items-center gap-1.5 rounded-md border px-2.5 text-xs ${config.sources.includes(source) ? 'border-[#b98b4a]/45 bg-[#b98b4a]/10 text-[var(--gold)]' : 'border-[var(--line)] text-[var(--muted)]'}`}>{config.sources.includes(source) && <Icon name="check" className="h-3.5 w-3.5" />}{source}</button>)}</div></div>
          <div className="border-y border-[var(--line)]"><button className="flex min-h-13 w-full items-center justify-between text-sm" onClick={() => setAdvanced(!advanced)} aria-expanded={advanced}><span className="flex items-center gap-2"><Icon name="sliders" className="h-4 w-4 text-[var(--muted)]" /> Filtros de itens mágicos</span><Icon name="chevron" className={`h-4 w-4 ${advanced ? 'rotate-180' : ''}`} /></button>{advanced && <div className="space-y-4 pb-5"><p className="text-xs text-[var(--muted)]">As raridades e fontes filtram apenas os itens sorteados do acervo; não alteram as rolagens da tabela.</p><div className="grid grid-cols-2 gap-3"><Field label="Raridade mínima"><Select value={config.min} options={rarities} label="Raridade mínima" onChange={v => update('min', v)} /></Field><Field label="Raridade máxima"><Select value={config.max} options={rarities} label="Raridade máxima" onChange={v => update('max', v)} /></Field></div></div>}</div>
          <button className={`${primary} w-full`} disabled={!!busy} onClick={() => generate()}><Icon name="dice" />{busy === 'generate' ? 'Forjando seu tesouro…' : 'Gerar Loot'}<Icon name="arrow" className="ml-auto h-4 w-4" /></button><button className={`${button} w-full`} onClick={() => setModal({ type: 'preset' })}><Icon name="plus" className="h-4 w-4" /> Salvar como preset</button>
        </div></section>
        <section className={`${panel} min-w-0`} aria-busy={!!busy}><div className="border-b border-[var(--line)] p-5"><Field label="Nome do tesouro (opcional)"><input className={input} maxLength={100} placeholder="Ex.: Tesouro do Covil Rubro" value={result.name ?? ''} onChange={e => { const name = e.target.value; setResult(current => ({ ...current, name })) }} /></Field></div>
          <div className="p-5"><div className="grid grid-cols-3 gap-3">{[['coin', 'Ouro', result.gold, 'moedas de ouro'], ['gem', 'Gemas', result.gems, 'em pedras preciosas'], ['book', 'Objetos de arte', result.art, 'em peças de arte']].map(([icon, label, value, detail]) => <div key={label} className="rounded-lg border border-[#a77b40]/30 bg-[#a77b40]/5 p-3 md:p-4"><p className="flex items-center gap-2 text-xs text-[var(--gold)]"><Icon name={icon} className="hidden h-4 w-4 md:block" />{label}</p><p className="mt-2 text-xl font-semibold md:text-2xl">{number(value)} <span className="text-xs font-normal text-[var(--muted)]">gp</span></p><p className="mt-1 hidden text-xs text-[var(--muted)] md:block">{detail}</p></div>)}</div>
          {result.config.treasureNotes?.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-xs leading-relaxed text-[var(--muted)]">{result.config.treasureNotes.map(note => <li key={note}>{note}</li>)}</ul>}
          {result.config.creature === 'Humanoid' && result.config.mode === 'Acumulado' && <div className="mt-4"><Field label="Valor total dos objetos de arte consultados (gp)"><input className={input} type="number" min="0" max="99999999.9999" step="0.0001" value={result.art} onChange={e => setResult(current => ({ ...current, art: e.target.value === '' ? 0 : Number(e.target.value) }))} /></Field></div>}
          <div className="mb-4 mt-6 flex items-center justify-between"><h3 className="flex items-center gap-2 text-sm font-medium">Itens gerados <span className="rounded bg-[var(--hover)] px-2 py-0.5 text-xs text-[var(--muted)]">{result.items.length}</span></h3><button className={`${button} text-xs`} disabled={!!busy} onClick={openAddition}><Icon name="plus" className="h-4 w-4" /> Adicionar item</button></div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{result.items.map((item, index) => <ItemCard key={item.slot} item={item} editable onDescription={playerDescription => changeSlot(index, { ...item, playerDescription })} onRemove={() => setResult(old => ({ ...old, items: old.items.filter((_, i) => i !== index) }))} onReplace={() => openReplacement(item.slot)} onReroll={() => { const pool = eligible(config).filter(i => i.id !== item.id); if (!pool.length) return setError('Não há outro item disponível com os filtros atuais.'); changeSlot(index, pool[Math.floor(Math.random() * pool.length)]) }} />)}</div>
          {!result.items.length && <p className="py-8 text-center text-sm text-[var(--muted)]">Nenhum item nesta prévia. Adicione um item do acervo.</p>}
          <div className="mt-5 flex items-start gap-2 rounded-md bg-[#9096ca]/7 p-3 text-xs leading-relaxed text-[var(--muted)]"><Icon name="lock" className="mt-0.5 h-4 w-4 text-[#a4abd8]" /> As descrições editadas valem apenas para esta divulgação. O acervo original permanece intacto.</div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-5"><span className="text-xs text-[var(--muted)]">Uma boa descoberta merece ser compartilhada.</span><button className={primary} disabled={!!busy} onClick={() => setModal({ type: 'publish' })}><Icon name="spark" className="h-4 w-4" /> Divulgar Loot na Mesa <Icon name="arrow" className="h-4 w-4" /></button></div>
        </div></section>
      </div>}
      {master && view === 'Presets' && <section><SectionHeading title="Suas fórmulas de aventura" description="Guarde configurações e volte direto ao que importa: a história." action={<button className={primary} onClick={() => setModal({ type: 'preset' })}><Icon name="plus" /> Salvar configuração atual</button>} /><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{presets.map(preset => <article key={preset.id} className={`${panel} border-t-4 p-5`} style={{ borderTopColor: presetColors[preset.color] ?? presetColors.Dourado }}><div className="mb-4 flex items-center justify-between gap-2"><Icon name="sliders" className="text-[var(--gold)]" /><span className="text-sm text-[var(--muted)]">{preset.color || 'Dourado'}</span></div><h3 className="font-display text-lg">{preset.name}</h3><p className="mt-2 min-h-11 text-sm text-[var(--muted)]">{preset.description}</p><p className="my-5 text-xs text-[var(--gold)]">{creatureLabel(preset.config.creature)} · APL {preset.config.apl} · {preset.config.mode}</p><div className="flex flex-wrap gap-2"><button className={primary} disabled={!!busy} onClick={() => { setConfig(preset.config); generate(preset.config) }}><Icon name="dice" className="h-4 w-4" /> Gerar loot</button><button className={button} onClick={() => { setConfig(preset.config); setView('Gerador de Loot'); toast('Preset carregado.') }}>Carregar</button><button className={button} onClick={() => setModal({ type: 'editPreset', item: preset })}>Editar</button><button className={button} aria-label={`Excluir preset ${preset.name}`} onClick={() => setModal({ type: 'deletePreset', item: preset })}><Icon name="trash" className="h-4 w-4" /></button></div></article>)}</div>{!presets.length && <Empty text="Nenhum preset salvo. Configure um encontro e salve sua primeira fórmula." />}</section>}
      {master && view === 'Acervo de Itens' && <section>
        <SectionHeading title="Acervo de Itens" description="Relíquias, equipamentos e segredos. Tudo sob o olhar do Mestre." action={replacementTarget || addingItems ? <button className={button} onClick={returnToLoot}>{addingItems ? 'Cancelar adição' : 'Cancelar substituição'}</button> : <button className={primary} onClick={() => setModal({ type: 'item', item: null })}><Icon name="plus" /> Novo item</button>} />
        {replacementTarget && <div ref={replacementHeading} tabIndex={-1} className={`${panel} mb-5 p-4 focus-visible:ring-2 focus-visible:ring-[var(--gold)]`}><h3 className="text-sm font-semibold">Substituir: {replacementTarget.name}</h3><p className="mt-1 text-sm text-[var(--muted)]">Filtre o acervo, selecione o novo item e confirme a troca. Só a prévia do loot será alterada.</p></div>}
        {addingItems && <div ref={replacementHeading} tabIndex={-1} className={`${panel} sticky top-2 z-10 mb-5 flex flex-wrap items-center justify-between gap-3 p-4 focus-visible:ring-2 focus-visible:ring-[var(--gold)]`}><div><h3 className="text-sm font-semibold">Adicionar itens à prévia</h3><p role="status" className="mt-1 text-sm text-[var(--muted)]">{selectedItemIds.length === 1 ? '1 item selecionado' : `${selectedItemIds.length} itens selecionados`}</p></div><button className={primary} disabled={!selectedItemIds.length} onClick={confirmAddition}><Icon name="check" className="h-4 w-4" /> Confirmar adição</button></div>}
        <div className={`${panel} mb-5 grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-5`}><input className={input} placeholder="Buscar item…" aria-label="Buscar item no acervo" value={query} onChange={e => setQuery(e.target.value)} />{[['source', 'Fonte', ['Todas as fontes', ...sourceNames]], ['type', 'Categoria', ['Todos os tipos', ...itemTypes]], ['rarity', 'Raridade', ['Todas as raridades', ...rarities]], ['sort', 'Ordenação', ['Nome', 'Raridade', 'Valor']]].map(([key, label, options]) => <Select key={key} label={label} options={options} value={filters[key]} onChange={v => setFilters({ ...filters, [key]: v })} />)}</div>
        <p className="mb-3 text-xs text-[var(--muted)]">{visibleItems.length} itens encontrados · acesso exclusivo do Mestre</p>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visibleItems.map(item => <article key={item.id} className={`${panel} p-4`}><ItemCard item={item} catalog /><p className="mt-3 text-xs text-[var(--muted)]">{item.source} · {number(item.value)} gp</p><div className="mt-4 flex gap-2">{addingItems ? <label className={`${button} flex-1 cursor-pointer`}><input type="checkbox" className="h-5 w-5 accent-[#d8a65f]" checked={selectedItemIds.includes(item.id)} onChange={() => toggleItemSelection(item.id)} aria-label={`Selecionar ${item.name}`} />{selectedItemIds.includes(item.id) ? 'Item selecionado' : 'Selecionar item'}</label> : replacementTarget ? <button className={`${button} flex-1`} aria-label={`Selecionar ${item.name}`} onClick={() => setModal({ type: 'replace', item })}>Selecionar item</button> : <><button className={`${button} flex-1`} onClick={() => setModal({ type: 'item', item })}><Icon name="edit" className="h-4 w-4" /> Editar</button><button className={button} aria-label={`Excluir ${item.name}`} onClick={() => setModal({ type: 'deleteItem', item })}><Icon name="trash" className="h-4 w-4" /></button></>}</div></article>)}</div>
        {!visibleItems.length && <Empty text={replacementTarget || addingItems ? 'Nenhum item encontrado. Ajuste os filtros para buscar outra opção.' : 'Nenhum item encontrado. Ajuste os filtros ou crie seu primeiro item.'} />}
      </section>}
      {view === 'Histórico da Mesa' && <section><SectionHeading title="As descobertas da mesa" description="Cada tesouro conta um capítulo da sua aventura." /><div className={`${panel} mb-6 flex flex-wrap gap-3 p-4`}><input className={`${input} md:max-w-md`} placeholder="Buscar no histórico…" aria-label="Buscar no histórico" value={query} onChange={e => setQuery(e.target.value)} />{master && <div className="min-w-48"><Select label="Tipo de loot no histórico" value={historyType} options={['Todos os tipos', 'Individual', 'Acumulado']} onChange={setHistoryType} /></div>}<span className="flex items-center text-xs text-[var(--muted)] md:ml-auto">Mais recentes primeiro · {visibleHistory.length} divulgações</span></div><div className="space-y-5">{visibleHistory.map(loot => <article className={`${panel} p-5`} key={loot.id}><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><h3 className="wrap-break-word font-display text-lg">{lootTitle(loot)}</h3><p className="mt-2 text-xs text-[var(--muted)]">{loot.name && `${loot.config.mode} · ${creatureLabel(loot.config.creature)} · `}{new Date(loot.date).toLocaleString('pt-BR')} · APL {loot.config.apl} · CR {loot.config.cr} · {loot.config.setting}</p></div><div className="flex flex-wrap gap-4 text-sm text-[var(--gold)]"><span>{number(loot.gold)} gp em ouro</span><span>{number(loot.gems)} gp em gemas</span><span>{number(loot.art)} gp em arte</span></div></div><div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{loot.items.map((item, index) => <ItemCard key={index} item={item} showHistoryDescriptions={master} />)}</div>{master && <div className="mt-4 flex flex-wrap gap-2"><button className={button} onClick={() => setModal({ type: 'editLoot', item: loot })}>Editar divulgação</button><button className={button} onClick={() => setModal({ type: 'deleteLoot', item: loot })}>Excluir divulgação</button></div>}</article>)}</div>{!visibleHistory.length && <Empty text="Nenhum loot divulgado encontrado. As próximas descobertas aparecerão aqui." />}</section>}
    </main>
    {notice && <div role="status" className="fixed bottom-6 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 items-center gap-3 rounded-lg border border-[#75b597]/40 bg-[var(--surface)] p-4 text-sm shadow-2xl"><Icon name="check" className="text-[#75b597]" />{notice}</div>}
    {master && modal && <Modal title={modal.type === 'editPreset' ? 'Editar preset' : modal.type === 'editLoot' ? 'Editar divulgação' : modal.type === 'preset' ? 'Salvar preset' : modal.type === 'item' ? (modal.item ? 'Editar item' : 'Novo item do acervo') : modal.type === 'replace' ? 'Confirmar substituição' : modal.type === 'publish' ? 'Revelar o tesouro à mesa?' : 'Confirmar exclusão'} error={modal.type === 'item' ? '' : error} onClose={close}>
      {modal.type === 'replace' && replacementTarget && <><p className="text-sm leading-relaxed text-[var(--muted)]">Trocar <strong>{replacementTarget.name}</strong> por <strong>{modal.item.name}</strong> na prévia do loot?</p><div className="mt-6 flex flex-wrap justify-end gap-3"><button className={button} onClick={close}>Voltar ao acervo</button><button className={primary} onClick={() => confirmReplacement(modal.item)}>Confirmar troca</button></div></>}
      {modal.type === 'preset' && <form className="space-y-4" onSubmit={async e => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        setBusy('save')
        setError('')
        try {
          await savePreset({ name: data.get('name').trim(), description: data.get('description').trim(), color: data.get('color'), config: { ...config, sources: [...config.sources] } })
        } catch (saveError) {
          setError(saveError instanceof Error ? saveError.message : 'Não foi possível salvar o preset.')
        } finally {
          setBusy('')
        }
      }}><Field label="Nome do preset"><input name="name" className={input} required pattern=".*\S.*" placeholder="Ex.: Covil do dragão" maxLength="100" /></Field><Field label="Descrição"><textarea name="description" required maxLength="10000" className={`${input} min-h-24 py-3`} placeholder="Para quais aventuras você usará este preset?" /></Field><PresetColorField /><p className="text-sm text-[var(--muted)]">Serão salvos todos os parâmetros e filtros atuais.</p><button className={`${primary} w-full`} disabled={!!busy} type="submit">{busy === 'save' ? 'Salvando…' : 'Salvar preset'}</button></form>}
      {modal.type === 'editPreset' && <form className="space-y-4" onSubmit={async e => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        const name = data.get('name').trim(), description = data.get('description').trim()
        if (!name || !description) return
        const nextConfig = data.has('useCurrent') ? { ...config, sources: [...config.sources] } : modal.item.config
        setBusy('save')
        setError('')
        try {
          await savePreset({ name, description, color: data.get('color'), config: nextConfig }, modal.item)
        } catch (saveError) {
          setError(saveError instanceof Error ? saveError.message : 'Não foi possível atualizar o preset.')
        } finally {
          setBusy('')
        }
      }}>
        <Field label="Nome do preset"><input name="name" className={input} required pattern=".*\S.*" maxLength={100} defaultValue={modal.item.name} /></Field>
        <Field label="Descrição"><textarea name="description" className={`${input} min-h-24 py-3`} required maxLength="10000" defaultValue={modal.item.description} onInput={e => e.currentTarget.setCustomValidity(e.currentTarget.value.trim() ? '' : 'Informe uma descrição.')} /></Field>
        <PresetColorField initialColor={modal.item.color} />
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="useCurrent" className="h-5 w-5 accent-[#d8a65f]" /> Substituir pela configuração atual do gerador</label>
        <p className="text-sm text-[var(--muted)]">Para ajustar os parâmetros, carregue o preset, faça as mudanças no gerador e volte aqui para salvá-las.</p>
        <button className={primary} disabled={!!busy} type="submit">{busy === 'save' ? 'Salvando…' : 'Salvar alterações'}</button>
      </form>}
      {modal.type === 'editLoot' && <form className="space-y-4" onSubmit={async e => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        const changes = {
          name: data.get('name'),
          gold: data.get('gold'),
          gems: data.get('gems'),
          art: data.get('art'),
          items: modal.item.items.map((item, index) => ({ ...item, description: data.get(`description-${index}`) })),
        }
        setBusy('save')
        setError('')
        try {
          await updatePublishedLoot(modal.item, changes)
        } catch (saveError) {
          setError(saveError instanceof Error ? saveError.message : 'Não foi possível atualizar a divulgação.')
        } finally {
          setBusy('')
        }
      }}>
        <p className="text-sm text-[var(--muted)]">As alterações ficarão visíveis para os jogadores. As descrições do acervo não serão alteradas.</p>
        <Field label="Nome do tesouro (opcional)"><input name="name" className={input} maxLength={150} defaultValue={modal.item.name ?? ''} /></Field>
        {[[ 'gold', 'Ouro'], ['gems', 'Gemas'], ['art', 'Objetos de arte']].map(([key, label]) => <Field key={key} label={`${label} (gp)`}><input name={key} type="number" min="0" max="99999999.9999" step="0.0001" required className={input} defaultValue={modal.item[key]} /></Field>)}
        {modal.item.items.map((item, index) => <Field key={index} label={`Descrição divulgada: ${item.name}`}><textarea name={`description-${index}`} maxLength="100000" className={`${input} min-h-24 py-3`} defaultValue={item.description} /></Field>)}
        <button className={primary} disabled={!!busy} type="submit">{busy === 'save' ? 'Salvando…' : 'Salvar divulgação'}</button>
      </form>}
      {modal.type === 'deleteLoot' && <><p className="wrap-break-word text-sm text-[var(--muted)]">Excluir “{lootTitle(modal.item)}” do histórico de todos os perfis? Esta ação não pode ser desfeita.</p><div className="mt-6 flex flex-wrap justify-end gap-3"><button className={button} onClick={close}>Cancelar</button><button className={primary} disabled={!!busy} onClick={async () => { setBusy('delete'); setError(''); try { await removeEntity('/api/published-loots', modal.item.id, setHistory, 'Divulgação excluída do histórico.') } catch (deleteError) { setError(deleteError instanceof Error ? deleteError.message : 'Não foi possível excluir a divulgação.') } finally { setBusy('') } }}>{busy === 'delete' ? 'Excluindo…' : 'Confirmar exclusão'}</button></div></>}
      {modal.type === 'item' && <ItemForm item={modal.item} sources={sourceNames} onSave={async item => { setBusy('save'); setError(''); try { await saveCatalogItem(item, modal.item) } finally { setBusy('') } }} />}
      {modal.type === 'publish' && <><p className="mb-2 wrap-break-word text-sm font-semibold">{lootTitle(result)}</p><p className="text-sm leading-relaxed text-[var(--muted)]">Serão divulgados {result.items.length} itens, {number(result.gold)} gp em ouro, {number(result.gems)} gp em gemas e {number(result.art)} gp em arte. Apenas as descrições para jogadores serão incluídas.</p><p className="mt-3 text-xs text-[var(--muted)]">Disponível no histórico da mesa após salvar no banco de dados.</p><div className="mt-6 flex justify-end gap-3"><button className={button} onClick={close}>Voltar à revisão</button><button className={primary} disabled={!!busy} onClick={publish}>{busy === 'publish' ? 'Divulgando…' : 'Confirmar divulgação'}</button></div></>}
      {['deleteItem', 'deletePreset'].includes(modal.type) && <><p className="text-sm text-[var(--muted)]">Excluir “{modal.item.name}”? Esta ação não pode ser desfeita. Divulgações anteriores não serão alteradas.</p><div className="mt-6 flex justify-end gap-3"><button className={button} onClick={close}>Cancelar</button><button className={`${button} border-red-500/50 text-red-400`} disabled={!!busy} onClick={async () => { setBusy('delete'); setError(''); try { const isItem = modal.type === 'deleteItem'; await removeEntity(isItem ? '/api/items' : '/api/presets', modal.item.id, isItem ? setItems : setPresets, 'Exclusão concluída.'); if (isItem) setCatalogRevision(current => current + 1) } catch (deleteError) { setError(deleteError instanceof Error ? deleteError.message : 'Não foi possível excluir o registro.') } finally { setBusy('') } }}>{busy === 'delete' ? 'Excluindo…' : 'Excluir definitivamente'}</button></div></>}
    </Modal>}
  </div>
}
const presetColors = { Dourado: '#ce994d', Azul: '#6396e8', Verde: '#4ca98a', Violeta: '#a586dc', Rosa: '#d66c9d', Vermelho: '#c96258' }
function PresetColorField({ initialColor = 'Dourado' }) {
  const [color, setColor] = useState(initialColor)
  return <div className="flex items-end gap-3"><div className="min-w-0 flex-1"><Field label="Cor do preset"><select name="color" className={input} value={color} onChange={e => setColor(e.target.value)}>{Object.keys(presetColors).map(name => <option key={name} value={name}>{name}</option>)}</select></Field></div><span aria-hidden="true" className="h-11 w-11 shrink-0 rounded-md border border-[var(--line)]" style={{ backgroundColor: presetColors[color] }} /></div>
}
function SectionHeading({ title, description, action }) {
  return <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><div><h2 className="font-display text-2xl">{title}</h2><p className="mt-2 text-sm text-[var(--muted)]">{description}</p></div>{action}</div>
}
function Empty({ text }) {
  return <div className={`${panel} flex flex-col items-center gap-4 p-10 text-center text-sm text-[var(--muted)]`}><Icon name="book" className="h-8 w-8 text-[var(--gold)]" />{text}</div>
}
function ItemForm({ item, sources, onSave }) {
  const [draft, setDraft] = useState(() => {
    if (!item) return { name: '', type: 'Arma', rarity: 'Comum', source: 'Homebrew', value: 0, description: '' }
    const { internal, ...fields } = item
    return { ...fields, type: itemCategory(item), description: catalogDescription(item) }
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const change = (key, value) => setDraft(old => ({ ...old, [key]: value }))
  return <form className="space-y-4" onSubmit={async e => {
    e.preventDefault()
    if (!draft.name.trim() || !draft.source.trim() || !draft.description.trim() || !Number.isFinite(Number(draft.value)) || Number(draft.value) < 0) {
      setError('Preencha todos os campos com textos válidos e um valor não negativo.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await onSave({ ...draft, name: draft.name.trim(), sourceName: draft.source.trim(), description: draft.description.trim(), value: Number(draft.value) })
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Não foi possível salvar o item.')
    } finally {
      setSaving(false)
    }
  }}>
    {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    <Field label="Nome"><input className={input} required maxLength="150" value={draft.name} onChange={e => change('name', e.target.value)} /></Field>
    <div className="grid grid-cols-2 gap-3"><Field label="Categoria"><Select label="Categoria do item" value={draft.type} options={itemTypes} onChange={v => change('type', v)} /></Field><Field label="Raridade"><Select label="Raridade do item" value={draft.rarity} options={rarities} onChange={v => change('rarity', v)} /></Field></div>
    <Field label="Linha de Tipo (original)"><input className={input} maxLength="1000" placeholder="Item Maravilhoso, Comum (Requer Sintonização por um Bruxo)" value={draft.typeLine || ''} onChange={e => change('typeLine', e.target.value)} /></Field>
    <div className="grid grid-cols-2 gap-3"><Field label="Fonte" hint="Selecione ou digite uma nova fonte."><input className={input} required maxLength="100" list="source-options" value={draft.source} onChange={e => change('source', e.target.value)} /><datalist id="source-options">{sources.map(source => <option key={source} value={source} />)}</datalist></Field><Field label="Valor em PO (gp)"><input className={input} required type="number" min="0" max="99999999.9999" step="0.0001" value={draft.value} onChange={e => change('value', +e.target.value)} /></Field></div>
    <Field label="Descrição"><textarea required maxLength="100000" className={`${input} min-h-24 py-3`} value={draft.description} onChange={e => change('description', e.target.value)} /></Field>
    <button className={`${primary} w-full`} disabled={saving} type="submit"><Icon name="check" />{saving ? 'Salvando…' : 'Salvar item'}</button>
  </form>
}
