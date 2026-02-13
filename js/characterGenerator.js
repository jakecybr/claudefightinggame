// ==========================================
// AI Character Generator
// Parses text descriptions and generates
// complete character configs with stats,
// movesets, colors, and body features.
// ==========================================

class CharacterGenerator {
  constructor() {
    this.spriteGen = new SpriteGenerator();

    // Keyword -> feature mappings
    this.colorKeywords = {
      red: '#cc2233', fire: '#ff4411', flame: '#ff6622', lava: '#dd3300', crimson: '#aa1133',
      blue: '#2244cc', ice: '#66aaee', water: '#3366cc', ocean: '#1155aa', frost: '#88bbee',
      green: '#22aa44', nature: '#33bb33', forest: '#227733', poison: '#66cc22', acid: '#88dd00',
      yellow: '#ddaa00', gold: '#ffcc00', lightning: '#ffdd33', thunder: '#eecc11', electric: '#ffee44',
      purple: '#8833cc', dark: '#553388', shadow: '#332255', void: '#220044', magic: '#9944ee',
      orange: '#ee7722', amber: '#ddaa33',
      pink: '#ee44aa', rose: '#dd3388',
      white: '#ddddee', light: '#eeeeff', holy: '#ffffcc', divine: '#ffeeaa', angel: '#eeeeff',
      black: '#222233', night: '#111122', death: '#110011',
      grey: '#888899', gray: '#888899', silver: '#aaaacc', steel: '#8888aa', metal: '#999aab', iron: '#777788',
      brown: '#885533', earth: '#aa7744', sand: '#ddbb77',
      cyan: '#22cccc', teal: '#229999'
    };

    this.elementKeywords = {
      fire: 'fire', flame: 'fire', burn: 'fire', lava: 'fire', inferno: 'fire', blaze: 'fire',
      ice: 'ice', frost: 'ice', cold: 'ice', frozen: 'ice', snow: 'ice', winter: 'ice',
      lightning: 'lightning', thunder: 'lightning', electric: 'lightning', shock: 'lightning', spark: 'lightning',
      dark: 'dark', shadow: 'dark', void: 'dark', death: 'dark', demon: 'dark', evil: 'dark',
      light: 'energy', holy: 'energy', divine: 'energy', angel: 'energy',
      nature: 'energy', earth: 'energy', wind: 'energy',
      poison: 'dark', acid: 'dark', toxic: 'dark',
      water: 'ice', ocean: 'ice'
    };

    this.hairKeywords = {
      spiky: 'spiky', spike: 'spiky', saiyan: 'spiky', punk: 'spiky',
      long: 'long', flowing: 'long', hair: 'long',
      helmet: 'helmet', armored: 'helmet', helm: 'helmet',
      hood: 'hood', hooded: 'hood', cloak: 'hood', cloaked: 'hood', rogue: 'hood',
      mohawk: 'mohawk',
      crown: 'crown', king: 'crown', queen: 'crown', royal: 'crown', prince: 'crown', princess: 'crown',
      horn: 'horns', horned: 'horns', demon: 'horns', devil: 'horns', dragon: 'horns'
    };

    this.weaponKeywords = {
      sword: 'sword', blade: 'sword', katana: 'sword', saber: 'sword',
      staff: 'staff', wand: 'staff', scepter: 'staff', wizard: 'staff', mage: 'staff',
      axe: 'axe', hammer: 'axe',
      claw: 'claws', claws: 'claws', feral: 'claws', beast: 'claws', wolf: 'claws'
    };

    this.bodyPatternKeywords = {
      stripe: 'stripe', striped: 'stripe', tiger: 'stripe',
      vest: 'vest',
      armor: 'armor', armored: 'armor', knight: 'armor', plate: 'armor', tank: 'armor',
      robe: 'robe', wizard: 'robe', mage: 'robe', sorcerer: 'robe', monk: 'robe'
    };

    this.accessoryKeywords = {
      wing: 'wings', wings: 'wings', fly: 'wings', flying: 'wings', angel: 'wings', dragon: 'wings', bat: 'wings',
      tail: 'tail', dragon: 'tail', lizard: 'tail', cat: 'tail', fox: 'tail', wolf: 'tail',
      shield: 'shield',
      cape: 'cape', cloak: 'cape',
      aura: 'aura', glow: 'aura', magical: 'aura', mystic: 'aura', enchanted: 'aura'
    };

    this.archetypeKeywords = {
      ninja: 'fast', assassin: 'fast', rogue: 'fast', thief: 'fast', quick: 'fast', speed: 'fast', agile: 'fast',
      knight: 'tank', tank: 'tank', warrior: 'tank', paladin: 'tank', heavy: 'tank', bulky: 'tank', giant: 'tank',
      wizard: 'mage', mage: 'mage', sorcerer: 'mage', witch: 'mage', warlock: 'mage', caster: 'mage',
      monk: 'balanced', fighter: 'balanced', martial: 'balanced', samurai: 'balanced'
    };
  }

  // Main entry: generate a complete character from a text prompt and name
  generate(prompt, name) {
    const words = prompt.toLowerCase().split(/\s+/);
    const rng = seededRandom(prompt + name);

    // Determine archetype
    const archetype = this.findMatch(words, this.archetypeKeywords) || 'balanced';

    // Determine element
    const element = this.findMatch(words, this.elementKeywords) || 'energy';

    // Get primary and accent colors from description
    const primaryColor = this.findColor(words) || this.defaultColorForElement(element);
    const accentColor = this.findSecondaryColor(words, primaryColor);

    // Effect color based on element
    const effectColor = this.effectColorForElement(element);

    // Determine visual features
    const hairStyle = this.findMatch(words, this.hairKeywords) || this.randomHair(rng);
    const weapon = this.findMatch(words, this.weaponKeywords);
    const bodyPattern = this.findMatch(words, this.bodyPatternKeywords) || this.defaultPattern(archetype);
    const headShape = this.hasKeyword(words, ['round', 'sphere', 'ball', 'robot', 'mech']) ? 'round' : 'square';

    // Accessories
    const hasWings = this.hasAnyKeyword(words, ['wing', 'wings', 'flying', 'angel', 'dragon', 'bat', 'fly']);
    const hasTail = this.hasAnyKeyword(words, ['tail', 'dragon', 'lizard', 'cat', 'fox', 'wolf', 'demon', 'devil']);
    const hasShield = this.hasAnyKeyword(words, ['shield', 'defender', 'guardian', 'paladin', 'protect']);
    const hasCape = this.hasAnyKeyword(words, ['cape', 'cloak', 'hero', 'super', 'flowing']);
    const hasAura = this.hasAnyKeyword(words, ['aura', 'glow', 'magical', 'mystic', 'enchant', 'spirit', 'ghost']);

    // Build stats based on archetype
    const stats = this.buildStats(archetype, rng);

    // Skin color: robots/mechs get metallic, others get skin tones or match element
    let skinColor;
    if (this.hasAnyKeyword(words, ['robot', 'mech', 'mechanical', 'cyborg', 'android'])) {
      skinColor = '#888899';
    } else if (this.hasAnyKeyword(words, ['dragon', 'lizard', 'demon', 'undead', 'skeleton'])) {
      skinColor = primaryColor;
    } else {
      const skinTones = ['#f5d0a9', '#d4a574', '#c68642', '#8d5524', '#f0c8a0', '#e8b88a'];
      skinColor = skinTones[Math.floor(rng() * skinTones.length)];
    }

    // Body dimensions based on archetype
    let bodyWidth, bodyHeight, headSize, legLength, armLength;
    switch (archetype) {
      case 'tank':
        bodyWidth = 16; bodyHeight = 18; headSize = 13; legLength = 10; armLength = 11;
        break;
      case 'fast':
        bodyWidth = 10; bodyHeight = 14; headSize = 10; legLength = 12; armLength = 10;
        break;
      case 'mage':
        bodyWidth = 11; bodyHeight = 15; headSize = 12; legLength = 10; armLength = 9;
        break;
      default:
        bodyWidth = 12; bodyHeight = 16; headSize = 11; legLength = 10; armLength = 10;
    }

    // Build the character config
    const config = {
      name,
      prompt,
      archetype,
      element,

      // Colors
      bodyColor: primaryColor,
      accentColor,
      skinColor,
      hairColor: accentColor,
      eyeColor: '#ffffff',
      pupilColor: '#000000',
      effectColor,
      legColor: darken(primaryColor, 0.2),
      armColor: skinColor,
      shoeColor: darken(primaryColor, 0.35),
      wingColor: lighten(accentColor, 0.2),
      tailColor: primaryColor,
      shieldColor: '#888899',
      capeColor: accentColor,
      weaponColor: '#ccccdd',

      // Body shape
      bodyWidth, bodyHeight, headSize, legLength, armLength,
      headShape,
      bodyPattern,
      hairStyle,

      // Accessories
      weapon,
      hasWings,
      hasTail,
      hasShield,
      hasCape,
      hasAura,

      // Element type for special attack animation
      specialType: element,

      // Stats
      ...stats,

      // Moveset
      moves: this.generateMoves(name, element, weapon, archetype)
    };

    // Generate all sprite animations
    config.sprites = this.spriteGen.generateAllSprites(config);

    return config;
  }

  // Generate a random CPU opponent
  generateOpponent(playerConfig) {
    const opponents = [
      { prompt: 'dark shadow ninja with claws and a hood', name: 'Shade' },
      { prompt: 'fire dragon warrior with horns and wings breathes flames', name: 'Pyrax' },
      { prompt: 'ice knight in heavy armor with a sword and shield', name: 'Glacius' },
      { prompt: 'lightning fast robot with electric powers and spiky hair', name: 'Voltron' },
      { prompt: 'purple wizard with a magical staff and flowing robes aura', name: 'Malakar' },
      { prompt: 'green nature monk with a tail martial arts fighter', name: 'Verdant' },
      { prompt: 'golden armored paladin with a cape and holy light shield', name: 'Solaris' },
      { prompt: 'red demon with horns and dark fire claws evil', name: 'Infernus' }
    ];

    // Pick one that doesn't match the player's element
    const choices = opponents.filter(o => {
      const words = o.prompt.split(/\s+/);
      const elem = this.findMatch(words, this.elementKeywords);
      return elem !== playerConfig.element;
    });

    const pick = randChoice(choices.length > 0 ? choices : opponents);
    return this.generate(pick.prompt, pick.name);
  }

  // === Helper methods ===

  findMatch(words, mapping) {
    for (const w of words) {
      if (mapping[w]) return mapping[w];
    }
    return null;
  }

  findColor(words) {
    for (const w of words) {
      if (this.colorKeywords[w]) return this.colorKeywords[w];
    }
    return null;
  }

  findSecondaryColor(words, primary) {
    let found = false;
    for (const w of words) {
      if (this.colorKeywords[w]) {
        if (found && this.colorKeywords[w] !== primary) {
          return this.colorKeywords[w];
        }
        found = true;
      }
    }
    // Default: complementary shade
    return lighten(primary, 0.3);
  }

  hasKeyword(words, keywords) {
    return words.some(w => keywords.includes(w));
  }

  hasAnyKeyword(words, keywords) {
    return words.some(w => keywords.some(kw => w.includes(kw)));
  }

  defaultColorForElement(element) {
    const map = {
      fire: '#cc3311', ice: '#4488cc', lightning: '#ddaa00',
      dark: '#442266', energy: '#44aa44'
    };
    return map[element] || '#667788';
  }

  effectColorForElement(element) {
    const map = {
      fire: '#ff6622', ice: '#88ddff', lightning: '#ffee44',
      dark: '#8844cc', energy: '#66ff88'
    };
    return map[element] || '#ffaa00';
  }

  randomHair(rng) {
    const styles = ['spiky', 'long', 'short', 'mohawk'];
    return styles[Math.floor(rng() * styles.length)];
  }

  defaultPattern(archetype) {
    const map = { tank: 'armor', mage: 'robe', fast: 'vest', balanced: 'stripe' };
    return map[archetype] || 'stripe';
  }

  buildStats(archetype, rng) {
    const base = { hp: 100, speed: 4, jumpForce: 12, weight: 1, attackPower: 10, defense: 5 };
    switch (archetype) {
      case 'tank':
        base.hp = 130; base.speed = 3; base.weight = 1.3;
        base.attackPower = 12; base.defense = 8;
        break;
      case 'fast':
        base.hp = 80; base.speed = 5.5; base.jumpForce = 14;
        base.weight = 0.7; base.attackPower = 8; base.defense = 3;
        break;
      case 'mage':
        base.hp = 85; base.speed = 3.5; base.jumpForce = 11;
        base.weight = 0.85; base.attackPower = 14; base.defense = 3;
        break;
      default: // balanced
        base.hp = 100; base.speed = 4; base.jumpForce = 12;
        base.weight = 1; base.attackPower = 10; base.defense = 5;
    }
    // Slight randomness
    base.hp += Math.round((rng() - 0.5) * 10);
    base.speed += (rng() - 0.5) * 0.5;
    base.attackPower += Math.round((rng() - 0.5) * 2);
    return base;
  }

  generateMoves(name, element, weapon, archetype) {
    const moveNames = {
      fire: { special: 'Inferno Blast', punch: 'Flame Fist', kick: 'Fire Sweep' },
      ice: { special: 'Frost Nova', punch: 'Ice Strike', kick: 'Frozen Kick' },
      lightning: { special: 'Thunder Bolt', punch: 'Shock Punch', kick: 'Lightning Kick' },
      dark: { special: 'Shadow Burst', punch: 'Dark Claw', kick: 'Void Strike' },
      energy: { special: 'Power Wave', punch: 'Spirit Fist', kick: 'Force Kick' }
    };

    const moves = moveNames[element] || moveNames.energy;

    return {
      punch: { name: moves.punch, damage: 8, knockback: 3, startup: 3, recovery: 8 },
      kick: { name: moves.kick, damage: 10, knockback: 5, startup: 5, recovery: 12 },
      special: {
        name: moves.special,
        damage: archetype === 'mage' ? 18 : 14,
        knockback: 8,
        startup: 10,
        recovery: 20,
        range: archetype === 'mage' ? 120 : 80
      }
    };
  }
}

// Preset character definitions
const PRESETS = {
  ninja: {
    prompt: 'dark shadow ninja with hood and claws fast agile assassin with a tail',
    name: 'Shadow'
  },
  robot: {
    prompt: 'blue steel mech robot with electric lightning powers round head armored heavy tank',
    name: 'MK-7'
  },
  wizard: {
    prompt: 'red fire wizard with long flowing robe staff magical aura flame spiky hair',
    name: 'Pyrus'
  },
  knight: {
    prompt: 'ice blue knight in heavy armor with sword shield cape frost powers',
    name: 'Glacius'
  }
};
