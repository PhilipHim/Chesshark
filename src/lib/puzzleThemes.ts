export const LEVEL_COUNT = 20;
export const PUZZLES_PER_LEVEL = 5;
export const PASS_SCORE = 3;

export type ThemeGroup = "Checkmates" | "Tactics" | "Endgames" | "Technique";

export const THEMES: { id: string; name: string; blurb: string; group: ThemeGroup }[] = [
  { id: "mateIn1", name: "Mate in 1", blurb: "One move, game over. Train your eye for the final blow.", group: "Checkmates" },
  { id: "mateIn2", name: "Mate in 2", blurb: "Force the king into a net with a two-move combination.", group: "Checkmates" },
  { id: "mateIn3", name: "Mate in 3", blurb: "Longer mating attacks that need precise calculation.", group: "Checkmates" },
  { id: "backRankMate", name: "Back Rank", blurb: "Punish a king stuck behind its own pawns.", group: "Checkmates" },
  { id: "smotheredMate", name: "Smothered Mate", blurb: "A knight mates a king boxed in by its own pieces.", group: "Checkmates" },
  { id: "fork", name: "Fork", blurb: "One piece attacks two targets at once.", group: "Tactics" },
  { id: "pin", name: "Pin", blurb: "Freeze a piece that cannot move without exposing something bigger.", group: "Tactics" },
  { id: "skewer", name: "Skewer", blurb: "Attack a valuable piece and win the one hiding behind it.", group: "Tactics" },
  { id: "discoveredAttack", name: "Discovered Attack", blurb: "Move one piece to unleash another.", group: "Tactics" },
  { id: "doubleCheck", name: "Double Check", blurb: "Two checks at once. The king must run.", group: "Tactics" },
  { id: "hangingPiece", name: "Hanging Piece", blurb: "Spot the undefended piece and take it.", group: "Tactics" },
  { id: "trappedPiece", name: "Trapped Piece", blurb: "Catch a piece that has no safe square left.", group: "Tactics" },
  { id: "sacrifice", name: "Sacrifice", blurb: "Give material now to win more later.", group: "Tactics" },
  { id: "deflection", name: "Deflection", blurb: "Pull a defender away from its duty.", group: "Tactics" },
  { id: "attraction", name: "Attraction", blurb: "Lure a piece onto a square where it gets hit.", group: "Tactics" },
  { id: "promotion", name: "Promotion", blurb: "Push the pawn through and make a new queen.", group: "Endgames" },
  { id: "endgame", name: "Endgame", blurb: "Few pieces, exact moves. Convert or hold.", group: "Endgames" },
  { id: "rookEndgame", name: "Rook Endgame", blurb: "The most common endgame. Learn the key techniques.", group: "Endgames" },
  { id: "pawnEndgame", name: "Pawn Endgame", blurb: "King activity and counting tempo decide everything.", group: "Endgames" },
  { id: "defensiveMove", name: "Defense", blurb: "Find the only move that keeps you alive.", group: "Technique" },
];

export const themeById = (id: string) => THEMES.find((t) => t.id === id);
