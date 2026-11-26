import type { Lesson } from "./types";

export const lessons: Lesson[] = [
  {
    slug: "denkroutine",
    phase: "mittelspiel",
    title: "A Thinking Routine Against Blunders",
    tagline: "Checks, captures, threats: before every move.",
    sections: [
      {
        title: "Why you hang pieces",
        text: "Most games at your level are not decided by deep strategy. They are decided by a piece that is simply hanging. That happens not because you can't see it, but because you don't look. The fix is a fixed routine you go through before EVERY move.",
      },
      {
        title: "Step 1: What does your opponent want?",
        text: "After your opponent moves, ask yourself: What does that piece attack now? Which line just opened? Is there a check or a capture coming? Only once you know the threat do you look for your own move.",
      },
      {
        title: "Step 2: Checks, captures, threats",
        text: "Go through your own forcing moves in this order: What checks do I have? Which pieces can I capture? What can I attack? Tactics almost always hide in one of these three.",
      },
      {
        title: "Step 3: The blunder check",
        text: "Before you move, imagine the move is already played. What can your opponent capture now? Is a piece left undefended? Did you move a piece that was guarding something else? This one look prevents half of your blunders.",
      },
    ],
    exercises: [
      {
        fen: "r1b1kbnr/pppp1ppp/2n5/4p3/3qP3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 0 4",
        prompt: "Black just moved the queen to d4. What did Black miss?",
        solution: ["f3d4"],
        explanation: "The queen on d4 is undefended and sits in range of your knight on f3. Nxd4 wins the queen. This is exactly why you ask after every opponent move: Can I capture something?",
      },
      {
        fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",
        prompt: "White to move. Look for checks first.",
        solution: ["d1d8"],
        explanation: "Rd8 is mate on the back rank. Black's own pawns on f7, g7 and h7 take away the king's escape squares. That is why strong players often make a little escape square with h3 or h6 in the middlegame.",
      },
    ],
  },
  {
    slug: "taktik",
    phase: "mittelspiel",
    title: "Basic Tactical Patterns",
    tagline: "Spot forks, pins and skewers.",
    sections: [
      {
        title: "The fork",
        text: "One piece attacks two enemy pieces at once. Your opponent can only save one. The knight is the most dangerous forker, because it jumps around corners and queens and rooks often don't see it coming. Watch for knight squares that hit the king and queen at the same time.",
      },
      {
        title: "The pin",
        text: "A piece can't move away because a more valuable piece stands behind it. If the king is behind it, it can't move at all. Pinned pieces make great targets: attack them a second time, for example with a pawn.",
      },
      {
        title: "The skewer",
        text: "The opposite of a pin: the more valuable piece is in front, has to move away, and you capture the piece behind it. A typical example is a check with a rook or bishop where the queen stands behind the king.",
      },
    ],
    exercises: [
      {
        fen: "q3k3/8/8/1N6/8/8/8/4K3 w - - 0 1",
        prompt: "Find the fork.",
        solution: ["b5c7"],
        explanation: "Nc7+ attacks the king on e8 and the queen on a8 at the same time. Black has to save the king, then you take the queen.",
      },
      {
        fen: "q3k3/8/8/8/8/8/8/4K2R w K - 0 1",
        prompt: "The king and queen are on the same rank. Use that.",
        solution: ["h1h8", "e8d7", "h8a8"],
        explanation: "Rh8+ is a skewer: the king has to move, and the queen on a8 behind it falls.",
      },
      {
        fen: "4k3/3q4/8/8/P7/8/8/4KB2 w - - 0 1",
        prompt: "The queen is on the same diagonal as her king. Pin her.",
        solution: ["f1b5"],
        explanation: "Bb5 pins the queen to the king. She can't leave the diagonal and can only capture on b5. Then the a-pawn takes back, and you win the queen for a bishop.",
      },
    ],
  },
  {
    slug: "koenigsangriff",
    phase: "mittelspiel",
    title: "Attacking the King",
    tagline: "Find the weak squares in front of the king.",
    sections: [
      {
        title: "The weak points f7 and f2",
        text: "At the start of the game, f7 (f2 for White) is defended only by the king. Many quick wins happen right there. When the queen and bishop both aim at f7, be very careful.",
      },
      {
        title: "After castling: h7 and g7",
        text: "After castling kingside, h7 and g7 are the targets. The bishop on d3 in the London System aims straight at h7. If no knight on f6 defends anymore, sacrifices like Bxh7+ often follow.",
      },
      {
        title: "More attackers than defenders",
        text: "An attack works when you have more pieces near the king than your opponent has defenders. Count before you sacrifice: How many of my pieces are involved, and how many of theirs can help?",
      },
    ],
    exercises: [
      {
        fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
        prompt: "Black just played ...Nf6. White to move.",
        solution: ["h5f7"],
        explanation: "Qxf7 is mate (Scholar's Mate). The queen is protected by the bishop on c4, so the king can't take her. The lesson: against Qh5 and Bc4 you must cover f7, for example with ...g6 or ...Qe7.",
      },
    ],
  },
  {
    slug: "figurenaktivitaet",
    phase: "mittelspiel",
    title: "Good and Bad Pieces",
    tagline: "Which is your worst piece? Improve it.",
    sections: [
      {
        title: "Improve your worst piece",
        text: "When you don't have a clear plan, find your worst placed piece and think about how to bring it into play. A knight on the rim, a rook still on a1, or a bishop stuck behind your own pawns are typical candidates.",
      },
      {
        title: "Good and bad bishops",
        text: "A bishop is bad when your own pawns stand on its color and block it. That is why in the London System and the Caro-Kann you bring the bishop out BEFORE you play e3 or e6.",
      },
      {
        title: "Outposts for knights",
        text: "A square that no enemy pawn can attack anymore is an outpost. A knight on such a square, for example e5 or d5, is often stronger than a rook.",
      },
    ],
    exercises: [],
  },
  {
    slug: "damenmatt",
    phase: "endspiel",
    title: "Checkmate with the Queen",
    tagline: "Win king and queen against king every time.",
    sections: [
      {
        title: "The plan",
        text: "Use your queen to push the enemy king to the edge, taking away space one rank at a time. Keep the queen a knight's move away from the king. Then bring your own king closer and deliver mate.",
      },
      {
        title: "Watch out for stalemate",
        text: "The most common mistake: the king has no moves left but is not in check. That is stalemate, which means a draw. Before every queen move, check that the king still has a square.",
      },
    ],
    exercises: [
      {
        fen: "7k/8/6K1/8/8/8/8/1Q6 w - - 0 1",
        prompt: "Mate in one.",
        solution: ["b1b8"],
        explanation: "Qb8 is mate. The queen controls the 8th rank, and your king on g6 covers g7 and h7.",
      },
    ],
  },
  {
    slug: "turmmatt",
    phase: "endspiel",
    title: "The Ladder Mate",
    tagline: "Two rooks push the king to the edge.",
    sections: [
      {
        title: "How it works",
        text: "One rook cuts off a rank, the other gives check on the next rank. Then the back rook jumps ahead. This way the king steps down one rank at a time until it gets mated on the edge. If the king gets too close to a rook, move that rook far away to the other side of the board.",
      },
    ],
    exercises: [
      {
        fen: "6k1/R7/1R6/8/8/8/8/4K3 w - - 0 1",
        prompt: "The rook on a7 cuts off the 7th rank. Deliver mate.",
        solution: ["b6b8"],
        explanation: "Rb8 is mate. The king can't go to the 7th rank because the rook on a7 controls it.",
      },
    ],
  },
  {
    slug: "bauernendspiel",
    phase: "endspiel",
    title: "Pawn Endgames: The Square and the Opposition",
    tagline: "Two rules that help you understand almost every pawn endgame.",
    sections: [
      {
        title: "The rule of the square",
        text: "Picture a square from the pawn to its promotion rank. If the enemy king can step into that square, it catches the pawn. If not, the pawn promotes. Careful: from its starting rank the pawn can move two squares, which makes the square smaller.",
      },
      {
        title: "The opposition",
        text: "Two kings face each other with one square between them. The side NOT to move has the opposition, because the other king has to step aside. In king and pawn against king, the opposition often decides between a win and a draw.",
      },
      {
        title: "King in front of the pawn",
        text: "Rule of thumb: your king belongs IN FRONT of your pawn, not behind it. If it stands two squares in front of the pawn, you almost always win.",
      },
    ],
    exercises: [
      {
        fen: "8/8/8/k7/8/8/6P1/K7 w - - 0 1",
        prompt: "Your king is too far away. Can the pawn promote on its own? Find the only winning move.",
        solution: ["g2g4"],
        explanation: "g4! With the double step the pawn jumps out of the black king's square (g4 to c8). Black is one move too late, and the pawn becomes a queen. After g3 the king could step into the square with Kb5 and catch the pawn. That would be a draw.",
      },
    ],
  },
];
