import type { Lesson } from "./types";

export const lessons: Lesson[] = [
  {
    slug: "denkroutine",
    phase: "mittelspiel",
    title: "Die Denkroutine gegen Patzer",
    tagline: "Schachs, Schlagzüge, Drohungen: vor jedem Zug.",
    sections: [
      {
        title: "Warum du Figuren einstellst",
        text: "Die meisten Partien auf deinem Niveau werden nicht durch tiefe Strategie entschieden, sondern durch eine Figur, die einfach hängt. Das passiert nicht, weil du es nicht siehst, sondern weil du nicht hinschaust. Die Lösung ist eine feste Routine, die du vor JEDEM Zug durchgehst.",
      },
      {
        title: "Schritt 1: Was will der Gegner?",
        text: "Frag dich nach dem gegnerischen Zug: Was greift die Figur jetzt an? Welche Linie hat sich geöffnet? Droht ein Schach oder ein Schlagzug? Erst wenn du die Drohung kennst, suchst du deinen eigenen Zug.",
      },
      {
        title: "Schritt 2: Schachs, Schlagzüge, Drohungen",
        text: "Geh bei dir selbst die forcierenden Züge durch, und zwar in dieser Reihenfolge: Welche Schachs habe ich? Welche Figuren kann ich schlagen? Womit kann ich etwas angreifen? Taktik versteckt sich fast immer in einem dieser drei.",
      },
      {
        title: "Schritt 3: Der Blunder-Check",
        text: "Bevor du ziehst, stell dir vor, der Zug ist gemacht. Was kann der Gegner jetzt schlagen? Steht eine Figur ungedeckt? Habe ich eine Figur weggezogen, die etwas anderes gedeckt hat? Dieser eine Blick verhindert die Hälfte deiner Patzer.",
      },
    ],
    exercises: [
      {
        fen: "r1b1kbnr/pppp1ppp/2n5/4p3/3qP3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 0 4",
        prompt: "Schwarz hat gerade seine Dame nach d4 gezogen. Was hat er übersehen?",
        solution: ["f3d4"],
        explanation: "Die Dame auf d4 ist ungedeckt und steht im Angriffsbereich deines Springers f3. Sxd4 gewinnt die Dame. Genau deshalb fragst du dich nach jedem gegnerischen Zug: Kann ich etwas schlagen?",
      },
      {
        fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",
        prompt: "Weiß am Zug. Schau zuerst nach Schachs.",
        solution: ["d1d8"],
        explanation: "Td8 ist Matt auf der Grundreihe. Die eigenen Bauern auf f7, g7 und h7 nehmen dem König die Fluchtfelder. Deshalb machen starke Spieler im Mittelspiel oft ein Luftloch mit h3 oder h6.",
      },
    ],
  },
  {
    slug: "taktik",
    phase: "mittelspiel",
    title: "Taktik-Grundmuster",
    tagline: "Gabel, Fesselung und Spieß erkennen.",
    sections: [
      {
        title: "Die Gabel",
        text: "Eine Figur greift zwei gegnerische Figuren gleichzeitig an. Der Gegner kann nur eine retten. Am gefährlichsten ist der Springer, weil er um die Ecke springt und Damen und Türme oft nicht damit rechnen. Achte besonders auf Springerfelder, die König und Dame gleichzeitig treffen.",
      },
      {
        title: "Die Fesselung",
        text: "Eine Figur darf nicht wegziehen, weil dahinter eine wertvollere Figur steht. Ist dahinter der König, darf sie gar nicht ziehen. Gefesselte Figuren sind gute Angriffsziele: Greif sie ein zweites Mal an, zum Beispiel mit einem Bauern.",
      },
      {
        title: "Der Spieß",
        text: "Das Gegenteil der Fesselung: Die wertvollere Figur steht vorne, muss ausweichen, und du schlägst die Figur dahinter. Typisch ist ein Schach mit Turm oder Läufer, hinter dem König steht die Dame.",
      },
    ],
    exercises: [
      {
        fen: "q3k3/8/8/1N6/8/8/8/4K3 w - - 0 1",
        prompt: "Finde die Gabel.",
        solution: ["b5c7"],
        explanation: "Sc7+ greift gleichzeitig den König auf e8 und die Dame auf a8 an. Schwarz muss den König retten, dann schlägst du die Dame.",
      },
      {
        fen: "q3k3/8/8/8/8/8/8/4K2R w K - 0 1",
        prompt: "König und Dame stehen auf derselben Reihe. Nutze das aus.",
        solution: ["h1h8", "e8d7", "h8a8"],
        explanation: "Th8+ ist ein Spieß: Der König muss weg, und dahinter fällt die Dame auf a8.",
      },
      {
        fen: "4k3/3q4/8/8/P7/8/8/4KB2 w - - 0 1",
        prompt: "Die Dame steht auf derselben Diagonale wie ihr König. Fessle sie.",
        solution: ["f1b5"],
        explanation: "Lb5 fesselt die Dame an den König. Sie darf die Diagonale nicht verlassen und kann nur auf b5 schlagen. Dann nimmt der a-Bauer zurück, und du gewinnst die Dame für einen Läufer.",
      },
    ],
  },
  {
    slug: "koenigsangriff",
    phase: "mittelspiel",
    title: "Angriff auf den König",
    tagline: "Schwache Felder vor dem König finden.",
    sections: [
      {
        title: "Die Schwachpunkte f7 und f2",
        text: "Am Anfang der Partie ist f7 (bei Weiß f2) nur vom König gedeckt. Viele schnelle Siege kommen genau dort zustande. Wenn Dame und Läufer zusammen auf f7 zielen, ist höchste Vorsicht geboten.",
      },
      {
        title: "Nach der Rochade: h7 und g7",
        text: "Nach der kurzen Rochade sind h7 und g7 die Angriffspunkte. Der Läufer auf d3 im London-System zielt genau auf h7. Wenn dort kein Springer auf f6 mehr verteidigt, kommen oft Opfer wie Lxh7+.",
      },
      {
        title: "Mehr Angreifer als Verteidiger",
        text: "Ein Angriff klappt, wenn du in der Nähe des Königs mehr Figuren hast als der Gegner zur Verteidigung. Zähle vor einem Opfer: Wie viele meiner Figuren sind beteiligt, wie viele seiner Figuren können helfen?",
      },
    ],
    exercises: [
      {
        fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
        prompt: "Schwarz hat gerade ...Sf6 gespielt. Weiß am Zug.",
        solution: ["h5f7"],
        explanation: "Dxf7 ist Matt (das Schäfermatt). Die Dame wird vom Läufer c4 gedeckt, und der König kann sie nicht schlagen. Lehre: Gegen Dh5 und Lc4 musst du f7 decken, zum Beispiel mit ...g6 oder ...De7.",
      },
    ],
  },
  {
    slug: "figurenaktivitaet",
    phase: "mittelspiel",
    title: "Gute und schlechte Figuren",
    tagline: "Welche Figur ist deine schlechteste? Verbessere sie.",
    sections: [
      {
        title: "Die schlechteste Figur verbessern",
        text: "Wenn du keinen klaren Plan hast, such deine am schlechtesten stehende Figur und überleg, wie sie ins Spiel kommt. Ein Springer am Rand, ein Turm, der noch auf a1 steht, oder ein Läufer hinter den eigenen Bauern sind typische Kandidaten.",
      },
      {
        title: "Guter und schlechter Läufer",
        text: "Ein Läufer ist schlecht, wenn deine eigenen Bauern auf seiner Feldfarbe stehen und ihn blockieren. Darum bringt man im London-System und im Caro-Kann den Läufer heraus, BEVOR man e3 oder e6 spielt.",
      },
      {
        title: "Vorposten für Springer",
        text: "Ein Feld, das kein gegnerischer Bauer mehr angreifen kann, ist ein Vorposten. Ein Springer auf so einem Feld, zum Beispiel e5 oder d5, ist oft stärker als ein Turm.",
      },
    ],
    exercises: [],
  },
  {
    slug: "damenmatt",
    phase: "endspiel",
    title: "Matt mit der Dame",
    tagline: "König und Dame gegen König sicher gewinnen.",
    sections: [
      {
        title: "Der Plan",
        text: "Treib den gegnerischen König mit der Dame an den Rand, indem du ihm Reihe für Reihe den Platz nimmst. Die Dame hält dabei einen Springerzug Abstand zum König. Dann holst du deinen eigenen König heran und setzt matt.",
      },
      {
        title: "Achtung Patt",
        text: "Der häufigste Fehler: Der König hat keinen Zug mehr, steht aber nicht im Schach. Das ist Patt und damit Remis. Prüfe vor jedem Damenzug, ob der König noch ein Feld hat.",
      },
    ],
    exercises: [
      {
        fen: "7k/8/6K1/8/8/8/8/1Q6 w - - 0 1",
        prompt: "Setze in einem Zug matt.",
        solution: ["b1b8"],
        explanation: "Db8 ist Matt. Die Dame kontrolliert die 8. Reihe, dein König auf g6 nimmt g7 und h7.",
      },
    ],
  },
  {
    slug: "turmmatt",
    phase: "endspiel",
    title: "Das Treppenmatt",
    tagline: "Zwei Türme schieben den König an den Rand.",
    sections: [
      {
        title: "So funktioniert es",
        text: "Ein Turm sperrt eine Reihe ab, der andere gibt auf der nächsten Reihe Schach. Dann springt der hintere Turm nach vorne. So steigt der König Stufe für Stufe ab, bis er am Rand matt ist. Wenn der König einem Turm zu nahe kommt, zieh den Turm weit weg auf die andere Seite des Bretts.",
      },
    ],
    exercises: [
      {
        fen: "6k1/R7/1R6/8/8/8/8/4K3 w - - 0 1",
        prompt: "Der Turm auf a7 sperrt die 7. Reihe. Setze matt.",
        solution: ["b6b8"],
        explanation: "Tb8 ist Matt. Der König kann nicht auf die 7. Reihe, weil der Turm a7 sie kontrolliert.",
      },
    ],
  },
  {
    slug: "bauernendspiel",
    phase: "endspiel",
    title: "Bauernendspiele: Quadrat und Opposition",
    tagline: "Zwei Regeln, mit denen du fast jedes Bauernendspiel verstehst.",
    sections: [
      {
        title: "Die Quadratregel",
        text: "Zeichne gedanklich ein Quadrat vom Bauern bis zur Umwandlungsreihe. Kann der gegnerische König in dieses Quadrat hineinziehen, holt er den Bauern ein. Wenn nicht, läuft der Bauer durch. Achtung: Von der Grundreihe darf der Bauer zwei Felder ziehen, dann wird das Quadrat kleiner.",
      },
      {
        title: "Die Opposition",
        text: "Zwei Könige stehen sich mit einem Feld Abstand gegenüber. Wer NICHT am Zug ist, hat die Opposition, denn der andere muss zur Seite weichen. Im Endspiel König und Bauer gegen König entscheidet die Opposition oft über Sieg oder Remis.",
      },
      {
        title: "König vor den Bauern",
        text: "Faustregel: Dein König gehört VOR den eigenen Bauern, nicht dahinter. Steht er zwei Felder vor dem Bauern, gewinnst du fast immer.",
      },
    ],
    exercises: [
      {
        fen: "8/8/8/k7/8/8/6P1/K7 w - - 0 1",
        prompt: "Dein König ist zu weit weg. Kann der Bauer allein durchlaufen? Finde den einzigen Gewinnzug.",
        solution: ["g2g4"],
        explanation: "g4! Mit dem Doppelschritt springt der Bauer aus dem Quadrat des schwarzen Königs (g4 bis c8). Schwarz kommt einen Zug zu spät, und der Bauer wird zur Dame. Nach g3 könnte der König mit Kb5 ins Quadrat und den Bauern einholen. Das wäre Remis.",
      },
    ],
  },
];
