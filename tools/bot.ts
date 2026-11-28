// Fait jouer le pilote automatique une partie complète en simulation pure.
// Usage : npx tsx tools/bot.ts [terre] [héros] [graine] [rangs boutique 0..max]
import { autopilot, bestChoice } from '../src/bot/autopilot';
import { createWorld } from '../src/sim/create';
import { chooseOffer, closeChest } from '../src/sim/levelup';
import { step } from '../src/sim/step';
import { SHOP } from '../src/data/shop';
import { formatTime } from '../src/core/math';

const [stage = 'prairie', hero = 'mielle', seedS = '1', shopS = '0'] = process.argv.slice(2);
const shopLevel = Number(shopS);
const shopRanks = Object.fromEntries(SHOP.filter((s) => s.id !== 'malediction').map((s) => [s.id, Math.min(s.maxRank, shopLevel)]));
const w = createWorld({ seed: Number(seedS), stage, hero, shopRanks, unlocked: ['reine', 'bourdon'] });
const t0 = Date.now();
let lastMin = -1;
let maxEnemies = 0;
while (w.phase !== 'dead' && w.phase !== 'victory' && w.time < 960) {
  if (w.phase === 'levelup') chooseOffer(w, bestChoice(w));
  else if (w.phase === 'chest') closeChest(w);
  else step(w, autopilot(w));
  w.events.length = 0;
  maxEnemies = Math.max(maxEnemies, w.enemies.length);
  const m = Math.floor(w.time / 60);
  if (m !== lastMin) {
    lastMin = m;
    console.log(`${formatTime(w.time)} niv ${w.player.level} pv ${Math.round(w.player.hp)}/${w.player.stats.maxHp} ennemis ${w.enemies.length} tués ${w.kills} armes ${w.player.weapons.map((o) => o.id + o.level).join(',')}`);
  }
}
console.log(`FIN ${w.phase} à ${formatTime(w.time)} niv ${w.player.level} tués ${w.kills} miel ${Math.round(w.gold)} boss ${w.bossesKilled.join(',')} évos ${w.evolutions.join(',')} maxEnnemis ${maxEnemies} (${Date.now() - t0} ms)`);
console.log('passifs', w.player.passives.map((p) => p.id + p.level).join(','));
