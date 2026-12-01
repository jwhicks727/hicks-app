// Food families (src/lib/foodFamilies.js): reference data about foods, with the look-alikes kept out.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { familiesOf } from '../src/lib/foodFamilies.js'

test('foods land in the families they share a likely culprit with', () => {
  assert.deepEqual(familiesOf('Garlic'), ['alliums'])
  assert.ok(familiesOf('Green onions').includes('alliums'))
  assert.ok(familiesOf('Whole wheat toast').includes('wheat'))
  assert.ok(familiesOf('Greek yogurt').includes('dairy'))
  assert.ok(familiesOf('Tomato soup').includes('nightshades'))
  assert.ok(familiesOf('Black beans').includes('legumes'))
  assert.ok(familiesOf('Iced coffee').includes('caffeine'))
  assert.ok(familiesOf('Red wine').includes('alcohol') && familiesOf('Red wine').includes('aged'))
})

test('the look-alikes are kept out', () => {
  assert.ok(!familiesOf('Almond milk').includes('dairy'))
  assert.ok(!familiesOf('Peanut butter').includes('dairy'))
  assert.ok(!familiesOf('Sweet potato').includes('nightshades'))
  assert.ok(!familiesOf('Black pepper').includes('nightshades'))
  assert.ok(!familiesOf('Rice noodles').includes('wheat'))
  assert.ok(!familiesOf('Corn tortillas').includes('wheat'))
  assert.ok(!familiesOf('Green beans').includes('legumes'))
  assert.ok(!familiesOf('Decaf coffee').includes('caffeine'))
  assert.ok(!familiesOf('Peppermint tea').includes('caffeine'))
  assert.deepEqual(familiesOf('Mahi mahi'), [])
  assert.deepEqual(familiesOf('Chia seeds'), [])
  assert.deepEqual(familiesOf('Egg whites'), [])
})

test('a look-alike word keeps a food out only when nothing else in its name belongs', () => {
  assert.ok(familiesOf('Almond milk latte').includes('caffeine'))
  assert.ok(familiesOf('Oat milk and cheese toast').includes('dairy'), 'cheese still counts')
})
