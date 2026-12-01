// ============================================
// foodFamilies.js -- foods that share a likely culprit, so the trigger finder can pool them
// ============================================
// A food eaten rarely can't show a pattern on its own; its family can (garlic, onion and leek
// share fructans; bread, pasta and crackers share wheat). Reference data about foods, never
// about anyone: matched by words in what she wrote, with the look-alikes kept out (almond milk
// is not dairy, sweet potato is not a nightshade, rice noodles are not wheat). Tested in
// tests/food-families.test.mjs. A family is a guess at a shared culprit, and its finding says so.

export const FAMILIES = {
  alliums: { label: 'Garlic and onion family', short: 'garlic and onions',
    has: /\b(garlic|onions?|shallots?|leeks?|scallions?|green onions?|spring onions?|chives?)\b/ },
  wheat: { label: 'Wheat, rye and barley', short: 'wheat, rye or barley',
    has: /\b(wheat|bread|toast|bagels?|pasta|spaghetti|penne|linguine|macaroni|lasagn[ae]|noodles?|couscous|bulgur|barley|rye|flour|crackers?|croutons?|pizza|tortillas?|wraps?|buns?|rolls?|muffins?|pancakes?|waffles?|cereal|seitan|pretzels?|cookies?|cakes?|pastr(y|ies)|croissants?|panko|breadcrumbs?)\b/,
    not: /\b(rice noodles?|glass noodles?|rice paper|corn tortillas?|buckwheat \w+|rice cakes?|oat cakes?|soba noodles?|soba|almond flour|coconut flour|rice flour|chickpea flour)\b/,
    never: /\b(gluten[- ]free|gf)\b/ },
  dairy: { label: 'Dairy', short: 'dairy',
    has: /\b(milk|cheese|cheddar|mozzarella|parmesan|feta|ricotta|brie|gouda|yogh?urt|kefir|butter|cream|ice cream|whey|custard|ghee|paneer|cottage cheese|cream cheese|sour cream|half and half)\b/,
    // A plant milk, a nut butter: the whole phrase goes, so the milk or butter in it goes too
    not: /\b(almond|oat|soy|rice|coconut|cashew|hemp|pea|macadamia|plant|vegan|dairy[- ]free|non[- ]dairy|lactose[- ]free)[- ](milk|yogh?urts?|cheese|cream|creamer|butter|ice cream)\b|\b(peanut|almond|cashew|seed|nut|sunflower|apple|cocoa|shea) butter\b|\bcoconut cream\b|\bcream of tartar\b/ },
  nightshades: { label: 'Nightshades', short: 'nightshades (tomato, potato, peppers, eggplant)',
    has: /\b(tomato(es)?|potato(es)?|fries|hash browns?|bell peppers?|peppers?|chil(i|e|li)s?|jalape[nñ]os?|paprika|cayenne|eggplants?|aubergines?|salsa|marinara|ketchup|goji)\b/,
    not: /\b(sweet potato(es)?|black pepper|white pepper|peppercorns?|pepper flakes)\b/ },
  legumes: { label: 'Beans and lentils', short: 'beans and lentils',
    has: /\b(beans?|lentils?|chickpeas?|garbanzos?|hummus|falafel|edamame|soy|soybeans?|tofu|tempeh|split peas?|black[- ]eyed peas?)\b/,
    not: /\b(green beans?|string beans?|coffee beans?|vanilla beans?|jelly beans?|soy sauce)\b/ },
  citrus: { label: 'Citrus', short: 'citrus',
    has: /\b(lemons?|limes?|oranges?|grapefruits?|tangerines?|clementines?|mandarins?|citrus|orange juice|lemonade)\b/ },
  caffeine: { label: 'Caffeine', short: 'caffeine',
    has: /\b(coffee|espresso|latte|cappuccino|americano|black tea|green tea|matcha|chai|earl grey|english breakfast|cola|coke|energy drink|mate)\b/,
    never: /\b(decaf|decaffeinated|herbal|chamomile|peppermint|rooibos|caffeine[- ]free)\b/ },
  alcohol: { label: 'Alcohol', short: 'alcohol',
    has: /\b(wine|beer|ale|lager|cider|cocktail|margarita|vodka|gin|rum|tequila|whiske?y|bourbon|champagne|prosecco|sake|mimosa|sangria|hard seltzer)\b/,
    not: /\b(wine vinegar|cider vinegar|cooking wine)\b/,
    never: /\b(non[- ]alcoholic|alcohol[- ]free|na beer|mocktail)\b/ },
  fried: { label: 'Fried and greasy food', short: 'fried or greasy food',
    has: /\b(fried|fries|deep[- ]fried|tempura|chips|crisps|onion rings|nuggets|donuts?|doughnuts?|bacon|sausages?|pepperoni|burgers?|pizza)\b/,
    not: /\b(stir[- ]fried|air[- ]fried|baked chips)\b/ },
  spicy: { label: 'Spicy food', short: 'spicy food',
    has: /\b(spicy|hot sauce|sriracha|chil(i|e|li)s?|jalape[nñ]os?|habaneros?|cayenne|curry|harissa|gochujang|wasabi|buffalo|chipotle|red pepper flakes)\b/ },
  aged: { label: 'Aged and fermented foods', short: 'aged or fermented foods',
    has: /\b(aged|parmesan|cheddar|blue cheese|gorgonzola|salami|pepperoni|prosciutto|cured|smoked|sauerkraut|kimchi|kombucha|soy sauce|miso|vinegar|wine|beer|pickles?|pickled|fish sauce)\b/ },
  sweeteners: { label: 'Sugar-free sweeteners', short: 'sugar-free sweeteners',
    has: /\b(sugar[- ]free|sorbitol|xylitol|erythritol|mannitol|maltitol|isomalt|diet soda|diet coke|sucralose|aspartame|stevia)\b/ },
}

const plain = (s) => ' ' + String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim() + ' '

/** The families a food belongs to, by what's written: ['alliums', 'wheat']… none for most. */
export function familiesOf(food) {
  const t = plain(food)
  const out = []
  for (const [key, f] of Object.entries(FAMILIES)) {
    if (!f.has.test(t) || (f.never && f.never.test(t))) continue
    // A look-alike phrase goes, and the food stays in only if something else in its name still belongs
    // ("almond milk" is out of dairy; "oat milk and cheese toast" is in, for the cheese)
    if (f.not && f.not.test(t) && !f.has.test(t.replace(new RegExp(f.not.source, 'g'), ' '))) continue
    out.push(key)
  }
  return out
}
export const familyKey = (key) => '#' + key
export const isFamily = (k) => typeof k === 'string' && k[0] === '#'
export const familyOf = (k) => FAMILIES[k.slice(1)] || null
