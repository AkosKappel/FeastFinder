/**
 * The same key for spellings of one ingredient: "Eggs" and "egg", "Garlic cloves" and "garlic".
 * Only for comparing, never for showing.
 */
export const ingredientKey = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/^garlic cloves?$/, 'garlic')
    .replace(/leaves$/, 'leaf')
    .replace(/ies$/, 'y')
    .replace(/(o|ch|sh|x)es$/, '$1')
    .replace(/([^su])s$/, '$1');

// What almost every kitchen has, so a missing one should not count against a recipe.
const STAPLE =
  /^(?:(?:sea |kosher |table |fine |coarse )?salt|(?:ground |freshly ground )?(?:black |white )?pepper|salt and pepper|(?:cold |warm |hot |boiling )?water|(?:extra virgin )?olive oil|(?:vegetable |sunflower |canola |rapeseed )?oil)$/;

export const isStaple = (name: string) => STAPLE.test(name.trim().toLowerCase());

export const AISLES = [
  'Fruit and vegetables',
  'Meat and fish',
  'Dairy and eggs',
  'Bread and bakery',
  'Pasta, rice and grains',
  'Tins, sauces and oils',
  'Herbs and spices',
  'Baking and sweets',
  'Drinks',
  'Other',
] as const;
export type Aisle = (typeof AISLES)[number];

// TheMealDB gives a type to few of the common ingredients, so the aisle comes from the name. The first
// match wins: products made from something ("chicken stock", "tomato puree") come before the thing itself.
const AISLE_RULES: [RegExp, Aisle][] = [
  // Names that contain another aisle's word.
  [
    /\b(?:oyster mushrooms?|beef tomato(?:es)?|water chestnuts?|egg ?plants?|sugar snap peas|butternut squash|(?:lemon|lime) juice)\b/,
    'Fruit and vegetables',
  ],
  [/\b(?:salt cod|codfish)\b/, 'Meat and fish'],
  [
    /\b(?:flour|cream of tartar|baking|bicarbonate|yeast|corn ?starch|starch|cocoa powder|dried (?:fruit|apricots?))\b/,
    'Baking and sweets',
  ],
  [
    /\b(?:stock|broth|bouillon|sauce|paste|pur[eé]e|passata|vinegar|oil|ketchup|mayonnaise|mustard|pesto|tahini|hummus|salsa|relish|chutney|pickles?|gherkins?|capers?|olives?|dressing|sriracha|gochujang|doubanjiang|miso|mirin|marinade|concentrate)\b/,
    'Tins, sauces and oils',
  ],
  [
    /\b(?:tins?|tinned|can|cans|canned|refried|baked beans|kidney beans|butter beans|dried white beans|black beans|cannellini beans|pinto beans|haricot beans|borlotti beans|chickpeas?|lentils?|coconut (?:milk|cream)|chopped tomato(?:es)?|peanut butter)\b/,
    'Tins, sauces and oils',
  ],
  [
    /\b(?:powder|dried|ground (?!beef|pork|lamb|meat|chicken|turkey|almond)|flakes|seeds?|spices?|seasoning|masala|salt|(?:black|white|cayenne|sichuan) pepper|^pepper$|peppercorns?|paprika|cumin|cinnamon|nutmeg|turmeric|allspice|cardamom|cloves|saffron|star anise|sumac|curry|oregano|thyme|rosemary|sage|parsley|coriander|cilantro|basil|mint|dill|chives?|tarragon|chervil|bay lea(?:f|ves)|lemongrass|herbs?|za'?atar|ras el hanout|fenugreek|marjoram|harissa)\b/,
    'Herbs and spices',
  ],
  [
    /\b(?:bread|breads|breadcrumbs|baguettes?|buns?|rolls?|pitta|pita|naan|tortillas?|ciabatta|brioche|muffins?|bagels?|croutons?|pastry|loaf|wraps?|challah|flatbreads?|wonton skin)\b/,
    'Bread and bakery',
  ],
  [
    /\b(?:pasta|spaghetti|macaroni|penne|rigatoni|lasagne|linguine|fettuccine|tagliatelle|farfalle|noodles?|vermicelli|rice|couscous|bulgur|quinoa|oats|oatmeal|barley|polenta|cornmeal|semolina|buckwheat|cereal|rice krispies)\b/,
    'Pasta, rice and grains',
  ],
  [
    /\b(?:sugar|chocolate|cocoa|vanilla|honey|syrup|treacle|molasses|jam|marmalade|icing|gelatine?|marshmallows?|biscuits?|digestives?|oreo|nutella|caramel|toffee|dulce de leche|condensed milk|sprinkles|extract|food colouring|custard|almonds?|walnuts?|pecans?|hazelnuts?|pistachios?|cashews?|cashew nuts?|peanuts?|pine nuts?|nuts?|raisins?|sultanas?|currants|candied|peel|suet|lard|shortening|desiccated coconut)\b/,
    'Baking and sweets',
  ],
  [
    /\b(?:beef|pork|lamb|mutton|veal|goat meat|chicken|turkey|duck|goose|rabbit|venison|bacon|ham|sausages?|chorizo|salami|pancetta|prosciutto|pepperoni|mince|minced meat|meat|steaks?|brisket|oxtail|ribs?|liver|kidney|tripe|black pudding|fish|salmon|tuna|cod|haddock|mackerel|herring|sardines?|anchov(?:y|ies)|trout|sea bass|snapper|monkfish|pilchards|prawns?|shrimps?|squid|octopus|mussels?|clams?|oysters?|scallops?|crab|lobster|barramundi)\b/,
    'Meat and fish',
  ],
  [
    /\b(?:milk|butter|ghee|cream|creme|cr[eè]me|yogh?urt|cheese|cheddar|parmesan|parmigiano|mozzarella|feta|ricotta|mascarpone|gruy[eè]re|gouda|pecorino|halloumi|paneer|stilton|brie|quark|curd|buttermilk|margarine|eggs?|yolks?|tofu)\b/,
    'Dairy and eggs',
  ],
  [
    /\b(?:wine|beer|stout|ale|cider|brandy|rum|vodka|whisky|whiskey|sherry|cognac|tequila|port|sake|marsala|grand marnier|coffee|espresso|tea|cola|soda|water|juice)\b/,
    'Drinks',
  ],
  [
    /\b(?:onions?|shallots?|scallions?|garlic|leeks?|potato(?:e?s)?|potatoe|carrots?|celery|celeriac|tomato(?:e?s)?|peppers?|chill?i(?:es|s)?|jalape[nñ]os?|scotch bonnets?|cucumbers?|courgettes?|zucchini|aubergines?|squash|pumpkin|cabbage|kale|spinach|lettuce|rocket|chard|pak choi|bok choy|broccoli|cauliflower|asparagus|beans?|peas|corn|sweetcorn|mushrooms?|ginger|beetroots?|parsnips?|turnips?|swede|radish(?:es)?|fennel|okra|artichokes?|plantains?|cassava|yams?|avocados?|bean ?sprouts?|bamboo shoots?|lemons?|limes?|oranges?|apples?|bananas?|pears?|peach(?:es)?|plums?|prunes?|cherr(?:y|ies)|grapes?|mango(?:es)?|pineapples?|figs?|dates|apricots?|rhubarb|pomegranates?|(?:\w*berr(?:y|ies))|coconut|melon|papaya|kiwi|fruits?|salad|vegetables?|callaloo|christophene|challots|mooli|daikon|watercress|sauerkraut|kimchi)\b/,
    'Fruit and vegetables',
  ],
];

export const aisleOf = (name: string): Aisle => {
  const lower = name.trim().toLowerCase();
  return AISLE_RULES.find(([pattern]) => pattern.test(lower))?.[1] ?? 'Other';
};
