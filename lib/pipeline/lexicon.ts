// The local interpreter's vocabulary: words people ask about, mapped onto the scene's enums.
// This is how "why does my useEffect run twice" ends up with a beetle in a garden. Every value
// on the right is an enum or a motif name, so nothing a visitor types can reach the painter.
import type { Mood, Season, Subject, TimeOfDay, Weather } from "../scene/schema"

/** word → motifs it can become. The interpreter picks one, so the same question varies a little. */
export const MOTIF_WORDS: Record<string, string[]> = {
  // computers and code
  bug: ["beetle", "ladybird"], bugs: ["beetle", "ladybird"], debug: ["beetle"], error: ["beetle", "spider"], crash: ["wheelbarrow"],
  code: ["typewriter", "laptop"], coding: ["typewriter", "laptop"], program: ["typewriter"], programming: ["typewriter", "laptop"], developer: ["laptop"],
  react: ["frog", "dragonfly"], useeffect: ["hourglass", "clock"], hook: ["fishing rod"], hooks: ["fishing rod"], state: ["compass"],
  javascript: ["coffee cup"], java: ["coffee cup"], typescript: ["typewriter"], python: ["lizard"], rust: ["anchor"], go: ["kite"], ruby: ["cherry"],
  css: ["palette"], div: ["window box", "crate"], center: ["compass", "sundial"], centre: ["compass", "sundial"], align: ["ladder"], flexbox: ["crate"],
  html: ["letter"], api: ["telephone"], server: ["beehive"], database: ["barrel", "stack of books"], sql: ["barrel"], cloud: ["hot air balloon"],
  git: ["rope"], merge: ["rope"], branch: ["oak tree"], deploy: ["sailboat"], docker: ["crate"], kubernetes: ["steamboat"], linux: ["seagull"],
  computer: ["computer", "laptop"], laptop: ["laptop"], keyboard: ["keyboard", "piano"], mouse: ["mouse"], wifi: ["lantern"], internet: ["fishing net"], password: ["key", "padlock"],
  ai: ["robot"], chatgpt: ["robot"], robot: ["robot"], phone: ["telephone", "phone"], iphone: ["telephone"], app: ["calculator"], email: ["envelope", "letter"], inbox: ["letter"],
  spreadsheet: ["notebook"], excel: ["notebook"], slack: ["hammock"], zoom: ["telescope"], meeting: ["table", "chair"], website: ["window box"],
  // money and work
  tax: ["wheat sheaf", "haystack"], taxes: ["wheat sheaf", "haystack"], money: ["basket of eggs", "honey jar"], rich: ["honey jar"], budget: ["basket of eggs"], invest: ["beehive"],
  investing: ["beehive"], stock: ["wheat sheaf"], stocks: ["wheat sheaf"], crypto: ["marbles"], bitcoin: ["marbles"], bank: ["barrel"], loan: ["wheelbarrow"], debt: ["sack"],
  rent: ["birdhouse"], mortgage: ["birdhouse"], salary: ["honey jar"], raise: ["hot air balloon"], job: ["suitcase", "lunchbox"], work: ["lunchbox", "wheelbarrow"], boss: ["rooster"],
  interview: ["teacup", "chair"], resume: ["letter"], cv: ["letter"], career: ["ladder"], promotion: ["ladder"], quit: ["sailboat"], startup: ["kite"], business: ["picnic basket"],
  deadline: ["hourglass", "pocket watch"], late: ["pocket watch", "snail"], early: ["rooster"], monday: ["coffee cup"], weekend: ["deckchair", "hammock"], productive: ["beehive"], procrastinate: ["snail", "hammock"],
  // love and people
  love: ["rose", "peony"], crush: ["rose", "tulip"], date: ["rose", "wine glass"], dating: ["rose", "teacup"], boyfriend: ["rose"], girlfriend: ["rose"], husband: ["swan"], wife: ["swan"],
  marry: ["bell", "lily"], marriage: ["bell", "swan"], wedding: ["bell", "lily"], breakup: ["autumn leaves"], divorce: ["autumn leaves"], ex: ["autumn leaves"], text: ["envelope"], kiss: ["cherry"],
  friend: ["bench", "teacup"], friends: ["bench"], lonely: ["heron"], alone: ["heron"], family: ["nest"], mom: ["teapot"], mother: ["teapot"], dad: ["straw hat"], father: ["straw hat"], parents: ["nest"],
  sister: ["daisy"], brother: ["kite"], baby: ["pram"], kids: ["kite", "ball"], birthday: ["cake", "balloon"], party: ["balloon", "lantern"], gift: ["music box"], present: ["music box"],
  // food and drink
  coffee: ["coffee cup"], tea: ["teapot", "teacup"], wine: ["wine bottle", "wine glass"], beer: ["jug"], drink: ["jug"], water: ["water jug"], cook: ["saucepan"], cooking: ["saucepan", "kettle"],
  recipe: ["soup bowl"], dinner: ["soup bowl", "table"], lunch: ["picnic basket"], breakfast: ["egg", "croissant"], egg: ["egg"], eggs: ["basket of eggs"], bread: ["bread loaf", "baguette"],
  pizza: ["cheese wheel"], cheese: ["cheese wheel"], pasta: ["soup bowl"], soup: ["soup bowl"], cake: ["cake"], cookie: ["biscuit tin"], cookies: ["biscuit tin"], chocolate: ["cake"],
  sugar: ["sugar bowl"], salt: ["salt cellar"], fruit: ["fruit bowl"], apple: ["apple"], banana: ["fruit bowl"], lemon: ["lemon"], orange: ["orange"], strawberry: ["cherry"], cherry: ["cherry"],
  vegetables: ["cabbage"], salad: ["lettuce"], vegan: ["artichoke", "carrot"], diet: ["apple", "pear"], hungry: ["bread loaf"], snack: ["croissant"], restaurant: ["table"], burger: ["bread loaf"],
  // health and feelings
  sleep: ["pillow", "bed"], tired: ["pillow", "hammock"], insomnia: ["owl"], dream: ["hot air balloon"], dreams: ["hot air balloon"], nap: ["hammock"], sick: ["teacup"], cold: ["scarf"],
  flu: ["teacup"], headache: ["teacup"], doctor: ["teacup"], gym: ["hare"], exercise: ["hare", "bicycle"], run: ["hare"], running: ["hare"], marathon: ["hare"], walk: ["boots"], hike: ["boots"],
  yoga: ["lotus"], meditate: ["lotus"], meditation: ["lotus"], stress: ["hourglass"], anxiety: ["hourglass", "moth"], anxious: ["moth"], panic: ["moth"], happy: ["sunflower"], sad: ["willow tree"],
  cry: ["willow tree"], angry: ["rooster"], bored: ["spinning top"], fear: ["owl"], afraid: ["owl"], scared: ["owl"], confused: ["compass"], lost: ["compass", "map"], hope: ["lantern"],
  luck: ["clover"], lucky: ["clover"], wish: ["wishing well"], memory: ["postcard"], nostalgia: ["postcard"], grow: ["watering can"], change: ["butterfly"], motivation: ["sunflower"],
  // home and things
  house: ["birdhouse"], home: ["birdhouse", "nest"], apartment: ["birdhouse"], move: ["suitcase", "cart"], moving: ["suitcase", "cart"], clean: ["broom"], cleaning: ["broom", "bucket"],
  laundry: ["basket"], garden: ["watering can", "wheelbarrow"], plant: ["flowerpot"], plants: ["flowerpot", "fern"], flower: ["tulip"], flowers: ["tulip", "peony"], tree: ["oak tree"],
  furniture: ["chair"], chair: ["chair"], sofa: ["sofa"], couch: ["sofa"], bed: ["bed"], lamp: ["lamp"], light: ["lamp", "lantern"], candle: ["candle"], clock: ["clock"], time: ["clock", "hourglass"],
  key: ["key"], keys: ["key"], door: ["key"], lock: ["padlock"], car: ["carriage", "cart"], drive: ["carriage"], driving: ["carriage"], bike: ["bicycle"], bicycle: ["bicycle"], train: ["train"],
  bus: ["tram"], flight: ["hot air balloon", "biplane"], fly: ["kite", "biplane"], plane: ["biplane"], travel: ["suitcase", "hot air balloon"], trip: ["suitcase"], vacation: ["parasol", "deckchair"],
  holiday: ["parasol", "deckchair"], beach: ["parasol", "seashell"], ocean: ["seashell"], boat: ["rowing boat", "sailboat"], sail: ["sailboat"], fish: ["fish", "goldfish"], fishing: ["fishing rod"],
  camping: ["tent", "campfire"], fire: ["campfire"], book: ["book"], books: ["stack of books"], read: ["book"], reading: ["book"], write: ["inkwell", "pencil"], writing: ["inkwell", "notebook"],
  novel: ["book"], poem: ["inkwell"], school: ["stack of books", "pencil"], homework: ["notebook", "pencil"], exam: ["inkwell"], test: ["pencil"], study: ["stack of books"], college: ["stack of books"],
  university: ["stack of books"], math: ["calculator"], maths: ["calculator"], science: ["telescope"], space: ["telescope"], moon: ["telescope"], stars: ["telescope"], planet: ["globe"], world: ["globe"],
  map: ["map"], history: ["pocket watch"], art: ["easel", "paintbrush"], paint: ["paintbrush", "easel"], painting: ["easel"], draw: ["pencil"], photo: ["camera"], photography: ["camera"],
  music: ["violin", "piano"], song: ["violin"], sing: ["robin"], guitar: ["guitar"], piano: ["piano"], dance: ["accordion"], movie: ["lantern"], film: ["camera"], tv: ["television"], game: ["chess set", "dice"],
  games: ["playing cards", "dice"], chess: ["chess set"], football: ["football"], soccer: ["football"], tennis: ["tennis racket"], golf: ["croquet mallet"], sport: ["ball"], win: ["sunflower"],
  clothes: ["scarf", "hat"], dress: ["parasol"], shoes: ["boots"], hat: ["straw hat"], fashion: ["hat"], hair: ["straw hat"], weather: ["weathervane", "umbrella"], rain: ["umbrella"], umbrella: ["umbrella"],
  snow: ["sled", "snowman"], christmas: ["bell", "candle"], halloween: ["pumpkin", "lantern"], easter: ["basket of eggs"], summer: ["parasol"], winter: ["sled"], spring: ["tulip"], autumn: ["autumn leaves"], fall: ["autumn leaves"],
  // animals by name
  cat: ["cat"], cats: ["cat", "kitten"], kitten: ["kitten"], dog: ["dog"], dogs: ["dog", "puppy"], puppy: ["puppy"], horse: ["horse"], cow: ["cow"], sheep: ["sheep"], goat: ["goat"], pig: ["pig"],
  rabbit: ["rabbit"], bunny: ["rabbit"], fox: ["fox"], deer: ["deer"], bird: ["robin", "sparrow"], birds: ["sparrow", "magpie"], duck: ["duck"], swan: ["swan"], frog: ["frog"], bee: ["bee"],
  butterfly: ["butterfly"], owl: ["owl"], chicken: ["hen"], hen: ["hen"], turtle: ["tortoise"], snail: ["snail"], spider: ["spider"], bear: ["bear"], penguin: ["seagull"],
  whale: ["whale"], dolphin: ["dolphin"], crab: ["crab"], squirrel: ["squirrel"], hedgehog: ["hedgehog"], parrot: ["parrot"], goldfish: ["goldfish"], pet: ["cat", "dog"], pets: ["cat", "dog"],
}

// Words with no thing in them but a clear scene: they pick the subject.
export const SUBJECT_WORDS: Record<string, Subject> = {
  pond: "water lilies", lily: "water lilies", lilies: "water lilies", frog: "water lilies", fish: "water lilies", calm: "water lilies", peace: "water lilies", meditate: "water lilies", relax: "water lilies",
  japan: "Japanese bridge", japanese: "Japanese bridge", bridge: "Japanese bridge", zen: "Japanese bridge", garden: "garden path",
  tax: "haystacks", taxes: "haystacks", money: "haystacks", farm: "haystacks", harvest: "haystacks", hay: "haystacks", budget: "haystacks", salary: "haystacks", work: "haystacks", invest: "haystacks",
  tree: "poplars", trees: "poplars", forest: "poplars", tall: "poplars", grow: "poplars", career: "poplars", ladder: "poplars", queue: "poplars", line: "poplars", list: "poplars",
  church: "cathedral facade", god: "cathedral facade", religion: "cathedral facade", pray: "cathedral facade", meaning: "cathedral facade", life: "cathedral facade", purpose: "cathedral facade", architecture: "cathedral facade", build: "cathedral facade",
  boat: "river with boats", sail: "river with boats", river: "river with boats", weekend: "river with boats", vacation: "river with boats", holiday: "river with boats", deploy: "river with boats", ship: "river with boats", shipping: "river with boats",
  sea: "sea cliffs", ocean: "sea cliffs", beach: "sea cliffs", cliff: "sea cliffs", wave: "sea cliffs", waves: "sea cliffs", fear: "sea cliffs", risk: "sea cliffs", jump: "sea cliffs", quit: "sea cliffs",
  flower: "poppy field", flowers: "poppy field", poppy: "poppy field", summer: "poppy field", love: "poppy field", date: "poppy field", happy: "poppy field", picnic: "poppy field",
  path: "garden path", way: "garden path", choose: "garden path", decision: "garden path", should: "garden path", plant: "garden path", plants: "garden path", home: "garden path", house: "garden path",
  train: "train station", commute: "train station", travel: "train station", trip: "train station", busy: "train station", rush: "train station", deadline: "train station", late: "train station", city: "train station", job: "train station",
  fog: "foggy bridge over a river", london: "foggy bridge over a river", confused: "foggy bridge over a river", lost: "foggy bridge over a river", unclear: "foggy bridge over a river", future: "foggy bridge over a river", why: "foggy bridge over a river", bug: "foggy bridge over a river",
  snow: "snowy village", winter: "snowy village", christmas: "snowy village", cold: "snowy village", december: "snowy village", lonely: "snowy village", quiet: "snowy village", sleep: "snowy village",
}

export const MOOD_WORDS: Record<string, Mood> = {
  sad: "melancholy", lonely: "melancholy", alone: "melancholy", miss: "melancholy", cry: "melancholy", crying: "melancholy", grief: "melancholy", breakup: "melancholy", ex: "melancholy",
  divorce: "melancholy", tired: "melancholy", old: "melancholy", lost: "melancholy", regret: "melancholy", sorry: "melancholy", rain: "melancholy", goodbye: "melancholy", depressed: "melancholy",
  happy: "joyful", love: "joyful", party: "joyful", birthday: "joyful", celebrate: "joyful", wedding: "joyful", win: "joyful", fun: "joyful", excited: "joyful", vacation: "joyful", holiday: "joyful",
  summer: "joyful", friends: "joyful", dance: "joyful", beautiful: "joyful", best: "joyful", thanks: "joyful", thank: "joyful", yay: "joyful", lol: "joyful", haha: "joyful",
  bug: "restless", error: "restless", fix: "restless", broken: "restless", crash: "restless", why: "restless", deadline: "restless", urgent: "restless", stress: "restless", anxiety: "restless",
  anxious: "restless", angry: "restless", late: "restless", help: "restless", hurry: "restless", fast: "restless", quick: "restless", asap: "restless", wrong: "restless", fail: "restless", failing: "restless",
  calm: "calm", relax: "calm", peace: "calm", sleep: "calm", meditate: "calm", quiet: "calm", slow: "calm", tea: "calm", read: "calm", garden: "calm", breathe: "calm", rest: "calm",
}

export const TIME_WORDS: Record<string, TimeOfDay> = {
  dawn: "dawn", sunrise: "dawn", early: "dawn", morning: "morning", breakfast: "morning", coffee: "morning", monday: "morning", noon: "midday", lunch: "midday", midday: "midday",
  afternoon: "afternoon", tea: "afternoon", sunset: "golden hour", golden: "golden hour", evening: "dusk", dusk: "dusk", dinner: "dusk", tonight: "night", night: "night",
  midnight: "night", sleep: "night", insomnia: "night", dream: "night", moon: "night", stars: "night", late: "dusk",
}

export const WEATHER_WORDS: Record<string, Weather> = {
  rain: "rain", raining: "rain", rainy: "rain", cry: "rain", snow: "snow", snowing: "snow", christmas: "snow", fog: "fog", foggy: "fog", confused: "fog", unclear: "fog",
  wind: "wind", windy: "wind", storm: "wind", restless: "wind", chaos: "wind", busy: "wind", haze: "haze", hazy: "haze", hot: "haze", heat: "haze", sunny: "clear", sun: "clear",
}

export const SEASON_WORDS: Record<string, Season> = {
  spring: "spring", april: "spring", may: "spring", easter: "spring", summer: "summer", june: "summer", july: "summer", august: "summer", beach: "summer",
  autumn: "autumn", fall: "autumn", october: "autumn", halloween: "autumn", september: "autumn", november: "autumn", thanksgiving: "autumn",
  winter: "winter", december: "winter", january: "winter", february: "winter", christmas: "winter", snow: "winter", cold: "winter",
}

/** Lowercase word tokens with a little stemming, plus the original forms. */
export function tokens(text: string): string[] {
  const words = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
  const out: string[] = []
  for (const w of words) {
    out.push(w)
    if (w.length > 4 && w.endsWith("ing")) out.push(w.slice(0, -3))
    if (w.length > 3 && w.endsWith("ed")) out.push(w.slice(0, -2))
    if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) out.push(w.slice(0, -1))
  }
  return out
}
