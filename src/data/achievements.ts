export interface RunSummary {
  stage: string;
  hero: string;
  time: number;
  victory: boolean;
  kills: number;
  level: number;
  gold: number;
  bossesKilled: string[];
  evolutions: string[];
  maxWeapons: number;
  noHitMinute: boolean;
}

export interface Lifetime {
  kills: number;
  runs: number;
  victories: number;
  bestTime: Record<string, number>;
  bossesKilled: string[];
  evolutions: string[];
  goldEarned: number;
  bestLevel: number;
  heroWins: string[];
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  reward: string;
  test: (run: RunSummary, life: Lifetime) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'survive_5', name: 'Première veille', desc: 'Survivre 5 minutes.', reward: '', test: (r) => r.time >= 300 },
  { id: 'survive_10', name: 'Nuit blanche', desc: 'Survivre 10 minutes.', reward: 'Débloque Sauge', test: (r) => r.time >= 600 },
  { id: 'reine', name: 'Cendres royales', desc: 'Vaincre la Reine Fanée.', reward: 'Débloque le Rayon de miel', test: (r) => r.bossesKilled.includes('reine') },
  { id: 'bourdon', name: 'Ronces coupées', desc: 'Vaincre le Bourdon de Ronces.', reward: 'Débloque la Faucille de cire', test: (r) => r.bossesKilled.includes('bourdon') },
  { id: 'clear_prairie', name: "Aube sur la prairie", desc: "Terminer la Prairie d'Ambre.", reward: 'Débloque Orin et le Marais Cendré', test: (r) => r.victory && r.stage === 'prairie' },
  { id: 'clear_marais', name: 'La brume se lève', desc: 'Terminer le Marais Cendré.', reward: 'Débloque la Serre de Verre', test: (r) => r.victory && r.stage === 'marais' },
  { id: 'clear_serre', name: 'Verre et lumière', desc: 'Terminer la Serre de Verre.', reward: 'Débloque le Cœur de la Ruche', test: (r) => r.victory && r.stage === 'serre' },
  { id: 'clear_coeur', name: "L'Aube revient", desc: 'Terminer le Cœur de la Ruche.', reward: 'La fin véritable', test: (r) => r.victory && r.stage === 'coeur' },
  { id: 'kills_2000', name: 'Mille et mille', desc: 'Vaincre 2 000 ennemis au total.', reward: 'Débloque Bran', test: (_r, l) => l.kills >= 2000 },
  { id: 'kills_20000', name: 'Fléau de la Nuée', desc: 'Vaincre 20 000 ennemis au total.', reward: '', test: (_r, l) => l.kills >= 20000 },
  { id: 'kills_run_1500', name: 'Moisson', desc: 'Vaincre 1 500 ennemis en une partie.', reward: '', test: (r) => r.kills >= 1500 },
  { id: 'level_30', name: 'Pleine floraison', desc: 'Atteindre le niveau 30.', reward: 'Débloque Tiko', test: (r) => r.level >= 30 },
  { id: 'level_60', name: 'Rayonnant', desc: 'Atteindre le niveau 60.', reward: '', test: (r) => r.level >= 60 },
  { id: 'evo_1', name: 'Métamorphose', desc: 'Faire évoluer une arme.', reward: '', test: (r) => r.evolutions.length >= 1 },
  { id: 'evo_3', name: 'Alchimiste', desc: 'Faire évoluer 3 armes en une partie.', reward: '', test: (r) => r.evolutions.length >= 3 },
  { id: 'evo_all', name: 'Encyclopédie de cire', desc: 'Découvrir les 12 évolutions.', reward: '', test: (_r, l) => l.evolutions.length >= 12 },
  { id: 'arsenal', name: 'Arsenal complet', desc: 'Porter 6 armes à la fois.', reward: '', test: (r) => r.maxWeapons >= 6 },
  { id: 'gold_5000', name: 'Rayons de miel', desc: 'Récolter 5 000 de miel au total.', reward: '', test: (_r, l) => l.goldEarned >= 5000 },
  { id: 'all_heroes', name: 'La garde au complet', desc: 'Gagner une partie avec chaque héros.', reward: '', test: (_r, l) => l.heroWins.length >= 6 },
  { id: 'untouched', name: 'Intouchable', desc: 'Traverser une minute entière sans être touché après 5 minutes.', reward: '', test: (r) => r.noHitMinute },
];
