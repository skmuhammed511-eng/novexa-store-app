export type BadgeStageNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type BadgeSheetKey = 's1' | 's2' | 's3' | 's4';

export interface BadgeSheetMeta {
  key: BadgeSheetKey;
  src: string;
  width: number;
  height: number;
  /** Sheet 1 keeps transparent background intact so scalloped seals (#6–#10) never clip. */
  circularMask: boolean;
}

export const BADGE_SHEETS: Record<BadgeSheetKey, BadgeSheetMeta> = {
  s1: {
    key: 's1',
    src: '/assets/aistudio/ff46e9c0-0039-11f2-aee0-b3bf5f5d86b1_3b4abe01.png',
    width: 2560,
    height: 1440,
    circularMask: false,
  },
  s2: {
    key: 's2',
    src: '/assets/aistudio/f3d090c0-0037-11f2-aad6-15fa8082f615_ef288c4c.png',
    width: 1440,
    height: 2560,
    circularMask: true,
  },
  s3: {
    key: 's3',
    src: '/assets/aistudio/file_00000000824892119eb1575e903e4233_af8a44d9.png',
    width: 1024,
    height: 1536,
    circularMask: true,
  },
  s4: {
    key: 's4',
    src: '/assets/aistudio/file_00000000734092118aa9d7374830bbc9_c0b05ce1.png',
    width: 1024,
    height: 1536,
    circularMask: true,
  },
};

/** Standalone Monetized Creator Badge ('M' + Crown) with checkered corners clipped via circular CSS mask. */
export const MONETIZED_BADGE_ASSET = {
  src: '/assets/aistudio/file_0000000060789211a1c3f074d47ba459_b315fb99.png',
  width: 1254,
  height: 1254,
  crop: [58.5, 54, 1134] as [number, number, number],
  name: 'Monetized Creator',
};

export interface BadgeDefinition {
  id: number; // 1..150
  stage: BadgeStageNumber;
  stageName: string;
  sheet: BadgeSheetKey;
  crop: [number, number, number]; // [x, y, size] in original native sheet pixels
  name: string;
  threshold: number;
  thresholdLabel: string;
}

export const BADGE_STAGES: {
  stage: BadgeStageNumber;
  title: string;
  short: string;
  count: number;
  sheet: BadgeSheetKey;
  rangeLabel: string;
}[] = [
  { stage: 1, title: 'Flat Checkmark Seals', short: 'Checkmarks', count: 5, sheet: 's1', rangeLabel: '100 – 1K' },
  { stage: 2, title: 'Scalloped Wavy Seals', short: 'Scalloped', count: 5, sheet: 's1', rangeLabel: '1.5K – 5K' },
  { stage: 3, title: 'Champion Medals', short: 'Medals', count: 12, sheet: 's2', rangeLabel: '6.5K – 40K' },
  { stage: 4, title: 'Grand Trophies', short: 'Trophies', count: 13, sheet: 's2', rangeLabel: '45K – 150K' },
  { stage: 5, title: 'Majestic Birds', short: 'Birds', count: 5, sheet: 's2', rangeLabel: '175K – 300K' },
  { stage: 6, title: 'Royal Animals', short: 'Animals', count: 10, sheet: 's2', rangeLabel: '350K – 1M' },
  { stage: 7, title: 'Sacred Trees & Flowers', short: 'Nature', count: 20, sheet: 's3', rangeLabel: '1.1M – 3.6M' },
  { stage: 8, title: 'Moons, Suns & Stars', short: 'Celestial', count: 30, sheet: 's3', rangeLabel: '4M – 10M' },
  { stage: 9, title: 'VIP Medallions & Gems', short: 'VIP & Gems', count: 25, sheet: 's4', rangeLabel: '10.5M – 18M' },
  { stage: 10, title: 'Magic, Crowns & VIP Master', short: 'Crown VIP', count: 25, sheet: 's4', rangeLabel: '19M – 3Cr' },
];

// Exact measured pixel bounding squares [x, y, size] for every single badge — ZERO pixel modification.
const SHEET_CROPS: Record<BadgeSheetKey, [number, number, number][]> = {
  s1: [
    [28, 228, 490], [529, 227, 492], [1031, 227, 491], [1531, 227, 492], [2035.5, 227, 492],
    [31.5, 792, 479], [532, 791, 480], [1034, 789.5, 484], [1534, 790.5, 482], [2034, 783.5, 496],
  ],
  s2: [
    [32.5, 73, 254], [313.5, 74, 252], [593.5, 74.5, 252], [874.5, 75, 252], [1155.5, 73.5, 254],
    [31.5, 397.5, 254], [313.5, 398.5, 252], [593.5, 398.5, 252], [873.5, 398, 253], [1154.5, 396.5, 256],
    [30.5, 721.5, 256], [312.5, 722.5, 255], [591.5, 722.5, 255], [871.5, 721.5, 257], [1153.5, 721.5, 257],
    [29.5, 1046, 258], [312.5, 1047, 256], [589.5, 1047, 258], [870.5, 1047, 258], [1152.5, 1046.5, 259],
    [27.5, 1370.5, 260], [310.5, 1372, 258], [589.5, 1372.5, 259], [870.5, 1373, 259], [1150.5, 1371, 263],
    [26.5, 1691, 260], [310.5, 1693, 257], [589.5, 1692.5, 259], [870.5, 1693, 259], [1152.5, 1692.5, 260],
    [26, 1986.5, 259], [309.5, 1989, 256], [590.5, 1989, 258], [871.5, 1989, 258], [1153.5, 1988.5, 259],
    [25.5, 2274, 261], [309.5, 2277, 257], [589.5, 2277, 259], [870.5, 2278, 259], [1151, 2276.5, 263],
  ],
  s3: [
    [59.5, 48, 133], [247.5, 45, 140], [441, 45, 139], [634, 45, 139], [830, 47, 136],
    [60, 206, 129], [254.5, 207, 128], [447, 206, 129], [640.5, 206, 129], [834.5, 206, 129],
    [60.5, 355, 128], [255, 355, 128], [447.5, 355, 128], [640.5, 355, 128], [835, 355, 128],
    [62, 505, 124], [256.5, 506, 123], [450.5, 506, 122], [642.5, 505, 123], [838, 506, 123],
    [61.5, 648, 125], [256.5, 648, 124], [450, 649, 124], [642.5, 649, 124], [838, 649, 124],
    [61.5, 795, 124], [256.5, 795, 125], [450, 795, 124], [642.5, 795, 125], [837.5, 795, 125],
    [61.5, 937, 120], [257.5, 937, 121], [452, 937, 120], [644, 937, 121], [839.5, 937, 120],
    [60.5, 1073, 122], [257.5, 1073, 121], [450, 1073, 121], [644, 1073, 121], [838.5, 1073, 121],
    [61.5, 1209, 119], [258.5, 1210, 118], [453.5, 1211, 115], [645, 1210, 118], [841.5, 1211, 116],
    [60, 1347, 123], [257, 1347, 122], [450, 1347, 122], [643.5, 1348, 122], [838.5, 1348, 123],
  ],
  s4: [
    [67, 24, 136], [254, 24, 135], [444.5, 24, 135], [633.5, 23, 136], [824.5, 24, 135],
    [67.5, 174, 133], [256.5, 175, 132], [446, 175, 132], [635.5, 175, 132], [826.5, 175, 132],
    [66, 323, 133], [257, 324, 130], [446, 324, 132], [635, 324, 133], [825, 323, 134],
    [67.5, 471, 127], [258.5, 472, 129], [447.5, 472, 130], [635.5, 471, 131], [827, 471, 131],
    [67, 614, 128], [258, 616, 130], [447.5, 618, 129], [636, 616, 130], [827.5, 617, 130],
    [67.5, 758, 130], [259.5, 760, 127], [448, 758, 130], [637.5, 761, 128], [829, 761, 128],
    [69.5, 899, 126], [259.5, 900, 125], [449.5, 900, 125], [637.5, 900, 127], [830.5, 900, 126],
    [71.5, 1034, 119], [262, 1034, 119], [453, 1035, 118], [641, 1034, 120], [834, 1035, 118],
    [66.5, 1163, 130], [258, 1167, 126], [447.5, 1164, 129], [637, 1164, 129], [830.5, 1163, 127],
    [65, 1313, 134], [255, 1313, 134], [444.5, 1313, 135], [634, 1313, 134], [824.5, 1312, 138],
  ],
};

// Exact 150 badge names in exact sprite-sheet order (#1..#150)
const BADGE_NAMES: string[] = [
  // Sheet 1 — Flat circles (#1–#5)
  'Pure Jet Black Checkmark',
  'Sky Blue Checkmark',
  'Royal Blue Checkmark',
  'Purple Checkmark',
  'Emerald Green Checkmark',
  // Sheet 1 — Scalloped seals (#6–#10)
  'Red Scalloped Seal',
  'Orange Scalloped Seal',
  'Pink Scalloped Seal',
  'Gold Scalloped Seal',
  'Rainbow Scalloped Seal',
  // Sheet 2 — 12 Medals (#11–#22)
  'Bronze Laurel Medal',
  'Obsidian Steel Medal',
  'Silver Laurel Medal',
  'Teal Crest Medal',
  'Emerald Laurel Medal',
  'Sapphire Laurel Medal',
  'Amethyst Laurel Medal',
  'Ruby Laurel Medal',
  'Amber Gold Medal',
  'Rose Copper Medal',
  'Platinum Laurel Medal',
  'Champion Gold Medal',
  // Sheet 2 — 13 Trophies (#23–#35)
  'Sapphire Cup Trophy',
  'Emerald Cup Trophy',
  'Crimson Cup Trophy',
  'Azure Cup Trophy',
  'Violet Cup Trophy',
  'Imperial Gold Trophy',
  'Rose Gold Trophy',
  'Platinum Royal Trophy',
  'Teal Crowned Trophy',
  'Royal Blue Crowned Trophy',
  'Amethyst Winged Trophy',
  'Ruby Winged Trophy',
  'Supreme Golden Winged Trophy',
  // Sheet 2 — 5 Birds (#36–#40)
  'Bluebird Guardian',
  'Moonlight Owl',
  'Royal Peacock',
  'Twin White Swans',
  'Alpine Bald Eagle',
  // Sheet 2 — 10 Animals (#41–#50)
  'Forest Stag',
  'Arctic Polar Bear',
  'Snow White Fox',
  'Snow Leopard',
  'Silver Timber Wolf',
  'Bengal Tiger',
  'Black Panther',
  'Savannah Cheetah',
  'Golden Lion',
  'Crowned White Lion',
  // Sheet 3 — 5 Trees (#51–#55)
  'Emerald Oak Tree',
  'Sakura Blossom Tree',
  'Ancient Bonsai Tree',
  'Tropical Palm Tree',
  'Ruby Apple Tree',
  // Sheet 3 — 15 Flowers (#56–#70)
  'Red Rose',
  'Pink Lotus',
  'Golden Sunflower',
  'White Royal Lily',
  'Scarlet Hibiscus',
  'Orchid Bloom',
  'Pure White Daisy',
  'Magenta Dahlia',
  'Blue Hydrangea',
  'Amber Marigold',
  'Royal Blue Iris',
  'White Plumeria',
  'Crimson Poppy',
  'Violet Pansy',
  'Pink Peony',
  // Sheet 3 — 10 Moons (#71–#80)
  'Golden Crescent Moon',
  'Silver Full Moon',
  'Amethyst Crescent Moon',
  'Blossom Pink Moon',
  'Emerald Laurel Moon',
  'Teal Cloud Moon',
  'Ocean Full Moon',
  'Orchid Night Moon',
  'Forest Crescent Moon',
  'Solar Eclipse Moon',
  // Sheet 3 — 10 Suns (#81–#90)
  'Ocean Sunrise',
  'Crimson Flare Sun',
  'Amber Radiance Sun',
  'Solar Core Sun',
  'Violet Pulse Sun',
  'Rose Aurora Sun',
  'Inferno Gold Sun',
  'Horizon Dawn Sun',
  'Emerald Ray Sun',
  'Sapphire Blaze Sun',
  // Sheet 3 — 10 Stars (#91–#100)
  'Neon Pink Star',
  'Cyber Cyan Star',
  'Golden Nova Star',
  'Amethyst Astral Star',
  'Emerald Spark Star',
  'Diamond Frost Star',
  'Crimson Comet Star',
  'Royal Radiant Star',
  'Prism Rainbow Star',
  'Supreme Nova Burst',
  // Sheet 4 — 10 VIP Medallions (#101–#110)
  'Sapphire VIP Medallion',
  'Emerald VIP Medallion',
  'Amethyst VIP Medallion',
  'Ruby VIP Medallion',
  'Silver VIP Medallion',
  'Pearl Rose VIP Medallion',
  'Teal Steel VIP Medallion',
  'Coral Heart VIP Medallion',
  'Jade Laurel VIP Medallion',
  'Winged Cosmic VIP Medallion',
  // Sheet 4 — 15 Treasure & Gems (#111–#125)
  'Golden Treasure Chest',
  'Royal Gift Box',
  'Pot of Gold & Gems',
  'Gold Bullion Stack',
  'Pearl Royal Chest',
  'Blue Diamond Laurel',
  'Crimson Ruby Pearl',
  'Silver Blue Diamond',
  'Emerald Laurel Gem',
  'Violet Silver Diamond',
  'Golden Ocean Pearl',
  'Ruby Diamond Halo',
  'Emerald Tear Crest',
  'Sapphire Tear Crest',
  'Pearl Cluster Crest',
  // Sheet 4 — 10 Magic Items (#126–#135)
  'Arcane Spellbook',
  'Lightning Star Wand',
  'Emerald Elixir Vial',
  'Astral Crystal Orb',
  'Starlight Wizard Hat',
  'Royal Genie Lamp',
  'Runic Prism Seal',
  'Eternal Hourglass',
  'Sacred Flame Chalice',
  'Tree of Magic',
  // Sheet 4 — 10 Royal Crowns (#136–#145)
  'Crimson Gold Crown',
  'Sapphire Silver Crown',
  'Emerald Sovereign Crown',
  'Phoenix Wing Crown',
  'Royal Blue Gold Crown',
  'Imperial Velvet Crown',
  'Platinum Frost Crown',
  'Amethyst Monarch Crown',
  'Emerald Monarch Crown',
  'Pearl Jewel Crown',
  // Sheet 4 — 5 Crown VIP Master Crests (#146–#150)
  'Crimson Crown VIP Master',
  'Sapphire Crown VIP Master',
  'Amethyst Crown VIP Master',
  'Emerald Crown VIP Master',
  '3 Crore Diamond Pearl Crown VIP',
];

// Exact 150 milestone thresholds:
// - 100 supporters => Badge #1 (Pure Jet Black Checkmark)
// - 101–299 supporters => NO additional supporter badge unlocked yet
// - 300+ supporters => Progressive unlock of Badges #2 through #150 up to 30M (3 Crore)
const BADGE_THRESHOLDS: number[] = [
  // Stage 1: #1–#5 (100, then jump to 300+)
  100, 300, 500, 750, 1000,
  // Stage 2: #6–#10
  1500, 2200, 3000, 4000, 5000,
  // Stage 3: #11–#22 (12 Medals)
  6500, 8000, 10000, 12500, 15000, 18000, 21000, 24000, 28000, 32000, 36000, 40000,
  // Stage 4: #23–#35 (13 Trophies)
  45000, 52000, 60000, 68000, 76000, 85000, 95000, 105000, 115000, 125000, 133000, 142000, 150000,
  // Stage 5: #36–#40 (5 Birds)
  175000, 200000, 230000, 265000, 300000,
  // Stage 6: #41–#50 (10 Animals)
  350000, 400000, 460000, 520000, 600000, 680000, 760000, 840000, 920000, 1000000,
  // Stage 7: #51–#70 (5 Trees + 15 Flowers)
  1100000, 1200000, 1300000, 1400000, 1500000,
  1600000, 1720000, 1840000, 1960000, 2080000,
  2200000, 2350000, 2500000, 2650000, 2800000,
  2950000, 3100000, 3250000, 3420000, 3600000,
  // Stage 8: #71–#100 (10 Moons + 10 Suns + 10 Stars)
  4000000, 4200000, 4400000, 4600000, 4800000, 5000000, 5200000, 5400000, 5600000, 5800000,
  6000000, 6200000, 6400000, 6600000, 6800000, 7000000, 7200000, 7400000, 7600000, 7800000,
  8000000, 8200000, 8400000, 8600000, 8800000, 9000000, 9250000, 9500000, 9750000, 10000000,
  // Stage 9: #101–#125 (10 VIP Medallions + 15 Treasure/Gems)
  10500000, 10800000, 11100000, 11400000, 11700000,
  12000000, 12300000, 12600000, 12900000, 13200000,
  13500000, 13800000, 14100000, 14400000, 14700000,
  15000000, 15300000, 15600000, 15900000, 16200000,
  16500000, 16900000, 17300000, 17650000, 18000000,
  // Stage 10: #126–#150 (10 Magic + 10 Royal Crowns + 5 Crown VIP Master Crests)
  19000000, 19500000, 20000000, 20500000, 21000000,
  21500000, 22000000, 22500000, 23000000, 23500000,
  24000000, 24500000, 25000000, 25500000, 26000000,
  26500000, 27000000, 27500000, 28000000, 28500000,
  29000000, 29250000, 29500000, 29750000, 30000000,
];

export function formatSupporterThreshold(num: number): string {
  if (num >= 10000000) return `${(num / 10000000).toFixed(num % 10000000 === 0 ? 0 : 1)}Cr`;
  if (num >= 1000000) return `${(num / 1000000).toFixed(num % 1000000 === 0 ? 0 : 1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}K`;
  return String(num);
}

export const ALL_BADGES: BadgeDefinition[] = (() => {
  const list: BadgeDefinition[] = [];
  let cursor = 0;

  for (const stageMeta of BADGE_STAGES) {
    const localOffset =
      stageMeta.sheet === 's1'
        ? cursor
        : stageMeta.sheet === 's2'
          ? cursor - 10
          : stageMeta.sheet === 's3'
            ? cursor - 50
            : cursor - 100;

    for (let i = 0; i < stageMeta.count; i += 1) {
      const idx = cursor + i;
      const crop = SHEET_CROPS[stageMeta.sheet][localOffset + i];
      const threshold = BADGE_THRESHOLDS[idx];
      list.push({
        id: idx + 1,
        stage: stageMeta.stage,
        stageName: stageMeta.title,
        sheet: stageMeta.sheet,
        crop,
        name: BADGE_NAMES[idx],
        threshold,
        thresholdLabel: formatSupporterThreshold(threshold),
      });
    }
    cursor += stageMeta.count;
  }

  return list;
})();

export function getUnlockedBadges(supporters: number): BadgeDefinition[] {
  if (supporters < 100) return [];
  if (supporters < 300) return [ALL_BADGES[0]]; // Only Badge #1 unlocked between 100 and 299
  return ALL_BADGES.filter((b) => supporters >= b.threshold);
}

export function getHighestBadge(supporters: number): BadgeDefinition | null {
  if (supporters < 100) return null;
  if (supporters < 300) return ALL_BADGES[0]; // Pure Jet Black Checkmark at 100–299
  let best = ALL_BADGES[0];
  for (let i = 1; i < ALL_BADGES.length; i += 1) {
    if (supporters >= ALL_BADGES[i].threshold) {
      best = ALL_BADGES[i];
    } else {
      break;
    }
  }
  return best;
}
