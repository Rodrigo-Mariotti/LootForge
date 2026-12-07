import assert from 'node:assert/strict'
import { test } from 'node:test'
import { generateTreasure, rollDice } from './treasureTables.js'

const config = { mode: 'Individual', creature: 'Dragon', apl: 5, cr: 10, party: 4, setting: 'Mid Fantasy' }
const minimum = () => 0
const maximum = () => 0.999999

test('rolls every die independently and includes both endpoints', () => {
  for (const sides of [4, 6, 8, 10, 12, 20, 100]) {
    assert.equal(rollDice(1, sides, minimum), 1)
    assert.equal(rollDice(1, sides, maximum), sides)
  }
  const rolls = [0, 0.999999]
  assert.equal(rollDice(2, 6, () => rolls.shift()), 7)
})

test('individual treasure follows creature rules at minimum successful rolls', () => {
  const expected = {
    Aberration: 4, Beast: 1, Celestial: 10, Construct: 1, Dragon: 0,
    Elemental: 0, Fey: 10, Fiend: 20, Giant: 20, Humanoid: 10,
    Monstrosity: 1, Ooze: 10, Plant: 2, Undead: 5,
  }
  for (const [creature, gold] of Object.entries(expected)) {
    const result = generateTreasure({ ...config, creature }, minimum)
    assert.equal(result.gold, gold, creature)
    assert.equal(result.itemCount, 0, creature)
    assert.equal(result.gems + result.art, 0, creature)
  }
})

test('individual chances, CR thresholds and setting multipliers apply at boundaries', () => {
  const run = (creature, cr, setting, random) => generateTreasure({ ...config, creature, cr, setting }, random)
  assert.equal(run('Aberration', 8, 'Mid Fantasy', () => 0.01).gold, 0)
  assert.equal(run('Aberration', 9, 'Mid Fantasy', () => 0.39).gold, 20)
  assert.equal(run('Aberration', 9, 'Mid Fantasy', () => 0.40).gold, 0)
  assert.equal(run('Celestial', 9, 'Mid Fantasy', minimum).gold, 0)
  assert.equal(run('Celestial', 10, 'Mid Fantasy', () => 0.59).gold, 60)
  assert.equal(run('Celestial', 10, 'Mid Fantasy', () => 0.60).gold, 0)
  assert.equal(run('Fey', 10, 'Low Fantasy', minimum).gold, 5)
  assert.equal(run('Fey', 10, 'High Fantasy', minimum).gold, 15)
  assert.equal(run('Humanoid', 10, 'Low Fantasy', minimum).gold, 5)
  assert.equal(run('Monstrosity', 10, 'Low Fantasy', minimum).gold, 0)
})

test('hoard treasure follows each creature table including HAPL and party counts', () => {
  const expected = {
    Aberration: [500, 250, 25, 4], Beast: [5, 20, 0, 1],
    Celestial: [100, 0, 750, 1], Construct: [2, 50, 0, 1],
    Dragon: [2000, 200, 500, 8], Elemental: [5, 20, 0, 1],
    Fey: [1000, 100, 500, 1], Fiend: [1000, 500, 2500, 4],
    Giant: [100, 0, 0, 1], Humanoid: [500, 500, 0, 1],
    Monstrosity: [5, 20, 0, 1], Ooze: [2, 50, 0, 1],
    Plant: [2, 50, 0, 1], Undead: [500, 1500, 25, 4],
  }
  for (const [creature, values] of Object.entries(expected)) {
    const result = generateTreasure({ ...config, mode: 'Acumulado', creature }, minimum)
    assert.deepEqual([result.gold, result.gems, result.art, result.itemCount], values, creature)
  }
  const dragon = generateTreasure({ ...config, mode: 'Acumulado', creature: 'Dragon' }, maximum)
  assert.deepEqual([dragon.gold, dragon.gems, dragon.art, dragon.itemCount], [12000, 2000, 3000, 8])
  assert.ok(dragon.notes.some(note => note.includes('cor do dragão')))
  const humanoid = generateTreasure({ ...config, mode: 'Acumulado', creature: 'Humanoid' }, minimum)
  assert.ok(humanoid.notes.some(note => note.includes('manualmente')))
  const lowLevel = generateTreasure({ ...config, mode: 'Acumulado', creature: 'Beast', apl: 1 }, minimum)
  assert.equal(lowLevel.gems, 0)
  const lowFantasy = generateTreasure({ ...config, mode: 'Acumulado', creature: 'Fey', setting: 'Low Fantasy' }, minimum)
  const highFantasy = generateTreasure({ ...config, mode: 'Acumulado', creature: 'Fey', setting: 'High Fantasy' }, minimum)
  assert.deepEqual(highFantasy, lowFantasy)
})

test('invalid input is rejected rather than generating a misleading treasure', () => {
  for (const changes of [{ apl: 2.5 }, { party: 0 }, { cr: NaN }, { creature: 'Unknown' }, { setting: 'Other' }]) {
    assert.throws(() => generateTreasure({ ...config, ...changes }, minimum), /Configuração inválida/)
  }
})
