// Crisp 16-bit style pixel-art sprite atlas cached onto offscreen canvases.
// Every character code maps to a rich palette color; '.' or ' ' is transparent.

export type SpriteKey =
  | 'player_idle_0'
  | 'player_idle_1'
  | 'player_blink'
  | 'player_run_0'
  | 'player_run_1'
  | 'player_jump'
  | 'player_fall'
  | 'player_spray'
  | 'sprout_0'
  | 'sprout_1'
  | 'carrot'
  | 'lettuce'
  | 'tomato'
  | 'pumpkin'
  | 'radish'
  | 'golden_carrot'
  | 'rabbit_hop_0'
  | 'rabbit_hop_1'
  | 'rabbit_munch_0'
  | 'rabbit_munch_1'
  | 'rabbit_scared'
  | 'snail_crawl_0'
  | 'snail_crawl_1'
  | 'snail_munch_0'
  | 'snail_munch_1'
  | 'snail_scared'
  | 'deer_walk_0'
  | 'deer_walk_1'
  | 'deer_jump'
  | 'deer_munch_0'
  | 'deer_munch_1'
  | 'deer_scared'
  | 'donkey_walk_0'
  | 'donkey_walk_1'
  | 'donkey_munch_0'
  | 'donkey_munch_1'
  | 'donkey_annoyed'
  | 'donkey_scared'
  | 'mole_mound_0'
  | 'mole_mound_1'
  | 'mole_peek_0'
  | 'mole_peek_1'
  | 'mole_scared'
  | 'hedgehog_walk_0'
  | 'hedgehog_walk_1'
  | 'hedgehog_curled'
  | 'hedgehog_scared'
  | 'crow_fly_0'
  | 'crow_fly_1'
  | 'crow_peck_0'
  | 'crow_peck_1'
  | 'crow_scared'
  | 'boar_walk_0'
  | 'boar_walk_1'
  | 'boar_charge_0'
  | 'boar_charge_1'
  | 'boar_scared'
  | 'powerup_scarecrow'
  | 'powerup_boots'
  | 'powerup_megacan'
  | 'scarecrow_placed_0'
  | 'scarecrow_placed_1'
  | 'emote_bang'
  | 'emote_heart'
  | 'emote_anger'
  | 'emote_sweat';

const PALETTE: Record<string, string> = {
  // Outlines & darks
  k: '#261b18', // warm dark outline
  d: '#46332c', // dark brown
  // Skin & blush
  s: '#ffd1a9', // warm skin
  S: '#f2b082', // skin shadow
  p: '#ff8da1', // rosy cheek / pink nose
  P: '#e05375', // deep pink / radish
  // Straw hat & golds
  y: '#f7d560', // bright straw / gold
  Y: '#d9a432', // straw shadow / gold shade
  u: '#fff5b8', // bright gold highlight
  // Greens
  g: '#5ec94f', // bright leaf green
  G: '#328a38', // mid/dark leaf green
  e: '#1f5e2c', // deep forest green
  l: '#a4eb6e', // light lime highlight
  // Blues (overalls & watering can)
  b: '#4b8fe2', // overalls blue
  B: '#2e5da8', // overalls shadow
  c: '#6bd4ff', // watering can / cyan water
  C: '#3498db', // water mid
  // Reds & oranges (boots, carrot, tomato, pumpkin)
  r: '#e8483c', // bright red
  R: '#a82323', // dark red
  o: '#ff8826', // bright orange
  O: '#d45a13', // deep orange
  // Whites & creams
  w: '#fffcf2', // warm white
  W: '#e2dac8', // light cream/grey shadow
  // Browns (deer, shell, dirt, mole)
  m: '#c47e45', // warm deer brown
  M: '#8f5228', // deep brown
  t: '#e6b17a', // tan / fawn light
  T: '#694028', // dark soil / mole
  // Greys (donkey, rabbit)
  a: '#9aa4b2', // donkey light grey
  A: '#6b7485', // donkey dark grey
  z: '#444b59', // mane / hooves
  // Snail body
  v: '#f0df9e', // snail cream body
  V: '#c9b36b', // snail shadow
  // Crow feathers & Boar accents
  n: '#333b54', // midnight crow blue-black
  N: '#556282', // crow feather sheen
  h: '#7a4834', // boar warm chestnut brown
  H: '#4f2b1f', // boar dark brown
  f: '#f2b8a2', // boar snout pink-peach
};

const SPRITES: Record<SpriteKey, string[]> = {
  // =========================================================================
  // GARDENER (16x18) - Cute straw hat, blue overalls, red boots, rosy cheeks
  // =========================================================================
  player_idle_0: [
    '.....kkkkkk.....',
    '....kyyyyyyk....',
    '...kyyyuuYYyk...',
    '..kggggggggggk..',
    '.kyyyyyyyyyyyyk.',
    '..kkkkkkkkkkkk..',
    '....kssssssk....',
    '...kskssskssk...',
    '...kspssspssk...',
    '....kssssssk....',
    '...krrbbbbRRk...',
    '..kskbbbbbbksk..',
    '..kskbybbbyksk..',
    '...kkbbbbbbkk...',
    '....kbbkkbbk....',
    '....krrkkrrk....',
    '....kRRkkRRk....',
    '....kkkkkkkk....',
  ],
  player_idle_1: [
    '................',
    '.....kkkkkk.....',
    '....kyyyyyyk....',
    '...kyyyuuYYyk...',
    '..kggggggggggk..',
    '.kyyyyyyyyyyyyk.',
    '..kkkkkkkkkkkk..',
    '....kssssssk....',
    '...kskssskssk...',
    '...kspssspssk...',
    '....kssssssk....',
    '...krrbbbbRRk...',
    '..kskbbbbbbksk..',
    '..kskbybbbyksk..',
    '...kkbbbbbbkk...',
    '....kbbkkbbk....',
    '....krrkkrrk....',
    '....kkkkkkkk....',
  ],
  player_blink: [
    '.....kkkkkk.....',
    '....kyyyyyyk....',
    '...kyyyuuYYyk...',
    '..kggggggggggk..',
    '.kyyyyyyyyyyyyk.',
    '..kkkkkkkkkkkk..',
    '....kssssssk....',
    '...kssssssssk...',
    '...kpkssskpsk...',
    '....kssssssk....',
    '...krrbbbbRRk...',
    '..kskbbbbbbksk..',
    '..kskbybbbyksk..',
    '...kkbbbbbbkk...',
    '....kbbkkbbk....',
    '....krrkkrrk....',
    '....kRRkkRRk....',
    '....kkkkkkkk....',
  ],
  player_run_0: [
    '.....kkkkkk.....',
    '....kyyyyyyk....',
    '...kyyyuuYYyk...',
    '..kggggggggggk..',
    '.kyyyyyyyyyyyyk.',
    '..kkkkkkkkkkkk..',
    '....kssssssk....',
    '...kssskssskk...',
    '...ksspssspsk...',
    '....kssssssk....',
    '...krrbbbbRRk...',
    '..kskbbbbbbkk...',
    '...kkbybbbyksk..',
    '....kbbbbbbkk...',
    '...kbbk..kbbk...',
    '..krrk....krrk..',
    '..kRRk....kRRk..',
    '..kkkk....kkkk..',
  ],
  player_run_1: [
    '................',
    '.....kkkkkk.....',
    '....kyyyyyyk....',
    '...kyyyuuYYyk...',
    '..kggggggggggk..',
    '.kyyyyyyyyyyyyk.',
    '..kkkkkkkkkkkk..',
    '....kssssssk....',
    '...kssskssskk...',
    '...ksspssspsk...',
    '....kssssssk....',
    '...krrbbbbRRk...',
    '...kkbbbbbbksk..',
    '..kskbybbbykk...',
    '....kbbbbbbk....',
    '.....kbbkbbk....',
    '....krrk.krrk...',
    '....kkkk.kkkk...',
  ],
  player_jump: [
    '.....kkkkkk.....',
    '....kyyyyyyk....',
    '..kggggggggggk..',
    '.kyyyyyyyyyyyyk.',
    '..kkkkkkkkkkkk..',
    '....kssssssk....',
    '...kssskssskk...',
    '...ksspssspsk...',
    '..kksssssssskk..',
    '.kskrrbbbbRRksk.',
    '..kkbbbbbbbbkk..',
    '....kbybbbyk....',
    '...kbbbbbbbbk...',
    '..krrk....krrk..',
    '..kRRk....kRRk..',
    '..kkkk....kkkk..',
    '................',
    '................',
  ],
  player_fall: [
    '.....kkkkkk.....',
    '...kyyyyyyyyk...',
    '..kggggggggggk..',
    '.kyyyyyyyyyyyyk.',
    '..kkkkkkkkkkkk..',
    '................',
    '....kssssssk....',
    '...kskssskssk...',
    '...kspssspssk...',
    '.kk.kssssssk.kk.',
    'ksk.krrbbRRk.ksk',
    '.kk.kbbbbbbk.kk.',
    '....kbybbbyk....',
    '....kbbbbbbk....',
    '...kbbk..kbbk...',
    '...krrk..krrk...',
    '...kkkk..kkkk...',
    '................',
  ],
  player_spray: [
    '....kkkkkk......',
    '...kyyyyyyk.....',
    '..kyyyuuYYyk....',
    '.kggggggggggk...',
    'kyyyyyyyyyyyyk..',
    '.kkkkkkkkkkkk...',
    '...kssssssk.....',
    '..kssskssskk....',
    '..ksspssspsk....',
    '...kssssssk..kk.',
    '..krrbbbbRRk.kck',
    '.kskbbbbbbkkkkck',
    '..kkbybbbykccck.',
    '...kbbbbbbkCCck.',
    '...kbbkkbbkkkk..',
    '...krrkkrrk.....',
    '...kRRkkRRk.....',
    '...kkkkkkkk.....',
  ],

  // =========================================================================
  // VEGGIES (14x14)
  // =========================================================================
  sprout_0: [
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '.....kk.kk....',
    '....kglkglk...',
    '.....kGGgk....',
    '......kGk.....',
    '....kkTTTk....',
    '...kTTTTTTk...',
  ],
  sprout_1: [
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '....kkk.kkk...',
    '...kllgkgglk..',
    '...kggGkGggk..',
    '....kkGGGkk...',
    '......kGk.....',
    '.....kGGgk....',
    '.....kkGkk....',
    '...kkTTTTTkk..',
    '..kTTTTTTTTTk.',
  ],
  carrot: [
    '.....kk.kk....',
    '....kglkglk...',
    '...kggGkGggk..',
    '....kkGGGkk...',
    '....kkoookk...',
    '...kooooOOok..',
    '...koouooOok..',
    '....kooooOk...',
    '....kooOOok...',
    '.....koOOk....',
    '.....koOOk....',
    '......kOk.....',
    '......kOk.....',
    '.......k......',
  ],
  lettuce: [
    '..............',
    '....kkkkkk....',
    '..kkllllllkk..',
    '.kllggggggllk.',
    '.klggllllgglk.',
    'kggglgggglgggk',
    'kgGGggggggGGgk',
    'kgGggllllggGgk',
    'kGGggggggggGGk',
    '.kGGgGGGGgGGk.',
    '.kGGGeeeeGGGk.',
    '..kkGGGGGGkk..',
    '....kkkkkk....',
    '..............',
  ],
  tomato: [
    '......kk......',
    '....kkGGkk....',
    '...kggGGggk...',
    '..kkGrrrrGkk..',
    '.krwrrrrrrrRk.',
    '.kwwrrrrrrrRk.',
    'krrrrrrrrrrrRk',
    'krrrrrrrrrrrRk',
    'krrrrrrrrrrRRk',
    'krrrrrrrrrrRRk',
    '.krRRRRRRRRRk.',
    '.kkRRRRRRRRkk.',
    '...kkkkkkkk...',
    '..............',
  ],
  pumpkin: [
    '......kkk.....',
    '.....kGGgk....',
    '....kkGkk.....',
    '..kkOOooOOkk..',
    '.kOOoouuooOOk.',
    'kOoooOuuOoooOk',
    'kOoooOyyOoooOk',
    'kOoooOyyOoooOk',
    'kOoooOyyOoooOk',
    'kOOooOyyOooOOk',
    'kOOOoOOOOoOOOk',
    '.kOOOOOOOOOOk.',
    '..kkOOOOOOkk..',
    '....kkkkkk....',
  ],
  radish: [
    '....kk..kk....',
    '...kglkkglk...',
    '...kggGGggk...',
    '....kkGGkk....',
    '....kkPPkk....',
    '...kPppPPPk...',
    '..kPpwppPPPk..',
    '..kPppppPPPk..',
    '..kPPPppPPPk..',
    '...kPPwwPPk...',
    '....kwwwwk....',
    '.....kwwk.....',
    '......kk......',
    '..............',
  ],
  golden_carrot: [
    '....u.kk.kk.u.',
    '....kglkglk...',
    '...kggGkGggk..',
    '....kkGGGkk...',
    '....kkyyykk...',
    '...kyuuuyYYk..',
    '...kyuuuyyYk..',
    '..u.kyyyyYk...',
    '....kyyYYyk.u.',
    '.....kyYYk....',
    '.....kyYYk....',
    '......kYk.....',
    '......kYk.....',
    '.......k......',
  ],

  // =========================================================================
  // RABBIT "Hoppel" (16x16) - Cute white/cream bunny with bouncy ears!
  // =========================================================================
  rabbit_hop_0: [
    '....kk..kk......',
    '...kwkk.kwk.....',
    '...kwpk.kwpk....',
    '...kwpk.kwpk....',
    '....kwkkkwk.....',
    '....kwwwwwwk....',
    '...kwwwwkwwwk...',
    '...kwwwpkwwpk...',
    '..kkwwwwwwwwk...',
    '.kwwkwwwwWWwk...',
    'kwwwkwwwwWWwk...',
    '.kwwkwwwWWWwk...',
    '..kkkwwWWWWk....',
    '...kWWk..kWWk...',
    '...kkkk..kkkk...',
    '................',
  ],
  rabbit_hop_1: [
    '......kk..kk....',
    '.....kwk.kwk....',
    '....kwpk.kwpk...',
    '....kwpk.kwpk...',
    '.....kwkkkwk....',
    '.....kwwwwwwk...',
    '....kwwwwkwwwk..',
    '....kwwwpkwwpk..',
    '..kkwwwwwwwwk...',
    '.kwwkwwwwWWwk...',
    '.kwwkwwwWWWk....',
    '..kkwwwWWk......',
    '..kWWk...kWWk...',
    '.kWWk.....kWWk..',
    '.kkkk.....kkkk..',
    '................',
  ],
  rabbit_munch_0: [
    '....kk..kk......',
    '...kwkk.kwk.....',
    '...kwpk.kwpk....',
    '....kwkkkwk.....',
    '....kwwwwwwk....',
    '...kwwwwwwwwk...',
    '...kwwwkwkwwk...',
    '...kwwppwppwk...',
    '..kkwwwwpwwwk...',
    '.kwwkwwwwWWwk...',
    'kwwwkwwwwWWwk...',
    '.kwwkwwwWWWwk...',
    '..kkkwwWWWWk....',
    '...kWWk..kWWk...',
    '...kkkk..kkkk...',
    '................',
  ],
  rabbit_munch_1: [
    '.....kk..kk.....',
    '....kwk..kwk....',
    '...kwpk..kwpk...',
    '....kwkkkwk.....',
    '....kwwwwwwk....',
    '...kwwwwkwwwk...',
    '...kwwppwwppk...',
    '...kwwwkpkwwk...',
    '..kkwwwwwwwwk...',
    '.kwwkwwwwWWwk...',
    'kwwwkwwwwWWwk...',
    '.kwwkwwwWWWwk...',
    '..kkkwwWWWWk....',
    '...kWWk..kWWk...',
    '...kkkk..kkkk...',
    '................',
  ],
  rabbit_scared: [
    '....kk....kk....',
    '...kwk....kwk...',
    '...kwpk..kwpk...',
    '...kwpk..kwpk...',
    '...kwpk..kwpk...',
    '....kwkkkkwk....',
    '...kwwwwwwwwk...',
    '...kwWWkWWwwk...',
    '...kwwkwkwwwk...',
    '...kwwwpwwwwk...',
    '..kkwwkpkwwwk...',
    '.kwwkwwwwWWwk...',
    '..kkkwwwWWkk....',
    '..kWWk...kWWk...',
    '..kkkk...kkkk...',
    '................',
  ],

  // =========================================================================
  // SNAIL "Schleimi" (16x13) - Adorable spiral shell & wiggly eyestalks
  // =========================================================================
  snail_crawl_0: [
    '..........kk.kk.',
    '.........kwkkwk.',
    '...kkkkk..kvkvk.',
    '..kmmmmmk..kvk..',
    '.kmttttmmk.kvk..',
    'kmtmmmmmtmkvvvk.',
    'kmtmMMMmtmkvkvk.',
    'kmtmMtmMtmvvpvk.',
    'kmmtmmmmmmvvvvk.',
    '.kmmmmmmvvvvvvk.',
    '.kVVVVVVVVVVVvk.',
    'kVVVVVVVVVVVVk..',
    '.kkkkkkkkkkkk...',
  ],
  snail_crawl_1: [
    '...........kk.kk',
    '..........kwkkwk',
    '...kkkkk...kvkvk',
    '..kmmmmmk...kvk.',
    '.kmttttmmk..kvk.',
    'kmtmmmmmtmkvvvk.',
    'kmtmMMMmtmkvkvk.',
    'kmtmMtmMtmvvpvk.',
    'kmmtmmmmmmvvvvk.',
    '.kmmmmmmvvvvvvk.',
    '..kVVVVVVVVVVvk.',
    '.kVVVVVVVVVVVk..',
    '..kkkkkkkkkkk...',
  ],
  snail_munch_0: [
    '..........kk.kk.',
    '.........kwkkwk.',
    '...kkkkk..kvkvk.',
    '..kmmmmmk..kvk..',
    '.kmttttmmk.kvk..',
    'kmtmmmmmtmkvvvk.',
    'kmtmMMMmtmkvvvk.',
    'kmtmMtmMtmvppvk.',
    'kmmtmmmmmmvkPvk.',
    '.kmmmmmmvvvvvvk.',
    '.kVVVVVVVVVVVvk.',
    'kVVVVVVVVVVVVk..',
    '.kkkkkkkkkkkk...',
  ],
  snail_munch_1: [
    '.........kk.kk..',
    '........kwkkwk..',
    '...kkkkk.kvkvk..',
    '..kmmmmmk.kvk...',
    '.kmttttmmkkvk...',
    'kmtmmmmmtmkvvvk.',
    'kmtmMMMmtmkvvvk.',
    'kmtmMtmMtmvppvk.',
    'kmmtmmmmmmvvvvk.',
    '.kmmmmmmvvvvvvk.',
    '.kVVVVVVVVVVVvk.',
    'kVVVVVVVVVVVVk..',
    '.kkkkkkkkkkkk...',
  ],
  snail_scared: [
    '................',
    '....kkkkkk......',
    '..kkmmmmmmkk....',
    '.kmttttttttmk...',
    'kmtmmmmmmmmtmk..',
    'kmtmMMMMMMmtmk..',
    'kmtmMttttMmtmk..',
    'kmtmMtMMtMmtmk..',
    'kmtmMttttMmtmk..',
    'kmmtmMMMMmtmmk..',
    '.kmmttttttmmk...',
    '..kkmmmmmmkk....',
    '....kkkkkk......',
  ],

  // =========================================================================
  // DEER "Flitzi" (20x20) - Warm fawn with white back spots & big eyes!
  // =========================================================================
  deer_walk_0: [
    '...........kk...kk..',
    '..........kmpk.kmpk.',
    '...........kmmkmmk..',
    '...........kmmmmmmk.',
    '..........kmmmmkwmk.',
    '..........kmmmpkmmk.',
    '..........kmmmmmmkk.',
    '..........kmmttttk..',
    '....kkkkkkmmtttk....',
    '..kkmmwmmwmmtttk....',
    '.kwkmmmmwmmmmtk.....',
    '.kwkmmmmmmmmmmk.....',
    '..kkmmttttttmmk.....',
    '...kmmkttttkmmk.....',
    '...kmmk....kmmk.....',
    '...kmmk....kmmk.....',
    '...kmmk....kmmk.....',
    '..kmmk......kmmk....',
    '..kzzk......kzzk....',
    '..kkkk......kkkk....',
  ],
  deer_walk_1: [
    '...........kk...kk..',
    '..........kmpk.kmpk.',
    '...........kmmkmmk..',
    '...........kmmmmmmk.',
    '..........kmmmmkwmk.',
    '..........kmmmpkmmk.',
    '..........kmmmmmmkk.',
    '..........kmmttttk..',
    '....kkkkkkmmtttk....',
    '..kkmmwmmwmmtttk....',
    '.kwkmmmmwmmmmtk.....',
    '.kwkmmmmmmmmmmk.....',
    '..kkmmttttttmmk.....',
    '...kmmkttttkmmk.....',
    '....kmmk..kmmk......',
    '....kmmk..kmmk......',
    '.....kmmkkmmk.......',
    '....kmmk..kmmk......',
    '....kzzk..kzzk......',
    '....kkkk..kkkk......',
  ],
  deer_jump: [
    '............kk...kk.',
    '...........kmpk.kmpk',
    '............kmmkmmk.',
    '............kmmmmmmk',
    '...........kmmmmkwmk',
    '...........kmmmpkmmk',
    '...........kmmmmmmkk',
    '...........kmmttttk.',
    '.....kkkkkkmmtttk...',
    '...kkmmwmmwmmtttk...',
    '..kwkmmmmwmmmmtk....',
    '..kwkmmmmmmmmmmk....',
    '...kkmmttttttmmk....',
    '..kmmk..tttt..kmmk..',
    '.kmmk..........kmmk.',
    'kzzk............kzzk',
    'kkkk............kkkk',
    '....................',
    '....................',
    '....................',
  ],
  deer_munch_0: [
    '....................',
    '....................',
    '....................',
    '....kkkkkkk.........',
    '..kkmmwmmwmkk.......',
    '.kwkmmmmwmmmmkk.kk..',
    '.kwkmmmmmmmmmmkkmpk.',
    '..kkmmttttttmmmmmmk.',
    '...kmmkttttkmmmmmmk.',
    '...kmmk....kmmmkwmk.',
    '...kmmk.....kmmppmk.',
    '...kmmk.....kmmmmkk.',
    '...kmmk......ktttk..',
    '...kmmk.......kkk...',
    '...kmmk.............',
    '...kmmk....kmmk.....',
    '...kmmk....kmmk.....',
    '...kzzk....kzzk.....',
    '...kkkk....kkkk.....',
    '....................',
  ],
  deer_munch_1: [
    '....................',
    '....................',
    '....................',
    '....kkkkkkk.........',
    '..kkmmwmmwmkk.......',
    '.kwkmmmmwmmmmkk.kk..',
    '.kwkmmmmmmmmmmkkmpk.',
    '..kkmmttttttmmmmmmk.',
    '...kmmkttttkmmmmmmk.',
    '...kmmk....kmmmkwmk.',
    '...kmmk.....kmmppmk.',
    '...kmmk.....kmmkPkk.',
    '...kmmk......ktttk..',
    '...kmmk.......kkk...',
    '...kmmk.............',
    '...kmmk....kmmk.....',
    '...kmmk....kmmk.....',
    '...kzzk....kzzk.....',
    '...kkkk....kkkk.....',
    '....................',
  ],
  deer_scared: [
    '.........kk.....kk..',
    '........kmpk...kmpk.',
    '.........kmmk.kmmk..',
    '..........kmmmmmmk..',
    '..........kmwkkwmk..',
    '..........kmwkkwmk..',
    '..........kmmppmmk..',
    '..........kmmkpkkk..',
    '....kkkkkkmmtttk....',
    '..kkmmwmmwmmtttk....',
    '.kwkmmmmwmmmmtk.....',
    '.kwkmmmmmmmmmmk.....',
    '..kkmmttttttmmk.....',
    '.kmmk...tttt..kmmk..',
    'kmmk...........kmmk.',
    'kzzk...........kzzk.',
    'kkkk...........kkkk.',
    '....................',
    '....................',
    '....................',
  ],

  // =========================================================================
  // DONKEY "Brummi" (22x20) - Goofy big ears, spiky mane, stubborn cute grin!
  // =========================================================================
  donkey_walk_0: [
    '...........kk....kk...',
    '..........kapk..kapk..',
    '..........kapk..kapk..',
    '..........kaak..kaak..',
    '.........kzzkaakkaak..',
    '........kzzkaaaaaaaak.',
    '.......kzzkaaaaakaawk.',
    '.......kzzkaaaapkawwk.',
    '...kkkkkzzkaaaaawwwwk.',
    '..kaaaaaaakaaaawwkwwk.',
    '.kaaaaaaaaaaaaawwwwkk.',
    'kzkkaaaaaaaaaaaakkkk..',
    'kzkkaaaaAAAAaaaaak....',
    '.kkkaaaaAAAAaaaaak....',
    '...kaakAAAAAAakaak....',
    '...kaak......kaak.....',
    '...kaak......kaak.....',
    '...kAAk......kAAk.....',
    '...kzzk......kzzk.....',
    '...kkkk......kkkk.....',
  ],
  donkey_walk_1: [
    '............kk....kk..',
    '...........kapk..kapk.',
    '...........kapk..kapk.',
    '...........kaak..kaak.',
    '.........kzzkaakkaak..',
    '........kzzkaaaaaaaak.',
    '.......kzzkaaaaakaawk.',
    '.......kzzkaaaapkawwk.',
    '...kkkkkzzkaaaaawwwwk.',
    '..kaaaaaaakaaaawwkwwk.',
    '.kaaaaaaaaaaaaawwwwkk.',
    'kzkkaaaaaaaaaaaakkkk..',
    'kzkkaaaaAAAAaaaaak....',
    '.kkkaaaaAAAAaaaaak....',
    '....kaakAAAAakaak.....',
    '....kaak....kaak......',
    '.....kaak..kaak.......',
    '....kAAk....kAAk......',
    '....kzzk....kzzk......',
    '....kkkk....kkkk......',
  ],
  donkey_munch_0: [
    '...........kk....kk...',
    '..........kapk..kapk..',
    '..........kaak..kaak..',
    '.........kzzkaakkaak..',
    '........kzzkaaaaaaaak.',
    '.......kzzkaaaaakaaak.',
    '.......kzzkaaaappawwk.',
    '...kkkkkzzkaaaaawwwwk.',
    '..kaaaaaaakaaaawwPwwk.',
    '.kaaaaaaaaaaaaawwkwwk.',
    'kzkkaaaaaaaaaaaakkkk..',
    'kzkkaaaaAAAAaaaaak....',
    '.kkkaaaaAAAAaaaaak....',
    '...kaakAAAAAAakaak....',
    '...kaak......kaak.....',
    '...kaak......kaak.....',
    '...kAAk......kAAk.....',
    '...kzzk......kzzk.....',
    '...kkkk......kkkk.....',
    '......................',
  ],
  donkey_munch_1: [
    '..........kk.....kk...',
    '.........kapk...kapk..',
    '..........kaak..kaak..',
    '.........kzzkaakkaak..',
    '........kzzkaaaaaaaak.',
    '.......kzzkaaaaakaaak.',
    '.......kzzkaaaappawwk.',
    '...kkkkkzzkaaaaawwwwk.',
    '..kaaaaaaakaaaawwwwkk.',
    '.kaaaaaaaaaaaaawwkwwk.',
    'kzkkaaaaaaaaaaaakkkk..',
    'kzkkaaaaAAAAaaaaak....',
    '.kkkaaaaAAAAaaaaak....',
    '...kaakAAAAAAakaak....',
    '...kaak......kaak.....',
    '...kaak......kaak.....',
    '...kAAk......kAAk.....',
    '...kzzk......kzzk.....',
    '...kkkk......kkkk.....',
    '......................',
  ],
  donkey_annoyed: [
    '........kk......kk....',
    '.......kapk....kapk...',
    '........kaak..kaak....',
    '.........kzzkaakkaak..',
    '........kzzkaaaaaaaak.',
    '.......kzzkaaakkkaawk.',
    '.......kzzkaaaapkawwk.',
    '...kkkkkzzkaaaaawwwwk.',
    '..kaaaaaaakaaaawwwwwk.',
    '.kaaaaaaaaaaaaawwkkwk.',
    'kzkkaaaaaaaaaaaakkkk..',
    'kzkkaaaaAAAAaaaaak....',
    '.kkkaaaaAAAAaaaaak....',
    '...kaakAAAAAAakaak....',
    '..kaak........kaak....',
    '..kaak........kaak....',
    '..kAAk........kAAk....',
    '..kzzk........kzzk....',
    '..kkkk........kkkk....',
    '......................',
  ],
  donkey_scared: [
    '.......kk........kk...',
    '......kapk......kapk..',
    '.......kaak....kaak...',
    '........kzzkaakkaak...',
    '.......kzzkaaaaaaaaak.',
    '......kzzkaaaawkwwawk.',
    '......kzzkaaaawkwwawk.',
    '...kkkkzzkaaaappwwwwk.',
    '..kaaaaaaakaaaawwkPwk.',
    '.kaaaaaaaaaaaaawwkPwk.',
    'kzkkaaaaaaaaaaaakkkk..',
    'kzkkaaaaAAAAaaaaak....',
    '.kkkaaaaAAAAaaaaak....',
    '..kaak..AAAA..kaak....',
    '.kaak..........kaak...',
    'kAAk............kAAk..',
    'kzzk............kzzk..',
    'kkkk............kkkk..',
    '......................',
    '......................',
  ],

  // =========================================================================
  // MOLE "Buddel" (16x14) - Dirt mound + velvety mole with cute glasses & pink nose!
  // =========================================================================
  mole_mound_0: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '.....kkkkkk.....',
    '...kkTTTTTTkk...',
    '..kTTMMTTMMTTk..',
    '.kTTTMMTTTTTTTk.',
    'kTTTTTTMMTTTTTTk',
    'kddddddddddddddk',
    'kkkkkkkkkkkkkkkk',
  ],
  mole_mound_1: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '......k..k......',
    '....kkkkkkkk....',
    '...kTTMMTTTTk...',
    '..kTTTTTTMMTTk..',
    '.kTTMMTTTTTTTTk.',
    '.kTTTTTTMMTTTTk.',
    'kTTTMMTTTTTTMMTk',
    'kddddddddddddddk',
    'kkkkkkkkkkkkkkkk',
  ],
  mole_peek_0: [
    '....kkkkkkkk....',
    '...kTTTTTTTTk...',
    '..kTTddTTddTTk..',
    '..kTkcckkcckTk..',
    '..kTkckkkckkTk..',
    '..kTTkkppkkTTk..',
    '..kTTkppppkTTk..',
    '.kppkTTTTTTkppk.',
    '.kppkTTTTTTkppk.',
    '..kkTTTTTTTTkk..',
    '.kTTMMTTTTMMTTk.',
    'kTTTTTTMMTTTTTTk',
    'kddddddddddddddk',
    'kkkkkkkkkkkkkkkk',
  ],
  mole_peek_1: [
    '................',
    '....kkkkkkkk....',
    '...kTTTTTTTTk...',
    '..kTTddTTddTTk..',
    '..kTkcckkcckTk..',
    '..kTkckkkckkTk..',
    '..kTTkkppkkTTk..',
    '..kTTkppppkTTk..',
    '.kppkTTTTTTkppk.',
    '..kkTTTTTTTTkk..',
    '.kTTMMTTTTMMTTk.',
    'kTTTTTTMMTTTTTTk',
    'kddddddddddddddk',
    'kkkkkkkkkkkkkkkk',
  ],
  mole_scared: [
    '...kcck..kcck...',
    '....kkkkkkkk....',
    '...kTTTTTTTTk...',
    '..kTTwkTTwkTTk..',
    '..kTTwkTTwkTTk..',
    '..kTTkppppkTTk..',
    '.kppkTTkpTTkppk.',
    '.kppkTTTTTTkppk.',
    '..kkTTTTTTTTkk..',
    '.kTTMMTTTTMMTTk.',
    'kTTTTTTMMTTTTTTk',
    'kddddddddddddddk',
    'kkkkkkkkkkkkkkkk',
    '................',
  ],

  // =========================================================================
  // HEDGEHOG "Pieksi" (16x13) - Spiky adorable little sniffer!
  // =========================================================================
  hedgehog_walk_0: [
    '....k..k..k.....',
    '...kdkkdkkdk....',
    '..kMdMdMdMdkk...',
    '.kMddddMdMdttk..',
    'kMddMdMdMdtttkk.',
    'kddMdMdMdttktkpk',
    'kMdMdMdMtttppkk.',
    '.kMddddMtttttk..',
    '..kMdddtttttk...',
    '...kkkkkkkkkk...',
    '...kdk....kdk...',
    '...kkk....kkk...',
    '................',
  ],
  hedgehog_walk_1: [
    '...k..k..k......',
    '..kdkkdkkdk.....',
    '..kMdMdMdMdkk...',
    '.kMddddMdMdttk..',
    'kMddMdMdMdtttkk.',
    'kddMdMdMdttktkpk',
    'kMdMdMdMtttppkk.',
    '.kMddddMtttttk..',
    '..kMdddtttttk...',
    '...kkkkkkkkkk...',
    '....kdk..kdk....',
    '....kkk..kkk....',
    '................',
  ],
  hedgehog_curled: [
    '.....k..k..k....',
    '...kkdkkdkkdk...',
    '..kMdMdMdMdMdk..',
    '.kMddddddddddMk.',
    'kMdMdMttttMdMdMk',
    'kdddMttttttMdddk',
    'kMdMttktktttMdMk',
    '.kMdMttppktMdMk.',
    '..kMddddddddMk..',
    '...kdkMdMdMdk...',
    '....kk.kk.kk....',
    '................',
    '................',
  ],
  hedgehog_scared: [
    '...k..k..k..k...',
    '..kdkkdkkdkkdk..',
    '.kMdMdMdMdMdkk..',
    'kMddddMdMdwkwtk.',
    'kddMdMdMdwkwttk.',
    'kMdMdMdMttppkkpk',
    '.kMddddMtkPtkk..',
    '..kMdddtttttk...',
    '..kdk......kdk..',
    '..kkk......kkk..',
    '................',
    '................',
    '................',
  ],

  // =========================================================================
  // CROW "Krächz" (18x15) - Cheeky flapping garden crow with shiny yellow beak!
  // =========================================================================
  crow_fly_0: [
    '..kk........kk....',
    '.kNNk......kNNk...',
    'kNnnNk....kNnnNk..',
    'kNnnnNk..kNnnnNk..',
    '.kNnnnNkkNnnnNkkk.',
    '..kNnnnnnnnnnNnwkk',
    '...kNnnnnnnnnNkwyk',
    '....kNnnnnnnnNyyyk',
    '...kNnnnnnnnNnyyk.',
    '..kNnnkNnnnNkkk...',
    '.kNnk..kNnnk......',
    '..kk...kYkkY......',
    '........kk.k......',
    '..................',
    '..................',
  ],
  crow_fly_1: [
    '..................',
    '..................',
    '.........kkkk.....',
    '........kNnnNk....',
    '.......kNnnnNnwkk.',
    '..kkkkkNnnnnnNkwyk',
    '.kNnnnNnnnnnnNyyyk',
    'kNnnNNnnnnnnnNnyyk',
    'kNnnNnnNnnnnNkkkk.',
    '.kNnnN.kNnnnNk....',
    '..kNNk..kNnnNk....',
    '...kk....kYkkY....',
    '..........kk.k....',
    '..................',
    '..................',
  ],
  crow_peck_0: [
    '..................',
    '..................',
    '......kkkkkk......',
    '....kkNnnnnNkk....',
    '...kNnnnnnnnNnk...',
    '..kNnnNNnnnnnNnwkk',
    '.kNnnNnnNnnnnNkwyk',
    'kNnnkNnnnnnnnNyyyk',
    '.kkk.kNnnnnnnNnyyk',
    '......kNnnnnNkkkk.',
    '.......kNnnNk.....',
    '.......kYkkYk.....',
    '......kYkkYkk.....',
    '......kkkkkkk.....',
    '..................',
  ],
  crow_peck_1: [
    '..................',
    '..................',
    '..................',
    '......kkkkkk......',
    '....kkNnnnnNkk....',
    '...kNnnnnnnnNnk...',
    '..kNnnNNnnnnnNnk..',
    '.kNnnNnnNnnnnNnwkk',
    'kNnnkNnnnnnnnNkwyk',
    '.kkk..kNnnnnnNyyyk',
    '.......kNnnnNkPyyk',
    '.......kYkkYk.kkk.',
    '......kYkkYkk.....',
    '......kkkkkkk.....',
    '..................',
  ],
  crow_scared: [
    '.kk..........kk...',
    'kNNk........kNNk..',
    'kNnnk.kkkk.kNnnk..',
    '.kNnnkNnnNkNnnk...',
    '..kNnnNwwNNnnk....',
    '...kNnwkkwNnk.....',
    '...kNnwkkwNnyyk...',
    '....kNnnnnNkPyyk..',
    '....kNnnnnNkyyk...',
    '...kNnk..kNnk.....',
    '..kYkk....kkYk....',
    '..kk........kk....',
    '..................',
    '..................',
    '..................',
  ],

  // =========================================================================
  // BOAR BOSS "Willi" (26x20) - Chubby cute wild boar with tusks & crown tuft!
  // =========================================================================
  boar_walk_0: [
    '............kk..kk........',
    '..........kkHHkkHHk.......',
    '.......kkkHHHHHHHHHkk.....',
    '.....kkHHHHHHHHhhhhHHk....',
    '....kHHhhhhhhhhhhhhhHHk...',
    '...kHhhhHHhhhhhHHhhhhHHk..',
    '..kHhhhhhhhhhhhhhhhhwhhHk.',
    '.kHhhhhhhhhhhhhhhhhkwhhhk.',
    'kkHhhhhhhhhhhhhhhhhhhhffk.',
    'k.kHhhhhhhhHHhhhhhhhhfkfk.',
    'kkHhhhhhhhhHHhhhhhhhwkffk.',
    '..kHhhhhhhhhhhhhhhhhwwkkk.',
    '...kHHhhhhHHHHhhhhhhHHk...',
    '....kkHHHHHHHHHHHHHHkk....',
    '.....kHHk.kHHk.kHHk.kHHk..',
    '.....kHHk.kHHk.kHHk.kHHk..',
    '.....kzzk.kzzk.kzzk.kzzk..',
    '.....kkkk.kkkk.kkkk.kkkk..',
    '..........................',
    '..........................',
  ],
  boar_walk_1: [
    '.............kk..kk.......',
    '...........kkHHkkHHk......',
    '........kkkHHHHHHHHHkk....',
    '.....kkkHHHHHHHHhhhhHHk...',
    '....kHHhhhhhhhhhhhhhHHk...',
    '...kHhhhHHhhhhhHHhhhhHHk..',
    '..kHhhhhhhhhhhhhhhhhwhhHk.',
    '.kHhhhhhhhhhhhhhhhhkwhhhk.',
    'kkHhhhhhhhhhhhhhhhhhhhffk.',
    'k.kHhhhhhhhHHhhhhhhhhfkfk.',
    'kkHhhhhhhhhHHhhhhhhhwkffk.',
    '..kHhhhhhhhhhhhhhhhhwwkkk.',
    '...kHHhhhhHHHHhhhhhhHHk...',
    '....kkHHHHHHHHHHHHHHkk....',
    '......kHHkkHHk..kHHkkHHk..',
    '......kHHkkHHk..kHHkkHHk..',
    '......kzzkkzzk..kzzkkzzk..',
    '......kkkkkkkk..kkkkkkkk..',
    '..........................',
    '..........................',
  ],
  boar_charge_0: [
    '..........................',
    '.............kk..kk.......',
    '.........kkkkHHkkHHk......',
    '......kkkHHHHHHHHHHHkk....',
    '....kkHHhhhhhhhhhhhhHHk...',
    '...kHhhhHHhhhhhHHhhhhHHk..',
    '..kHhhhhhhhhhhhhhhkkrhhHk.',
    '.kHhhhhhhhhhhhhhhhhkwhhhk.',
    'kkHhhhhhhhhhhhhhhhhhhhffk.',
    'k.kHhhhhhhhHHhhhhhhhhfkfk.',
    'kkHhhhhhhhhHHhhhhhhwwkffk.',
    '..kHhhhhhhhhhhhhhhhwwwkkk.',
    '...kHHhhhhHHHHhhhhhhHHk...',
    '....kkHHHHHHHHHHHHHHkk....',
    '...kHHk........kHHk.......',
    '..kHHk..........kHHk......',
    '..kzzk..........kzzk......',
    '..kkkk..........kkkk......',
    '..........................',
    '..........................',
  ],
  boar_charge_1: [
    '.............kk..kk.......',
    '.........kkkkHHkkHHk......',
    '......kkkHHHHHHHHHHHkk....',
    '....kkHHhhhhhhhhhhhhHHk...',
    '...kHhhhHHhhhhhHHhhhhHHk..',
    '..kHhhhhhhhhhhhhhhkkrhhHk.',
    '.kHhhhhhhhhhhhhhhhhkwhhhk.',
    'kkHhhhhhhhhhhhhhhhhhhhffk.',
    'k.kHhhhhhhhHHhhhhhhhhfkfk.',
    'kkHhhhhhhhhHHhhhhhhwwkffk.',
    '..kHhhhhhhhhhhhhhhhwwwkkk.',
    '...kHHhhhhHHHHhhhhhhHHk...',
    '....kkHHHHHHHHHHHHHHkk....',
    '......kHHk..kHHk..........',
    '.....kHHk....kHHk.........',
    '.....kzzk....kzzk.........',
    '.....kkkk....kkkk.........',
    '..........................',
    '..........................',
    '..........................',
  ],
  boar_scared: [
    '..........kk......kk......',
    '.........kHHk....kHHk.....',
    '......kkkHHHHkkkkHHHHk....',
    '....kkHHhhhhhhhhhhhhHHk...',
    '...kHhhhHHhhhhhHHhwkwHHk..',
    '..kHhhhhhhhhhhhhhhwkwHHk..',
    '.kHhhhhhhhhhhhhhhhhhhffk..',
    'kkHhhhhhhhhhhhhhhhhhfkfk..',
    'k.kHhhhhhhhHHhhhhhhkPkfk..',
    'kkHhhhhhhhhHHhhhhhhkPkkk..',
    '..kHhhhhhhhhhhhhhhhhHHk...',
    '...kHHhhhhHHHHhhhhhhHHk...',
    '..kHHk..kkHHHHkk..kHHk....',
    '.kHHk..............kHHk...',
    '.kzzk..............kzzk...',
    '.kkkk..............kkkk...',
    '..........................',
    '..........................',
    '..........................',
    '..........................',
  ],

  // =========================================================================
  // POWER-UP PICKUPS (14x14) & PLACED SCARECROW (18x26)
  // =========================================================================
  powerup_scarecrow: [
    '....kkkkkk....',
    '...kyyyyyyk...',
    '..krrrrrrrrk..',
    '.kyyyyyyyyyyk.',
    '..kksssssskk..',
    '...kskssksk...',
    '.kk.kssssk.kk.',
    'kykkrbbbbRRkyk',
    '.kk.kbbbbk.kk.',
    '....kbbbbk....',
    '.....kMMk.....',
    '.....kMMk.....',
    '.....kMMk.....',
    '.....kkkk.....',
  ],
  powerup_boots: [
    '..............',
    '.....kkkkk....',
    '.ww..kyyyyk...',
    'kwwk.kyuuyk...',
    '.kwk.kyyyyk...',
    '..kk.kyyyyk...',
    '....kyyyyyyk..',
    '....kyuuyyyk..',
    '....kyyyyyyYk.',
    '...kyyyyyyyYk.',
    '...kyyyyyyyYk.',
    '...kYYYYYYYYk.',
    '...kRRRRRRRRk.',
    '...kkkkkkkkkk.',
  ],
  powerup_megacan: [
    '....u....u....',
    '.....kkkkk....',
    '....kcwwwck...',
    '..kkcckkkcckk.',
    '.kcwcckkkccwck',
    'kccwcccccccccK',
    'kccwccuuuCcccK',
    '.kccccuuuCcck.',
    '..kccccccCck..',
    '..kCCCCCCCKk..',
    '..kCCCCCCCKk..',
    '...kkkkkkkk...',
    '..............',
    '..............',
  ],
  scarecrow_placed_0: [
    '......kkkkkk......',
    '.....kyyyyyyk.....',
    '....kyyyuuYYyk....',
    '...krrrrrrrrrrk...',
    '..kyyyyyyyyyyyyk..',
    '...kkkkkkkkkkkk...',
    '.....kttttttk.....',
    '....ktkttktttk....',
    '....kttppktttk....',
    '.....kttttttk.....',
    'kk..kkrrrrrrkk..kk',
    'kykkrrbbbbbbRRkkyk',
    '.kkkrrbbbbbbRRkkk.',
    '....kkbybbbykk....',
    '.....kbbbbbbk.....',
    '.....kbbbbbBk.....',
    '....kyyyyyyyyk....',
    '....kyk.kk.kyk....',
    '........kMk.......',
    '........kMk.......',
    '........kMk.......',
    '........kMk.......',
    '........kMk.......',
    '.......kMMMk......',
    '......kTTTTTk.....',
    '.....kkkkkkkkk....',
  ],
  scarecrow_placed_1: [
    '..................',
    '......kkkkkk......',
    '.....kyyyyyyk.....',
    '....kyyyuuYYyk....',
    '...krrrrrrrrrrk...',
    '..kyyyyyyyyyyyyk..',
    '...kkkkkkkkkkkk...',
    '.....kttttttk.....',
    '....ktkttktttk....',
    '....kttppktttk....',
    'kk...kttttttk...kk',
    'kykkkrrrrrrrrkkkyk',
    '.kkkrbbbbbbbbRkkk.',
    '....kkbybbbykk....',
    '.....kbbbbbbk.....',
    '.....kbbbbbBk.....',
    '....kyyyyyyyyk....',
    '....k.kyk.kyk.....',
    '........kMk.......',
    '........kMk.......',
    '........kMk.......',
    '........kMk.......',
    '........kMk.......',
    '.......kMMMk......',
    '......kTTTTTk.....',
    '.....kkkkkkkkk....',
  ],

  // =========================================================================
  // EMOTES (9x9)
  // =========================================================================
  emote_bang: [
    '..kkkkk..',
    '.kwwwwwk.',
    'kwwrrrwwk',
    'kwwrrrwwk',
    'kwwwrwwwk',
    'kwwwwwwwk',
    'kwwwrwwwk',
    '.kwwwwwk.',
    '..kkkkk..',
  ],
  emote_heart: [
    '.........',
    '.kk...kk.',
    'kppk.kppk',
    'kpwpppppK',
    'kpppppppk',
    '.kppPppk.',
    '..kPPPk..',
    '...kPk...',
    '....k....',
  ],
  emote_anger: [
    '.........',
    '.kr...rk.',
    '..kr.rk..',
    'krrk.krrk',
    '....k....',
    'krrk.krrk',
    '..kr.rk..',
    '.kr...rk.',
    '.........',
  ],
  emote_sweat: [
    '....k....',
    '...kck...',
    '..kcwck..',
    '..kcwck..',
    '.kccwcck.',
    '.kccCCck.',
    '.kccCCck.',
    '..kCCCk..',
    '...kkk...',
  ],
};

interface CachedSprite {
  normal: HTMLCanvasElement;
  flipped: HTMLCanvasElement;
  w: number;
  h: number;
}

const spriteCache = new Map<SpriteKey, CachedSprite>();

function buildCanvas(rows: string[], flipX: boolean): HTMLCanvasElement {
  const h = rows.length;
  const w = rows[0]?.length ?? 1;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (!ch || ch === '.' || ch === ' ') continue;
      const color = PALETTE[ch] ?? PALETTE[ch.toLowerCase()];
      if (!color) continue;
      ctx.fillStyle = color;
      const dx = flipX ? w - 1 - x : x;
      ctx.fillRect(dx, y, 1, 1);
    }
  }
  return canvas;
}

export function getSprite(key: SpriteKey): CachedSprite {
  let cached = spriteCache.get(key);
  if (!cached) {
    const rows = SPRITES[key];
    cached = {
      normal: buildCanvas(rows, false),
      flipped: buildCanvas(rows, true),
      w: rows[0].length,
      h: rows.length,
    };
    spriteCache.set(key, cached);
  }
  return cached;
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  key: SpriteKey,
  x: number,
  y: number,
  flipX = false,
  scale = 1,
): void {
  const sprite = getSprite(key);
  const img = flipX ? sprite.flipped : sprite.normal;
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (scale === 1) {
    ctx.drawImage(img, rx, ry);
  } else {
    ctx.drawImage(img, rx, ry, Math.round(sprite.w * scale), Math.round(sprite.h * scale));
  }
}

export function warmSpriteCache(): void {
  (Object.keys(SPRITES) as SpriteKey[]).forEach((k) => getSprite(k));
}
