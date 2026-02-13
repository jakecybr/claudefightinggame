// ==========================================
// Main entry point - ties everything together
// ==========================================

const canvas = document.getElementById('gameCanvas');
const charGen = new CharacterGenerator();
let game = new Game(canvas);
let playerConfig = null;
let cpuConfig = null;

// ---- Character creation ----

function generateCharacter() {
  const prompt = document.getElementById('charPrompt').value.trim();
  const name = document.getElementById('charName').value.trim() || 'Fighter';

  if (!prompt) {
    document.getElementById('charPrompt').style.borderColor = '#e94560';
    document.getElementById('charPrompt').placeholder = 'Please describe your character!';
    return;
  }

  // Show generating status
  document.getElementById('generateBtn').style.display = 'none';
  document.getElementById('generatingStatus').classList.remove('hidden');

  // Use setTimeout to let the UI update before heavy generation
  setTimeout(() => {
    playerConfig = charGen.generate(prompt, name);
    cpuConfig = charGen.generateOpponent(playerConfig);
    showFightIntro();
  }, 100);
}

function loadPreset(presetKey) {
  const preset = PRESETS[presetKey];
  if (!preset) return;

  document.getElementById('generateBtn').style.display = 'none';
  document.getElementById('generatingStatus').classList.remove('hidden');

  setTimeout(() => {
    playerConfig = charGen.generate(preset.prompt, preset.name);
    cpuConfig = charGen.generateOpponent(playerConfig);
    showFightIntro();
  }, 100);
}

function showFightIntro() {
  document.getElementById('creationModal').classList.add('hidden');
  document.getElementById('generatingStatus').classList.add('hidden');
  document.getElementById('generateBtn').style.display = '';

  const intro = document.getElementById('fightIntro');
  intro.classList.remove('hidden');

  // Show fighter previews
  showFighterPreview('p1Preview', playerConfig);
  showFighterPreview('p2Preview', cpuConfig);
}

function showFighterPreview(containerId, config) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  // Show idle frame enlarged
  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = 128;
  previewCanvas.height = 128;
  const pctx = previewCanvas.getContext('2d');
  pctx.imageSmoothingEnabled = false;

  if (config.sprites.idle && config.sprites.idle[0]) {
    pctx.drawImage(config.sprites.idle[0], 0, 0, 128, 128);
  }

  container.appendChild(previewCanvas);

  const nameEl = document.createElement('div');
  nameEl.className = 'name';
  nameEl.textContent = config.name;
  container.appendChild(nameEl);

  const typeEl = document.createElement('div');
  typeEl.style.cssText = 'color: #888; font-size: 12px; text-transform: uppercase;';
  typeEl.textContent = `${config.element} ${config.archetype}`;
  container.appendChild(typeEl);
}

// ---- Fight ----

function startFight() {
  document.getElementById('fightIntro').classList.add('hidden');
  game = new Game(canvas);
  game.startFight(playerConfig, cpuConfig);
  // Game loop is already running
}

function rematch() {
  document.getElementById('gameOver').classList.add('hidden');
  game = new Game(canvas);
  game.startFight(playerConfig, cpuConfig);
}

function newCharacter() {
  document.getElementById('gameOver').classList.add('hidden');
  document.getElementById('creationModal').classList.remove('hidden');
  game = new Game(canvas);
  playerConfig = null;
  cpuConfig = null;
}

// ---- Main game loop ----

function gameLoop() {
  game.update();
  game.draw();
  requestAnimationFrame(gameLoop);
}

// Start the loop
requestAnimationFrame(gameLoop);
