// The scene schema (PRD "The scene schema (v1)"). Every field is an enum: the only things that
// can cross from the user's question into a painting are choices from these lists.

export const SUBJECTS = [
  "water lilies",
  "Japanese bridge",
  "haystacks",
  "poplars",
  "cathedral facade",
  "river with boats",
  "sea cliffs",
  "poppy field",
  "garden path",
  "train station",
  "foggy bridge over a river",
  "snowy village",
] as const

export const TIMES = ["dawn", "morning", "midday", "afternoon", "golden hour", "dusk", "night"] as const
export const WEATHERS = ["clear", "haze", "fog", "rain", "snow", "wind"] as const
export const SEASONS = ["spring", "summer", "autumn", "winter"] as const
export const PALETTES = ["cool blues and violets", "warm golds", "greens and pinks", "grey and lavender"] as const
export const MOODS = ["calm", "melancholy", "joyful", "restless"] as const
export const FIGURES = ["none", "one distant figure", "a few distant figures"] as const

export type Subject = (typeof SUBJECTS)[number]
export type TimeOfDay = (typeof TIMES)[number]
export type Weather = (typeof WEATHERS)[number]
export type Season = (typeof SEASONS)[number]
export type Palette = (typeof PALETTES)[number]
export type Mood = (typeof MOODS)[number]
export type Figures = (typeof FIGURES)[number]

/**
 * How a motif is drawn. At an Impressionist's distance an object is a few strokes of the right
 * colour in the right shape, so a handful of forms cover the whole list.
 */
export const FORMS = [
  "round", // apple, ball, lantern
  "box", // laptop, book, suitcase
  "tall", // bottle, vase, lamp
  "cup", // cup, bowl, teapot
  "animal", // four legs
  "bird",
  "tree",
  "flower",
  "boat",
  "wheels", // bicycle, cart, pram
  "flat", // rug, map, letter
  "stick", // broom, rake, fishing rod
  "heap", // firewood, a pile of leaves
  "parasol",
  "seat", // chair, bench, table
] as const
export type Form = (typeof FORMS)[number]

export interface MotifInfo {
  form: Form
  /** sRGB hex of the object's local colour, before the light of the scene. */
  color: string
}

// name:form:colour. Everyday objects, animals and plants only: no people, brands, characters,
// logos, weapons or anything that reads as text. Lowercase single concepts, so a model can pick
// one and a reader can find it in the title.
const RAW = `
apple:round:c8362b|orange:round:ef8a1c|lemon:round:f2d33b|pear:round:b8c44a|plum:round:6b3a6e|peach:round:f4a27a|cherry:round:a3182a|melon:round:9fbf5a|pumpkin:round:e27a1f|tomato:round:d9361f
grapes:round:6e3f7a|fig:round:6d4560|apricot:round:f2a24a|pomegranate:round:b02a30|watermelon:round:4f8a3a|onion:round:d9b48a|cabbage:round:8fbf7a|egg:round:f3eadb|bread loaf:heap:c98b4a|croissant:heap:d9a050
cheese wheel:round:f0cf6a|baguette:stick:d6a35a|teapot:cup:3c6e9a|coffee cup:cup:f1ede6|teacup:cup:e9e2f0|wine glass:tall:c9d8e6|water jug:tall:a9c6d9|milk can:tall:c9ccd0|honey jar:cup:e0a12a|jam jar:cup:b0283a
soup bowl:cup:e8dcc8|fruit bowl:cup:c08a4a|cake:heap:f2d9c6|pie:round:d49a52|biscuit tin:box:3f6f9a|picnic basket:box:b98a4e|lunchbox:box:4f7fb0|salt cellar:tall:eef0f2|sugar bowl:cup:f0ece4|butter dish:box:f2e4a0
carrot:stick:ec7a20|radish:round:d23a4a|asparagus:stick:8fb05a|artichoke:round:6f8f5a|mushroom:round:c9a88a|lettuce:round:9bcf6a|leek:stick:a9cf8a|beetroot:round:8a1f40|potato:round:c9a070|garlic:round:efe6d6
cat:animal:d9873a|black cat:animal:3a3550|kitten:animal:e3b07a|dog:animal:a8743f|puppy:animal:d9b48a|sheepdog:animal:e9e2d6|horse:animal:7a4a2a|pony:animal:9a6a4a|donkey:animal:8a8078|cow:animal:e8e2d8
sheep:animal:ece6da|goat:animal:d9d0c0|pig:animal:eab0a8|rabbit:animal:c9b8a8|hare:animal:a88a6a|fox:animal:d9661f|deer:animal:a8724a|hedgehog:animal:8a6a4a|squirrel:animal:b0602a|mouse:animal:9a8f88
badger:animal:6f6a6a|otter:animal:6a4a32|beaver:animal:7a4f30|bear:animal:5a3f2e|tortoise:animal:6f7a4a|frog:animal:6f9a3a|lizard:animal:8aa04a|snail:round:b08a5a|ladybird:round:d4202a|beetle:round:2f5a4a
bee:round:e8b02a|butterfly:bird:f0a03a|dragonfly:bird:3a8ab0|moth:bird:c9b89a|ant:round:5a2a20|spider:round:4a3a3a|duck:bird:7a6a4a|swan:bird:f2eee8|goose:bird:ece8e0|heron:bird:a8b4c0
crow:bird:3a3a52|magpie:bird:2f3550|robin:bird:c8582a|sparrow:bird:9a7a5a|pigeon:bird:9aa0b0|seagull:bird:eef0f2|owl:bird:8a6a4a|parrot:bird:3aa05a|peacock:bird:2a6a8a|hen:bird:b8602a
rooster:bird:c0402a|chick:bird:f2d040|flamingo:bird:f08aa0|kingfisher:bird:2a8ac0|stork:bird:eeeeea|fish:boat:c0c8d0|goldfish:boat:f08a2a|carp:boat:e8902a|trout:boat:9aa8a0|crab:round:d0502a
lobster:boat:c0302a|shell:round:f2dcc8|starfish:round:e8903a|jellyfish:round:d8b8e0|whale:boat:4a5a7a|dolphin:boat:7a8aa0|seal:animal:7a7a80|turtle:animal:5a7a4a|tadpole:round:3a3a40|cricket:round:6a7a3a
rose:flower:d03a5a|tulip:flower:e8402a|sunflower:flower:f2c020|daisy:flower:f6f2e8|lily:flower:f6f0f2|iris:flower:6a4ab0|poppy:flower:e0301f|lavender:flower:9a7ac8|peony:flower:f0a0b8|chrysanthemum:flower:e8b02a
dahlia:flower:c8304a|geranium:flower:e0402f|violet:flower:7a4ab0|daffodil:flower:f2d02a|bluebell:flower:6a7ad0|hydrangea:flower:9ab0e0|wisteria:flower:a88ad8|lilac:flower:c0a0d8|marigold:flower:f09a1a|cornflower:flower:4a6ad0
lotus:flower:f0b0c8|orchid:flower:d890c8|clover:flower:e8c0d0|dandelion:flower:f2d02a|thistle:flower:a070b0|fern:flower:4f8a3a|ivy:flower:3f6f3a|moss:flat:5a7a3a|cactus:tall:4f8a4a|bamboo:stick:8ab04a
oak tree:tree:4f6a2f|lemon tree:tree:5f8a3a|orange tree:tree:4f7a32|apple tree:tree:5a7f35|cherry tree:tree:e8b0c0|olive tree:tree:8a9a6a|palm tree:tree:4f8a4a|pine tree:tree:2f5a3f|birch tree:tree:9ab06a|willow tree:tree:7aa04a
fig tree:tree:4f7a3a|plane tree:tree:6a8a3f|chestnut tree:tree:4f6a2a|bonsai:tree:4f7040|hedge:heap:3f6a32|vine:flower:5a8a3a|wheat sheaf:heap:e0b860|pine cone:round:8a5a3a|acorn:round:9a6a3a|chestnut:round:7a3f20
leaf:flat:9ab04a|autumn leaves:heap:d0702a|feather:stick:e8e2da|nest:heap:9a7a5a|log:stick:7a5a3a|stone:round:a8a49a|pebble:round:b8b2a8|boulder:round:8a8680|seashell:round:f0dcd0|driftwood:stick:b8a890
sandcastle:heap:e0c890|snowman:tall:f2f2f6|icicle:stick:dce8f2|puddle:flat:8aa0c0|rainbow:flat:e8a0a0|kite:flat:e0402a|balloon:round:e8302a|lantern:round:f0b040|candle:tall:f4ecd8|lamp:tall:f0d890
oil lamp:tall:d0a050|chandelier:round:f0d890|mirror:flat:c8d4e0|clock:round:e8dcc0|pocket watch:round:d0b060|hourglass:tall:e0c890|calendar:flat:f2eee6|globe:round:4a7ab0|telescope:stick:a07a40|compass:round:c09a50
map:flat:e8d8b0|letter:flat:f4f0e6|envelope:flat:efe8d8|postcard:flat:f0e6d0|notebook:box:3a5a8a|book:box:8a2a2a|stack of books:heap:7a3a3a|newspaper:flat:e8e4da|pencil:stick:f0c030|paintbrush:stick:a0703a
easel:stick:a0784a|palette:flat:d8b890|inkwell:cup:2f3550|typewriter:box:3a3a48|piano:box:2f2a30|violin:tall:9a4a20|cello:tall:8a3a1a|guitar:tall:b06a2a|accordion:box:a02a2a|harp:tall:c0903a
trumpet:stick:e0b040|flute:stick:d8d0c0|drum:round:c0402a|tambourine:round:d0a060|music box:box:8a5a3a|record player:box:6a4a3a|radio:box:8a6a4a|telephone:box:2f3a4a|laptop:box:b8bcc4|computer:box:c8ccd0
keyboard:flat:d8dade|mouse trap:box:b89a70|camera:box:3a3a44|lightbulb:round:f6e6a0|battery:tall:c0a020|robot:tall:a8b0bc|television:box:4a4a50|calculator:box:5a5a62|headphones:round:3a3f4a|phone:box:3a3f4a
umbrella:parasol:3a4a8a|parasol:parasol:f0e0c0|straw hat:round:e8c870|hat:round:4a4050|bonnet:round:f0e0d0|scarf:flat:c0302a|coat:tall:5a4a3a|boots:box:5a3a2a|slipper:box:c08aa0|glove:flat:e0d0c0
handbag:box:8a3a2a|suitcase:box:a0602a|backpack:box:3f6f4a|basket:box:c09a5a|wicker chair:seat:c9a46a|chair:seat:a0703a|bench:seat:3f6a3a|table:seat:9a6a3a|stool:seat:8a5a3a|hammock:flat:e8dcc0
deckchair:seat:2a5aa0|sofa:seat:8a3a3a|bed:box:e8e0d8|pillow:box:f2ecf0|blanket:flat:c0504a|rug:flat:a0402a|quilt:flat:c87a5a|curtain:tall:c8b0d8|window box:box:a0502a|flowerpot:cup:c0603a
watering can:cup:5a8a6a|wheelbarrow:wheels:6a7a8a|rake:stick:8a6a40|spade:stick:7a5a3a|broom:stick:c0a060|ladder:stick:a07a4a|bucket:cup:9aa4b0|hose:flat:3a8a4a|birdhouse:box:c08a5a|birdcage:round:c0a060
beehive:heap:e0b060|scarecrow:tall:c0a050|haycart:wheels:c09a50|barrel:round:8a5a2a|crate:box:b08a5a|sack:heap:c8b088|rope:flat:c8a878|fishing rod:stick:8a6a40|fishing net:flat:a09a80|anchor:tall:4a5060
rowing boat:boat:a0602a|sailboat:boat:f2ecdc|canoe:boat:b0602a|kayak:boat:e0602a|ferry:boat:e8e4dc|steamboat:boat:3a3f50|paddle:stick:a07040|lighthouse:tall:e8e2d8|buoy:round:e0402a|oar:stick:a07a4a
bicycle:wheels:3f6aa0|tricycle:wheels:c0302a|pram:wheels:3a3f50|carriage:wheels:3a3040|cart:wheels:9a6a3a|tram:box:c8a040|train:box:3a3f52|hot air balloon:round:e0602a|biplane:flat:c0b080|wagon:wheels:a0703a
ball:round:e0402a|hoop:round:c0803a|spinning top:round:d0302a|rocking horse:animal:c0703a|teddy bear:animal:a07040|doll house:box:f0c0c0|toy boat:boat:e0402a|marbles:round:4a8ac0|jigsaw puzzle:flat:7a9ac0|chess set:box:e8e0d0
playing cards:flat:f2eee8|dice:box:f2f0ea|tennis racket:stick:d0c090|croquet mallet:stick:a0703a|football:round:f2f0ea|skates:box:c8ccd4|sled:flat:c0402a|skis:stick:e04030|swing:seat:a0703a|key:stick:d0b050
padlock:box:c0a040|teaspoon:stick:d0d4da|fork:stick:c8ccd2|ladle:stick:c0c4ca|frying pan:round:3a3a44|saucepan:cup:c8ccd2|kettle:cup:c0c8d0|toaster:box:d0d4da|oven mitt:flat:d0402a|tablecloth:flat:f0f0f2
napkin:flat:f2eee8|vase:tall:4a7ab0|jug:tall:e8e0d0|bottle:tall:5a8a5a|wine bottle:tall:4a2a3a|cork:round:c09a6a|bowl of cherries:cup:b01a2a|basket of eggs:box:e8dcc0|sundial:round:c8c0b0|weathervane:stick:4a5a6a
watering trough:box:8a9aa0|wishing well:round:a09a90|fountain:round:c8d0d8|garden gnome:tall:c0402a|tent:heap:e8dcc0|campfire:heap:e8702a|firewood:heap:8a5a3a|haystack:heap:e0b050|windmill:tall:e8e0d0|bell:cup:d0a040
`

export const MOTIFS: Record<string, MotifInfo> = Object.fromEntries(
  RAW.trim()
    .split(/[|\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      const [name, form, hex] = entry.split(":")
      return [name, { form: form as Form, color: `#${hex}` }]
    }),
)

export const MOTIF_NAMES = Object.keys(MOTIFS)

/** "none" means the question had no safe noun, so the painting is subject only (PRD). */
export const NO_MOTIF = "none"

export interface SceneSpec {
  subject: Subject
  motif: string // a key of MOTIFS, or "none"
  time_of_day: TimeOfDay
  weather: Weather
  season: Season
  palette: Palette
  mood: Mood
  figures: Figures
}

export const SPEC_FIELDS = {
  subject: SUBJECTS,
  time_of_day: TIMES,
  weather: WEATHERS,
  season: SEASONS,
  palette: PALETTES,
  mood: MOODS,
  figures: FIGURES,
} as const

/**
 * Layer 4: the allowlist. Anything that is not exactly an object with these keys and these
 * values is rejected, extra keys included. Returns null rather than repairing, so the caller
 * falls back to a random safe scene.
 */
export function validateSpec(value: unknown): SceneSpec | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const v = value as Record<string, unknown>
  const allowed = new Set([...Object.keys(SPEC_FIELDS), "motif"])
  for (const k of Object.keys(v)) if (!allowed.has(k)) return null
  for (const [k, list] of Object.entries(SPEC_FIELDS)) {
    if (typeof v[k] !== "string" || !(list as readonly string[]).includes(v[k] as string)) return null
  }
  if (typeof v.motif !== "string" || (v.motif !== NO_MOTIF && !Object.hasOwn(MOTIFS, v.motif))) return null
  return {
    subject: v.subject as Subject,
    motif: v.motif,
    time_of_day: v.time_of_day as TimeOfDay,
    weather: v.weather as Weather,
    season: v.season as Season,
    palette: v.palette as Palette,
    mood: v.mood as Mood,
    figures: v.figures as Figures,
  }
}

/** A stable key for caching renders of the same scene (PRD: cache by normalized scene spec). */
export function specKey(s: SceneSpec): string {
  return [s.subject, s.motif, s.time_of_day, s.weather, s.season, s.palette, s.mood, s.figures].join("|")
}
