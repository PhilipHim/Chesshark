import type { Course } from "../types";

export const italian: Course = {
  slug: "italienisch",
  name: "Italian Game",
  side: "w",
  tagline: "Fast development, with the bishop aiming early at the weak square next to the black king.",
  about:
    "White develops quickly and aims the bishop at f7, the weakest point in Black's camp. Today it is usually played calmly with c3 and d3, building up slowly. This opening is worth understanding even if you don't play it, because it shows the basic principles: center, development, castling.",
  plans: [
    "The bishop on c4 aims at f7.",
    "With c3 and d4 you build a big center over time.",
    "In the middlegame the knight often travels via d2, f1 and g3 to the kingside.",
  ],
  lines: [
    {
      id: "it-giuoco",
      name: "Giuoco Pianissimo",
      intro: "The calm modern main line.",
      steps: [
        { san: "e4", note: "Center control and open lines for the queen and bishop." },
        { san: "e5", note: "Black mirrors and holds the center." },
        { san: "Nf3", note: "The knight attacks e5 and develops with tempo." },
        { san: "Nc6", note: "Black defends e5." },
        { san: "Bc4", note: "The bishop aims at f7." },
        { san: "Bc5", note: "Black does the same and aims at f2." },
        { san: "c3", note: "Prepares d4 and later gives the c4 bishop a retreat square on c2." },
        { san: "Nf6", note: "Black attacks e4." },
        { san: "d3", note: "Calmly defended. White goes for a slow buildup instead of quick tactics." },
        { san: "d6", note: "" },
        { san: "O-O", note: "The king is safe, and the rook heads toward the center." },
        { san: "O-O", note: "Both sides are developed. Typical next moves: a4, Re1, Nbd2 and h3." },
      ],
    },
    {
      id: "it-fried-liver",
      kind: "trap",
      name: "Warning: the attack on f7 (Fried Liver)",
      intro: "What happens when Black recaptures the wrong way in the Two Knights Defense.",
      steps: [
        { san: "e4", note: "" },
        { san: "e5", note: "" },
        { san: "Nf3", note: "" },
        { san: "Nc6", note: "" },
        { san: "Bc4", note: "" },
        { san: "Nf6", note: "The Two Knights Defense." },
        { san: "Ng5", note: "White attacks f7 a second time." },
        { san: "d5", note: "Correct: Black blocks the diagonal." },
        { san: "exd5", note: "" },
        { san: "Nxd5", note: "Inaccurate! This is the position where White has a knight sacrifice (5...Na5 was better)." },
        { san: "Nxf7", note: "The sacrifice: the knight takes on f7 and attacks the queen and rook." },
        { san: "Kxf7", note: "Black has to take." },
        { san: "Qf3+", note: "The queen gives check and, together with the c4 bishop, attacks the knight on d5. The black king has to go to e6 to defend it, and then stands right in the line of fire." },
      ],
    },
  ],
};

export const queensGambit: Course = {
  slug: "damengambit",
  name: "Queen's Gambit",
  side: "w",
  tagline: "White offers a wing pawn to challenge Black's control of the center.",
  about:
    "White offers the c-pawn to lure Black's d5 pawn away from the center. It is not a real gambit, because you almost always win the pawn back. Interesting for you as a London player: instead of Bf4, you can play more actively with c4.",
  plans: [
    "With c4 you attack d5 so Black can't hold the center.",
    "Bg5 pins the knight on f6.",
    "The half-open c-file is a typical target for your rooks.",
  ],
  lines: [
    {
      id: "qg-declined",
      name: "Queen's Gambit Declined",
      intro: "Black holds d5 with e6.",
      steps: [
        { san: "d4", note: "" },
        { san: "d5", note: "" },
        { san: "c4", note: "The Queen's Gambit." },
        { san: "e6", note: "Black declines and supports d5." },
        { san: "Nc3", note: "More pressure on d5." },
        { san: "Nf6", note: "" },
        { san: "Bg5", note: "The bishop pins the knight that defends d5." },
        { san: "Be7", note: "Black breaks the pin." },
        { san: "e3", note: "" },
        { san: "O-O", note: "" },
        { san: "Nf3", note: "Both sides have developed soundly. White often plays Rc1 and cxd5 later (the minority attack with b4-b5)." },
      ],
    },
  ],
};

export const sicilian: Course = {
  slug: "sizilianisch",
  name: "Sicilian Defense",
  side: "b",
  tagline: "Black fights for the center from the wing. Sharp and unbalanced, with chances for both sides.",
  about:
    "Black fights for d4 with the c-pawn instead of playing symmetrically. This leads to unbalanced positions: White often attacks on the kingside, Black on the queenside. Good to know, because as a Caro-Kann player you may sometimes want a change against 1.e4.",
  plans: ["Trading the c-pawn for the d-pawn gives Black an extra center pawn.", "The half-open c-file belongs to Black."],
  lines: [
    {
      id: "sic-najdorf",
      name: "Najdorf Variation",
      intro: "The most famous line.",
      steps: [
        { san: "e4", note: "" },
        { san: "c5", note: "The Sicilian." },
        { san: "Nf3", note: "" },
        { san: "d6", note: "" },
        { san: "d4", note: "White opens the center." },
        { san: "cxd4", note: "Black trades a wing pawn for a center pawn." },
        { san: "Nxd4", note: "" },
        { san: "Nf6", note: "Hitting e4 with tempo." },
        { san: "Nc3", note: "" },
        { san: "a6", note: "The Najdorf: this small pawn move controls b5 and prepares ...e5 or ...b5." },
      ],
    },
  ],
};

export const scandinavian: Course = {
  slug: "skandinavisch",
  name: "Scandinavian Defense",
  side: "b",
  tagline: "Black attacks White's center right away and brings the queen out early.",
  about:
    "Black attacks e4 immediately. After exd5 Qxd5 the queen comes out early, which is usually risky. Here it works, because the queen can step away to a5.",
  plans: ["The queen is safe on a5 and sometimes pins Nc3.", "The c8 bishop goes to f5 or g4 before e6 is played."],
  lines: [
    {
      id: "scan-main",
      name: "Main line with ...Qa5",
      intro: "",
      steps: [
        { san: "e4", note: "" },
        { san: "d5", note: "The Scandinavian." },
        { san: "exd5", note: "" },
        { san: "Qxd5", note: "The queen takes back." },
        { san: "Nc3", note: "White develops with tempo on the queen." },
        { san: "Qa5", note: "The queen steps away to a safe square." },
        { san: "d4", note: "" },
        { san: "Nf6", note: "" },
        { san: "Nf3", note: "" },
        { san: "c6", note: "Gives the queen a retreat square on c7 and controls d5 and b5." },
        { san: "Bc4", note: "" },
        { san: "Bf5", note: "The bishop comes out before e6. It is the same idea as in the Caro-Kann." },
      ],
    },
  ],
};
