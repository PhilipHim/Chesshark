import type { Course } from "../types";

export const italian: Course = {
  slug: "italienisch",
  name: "Italienische Partie",
  side: "w",
  tagline: "Schnelle Entwicklung, und der Läufer zielt früh auf den schwachen Punkt neben dem schwarzen König.",
  about:
    "Weiß entwickelt schnell und zielt mit dem Läufer auf f7, den schwächsten Punkt im schwarzen Lager. Heute spielt man meist ruhig mit c3 und d3 und baut langsam auf. Diese Eröffnung lohnt sich zu verstehen, auch wenn du sie selbst nicht spielst, denn sie zeigt die Grundprinzipien: Zentrum, Entwicklung, Rochade.",
  plans: [
    "Der Läufer auf c4 zielt auf f7.",
    "Mit c3 und d4 baust du langfristig ein großes Zentrum.",
    "Im Mittelspiel geht der Springer oft über d2, f1 und g3 an den Königsflügel.",
  ],
  lines: [
    {
      id: "it-giuoco",
      name: "Giuoco Pianissimo",
      intro: "Die ruhige moderne Hauptlinie.",
      steps: [
        { san: "e4", note: "Zentrum und freie Bahn für Dame und Läufer." },
        { san: "e5", note: "Schwarz hält symmetrisch dagegen." },
        { san: "Nf3", note: "Der Springer greift e5 an und entwickelt sich mit Tempo." },
        { san: "Nc6", note: "Schwarz deckt e5." },
        { san: "Bc4", note: "Der Läufer zielt auf f7." },
        { san: "Bc5", note: "Schwarz macht es genauso und zielt auf f2." },
        { san: "c3", note: "Bereitet d4 vor und gibt dem Läufer c4 später ein Rückzugsfeld auf c2." },
        { san: "Nf6", note: "Schwarz greift e4 an." },
        { san: "d3", note: "Ruhig gedeckt. Weiß spielt auf langsamen Aufbau statt auf schnelle Taktik." },
        { san: "d6", note: "" },
        { san: "O-O", note: "Der König ist sicher, und der Turm kommt Richtung Zentrum." },
        { san: "O-O", note: "Beide Seiten sind entwickelt. Typische nächste Züge: a4, Te1, Sbd2 und h3." },
      ],
    },
    {
      id: "it-fried-liver",
      kind: "trap",
      name: "Warnung: der Angriff auf f7 (Fried Liver)",
      intro: "Was passiert, wenn Schwarz in der Zwei-Springer-Verteidigung falsch zurücknimmt.",
      steps: [
        { san: "e4", note: "" },
        { san: "e5", note: "" },
        { san: "Nf3", note: "" },
        { san: "Nc6", note: "" },
        { san: "Bc4", note: "" },
        { san: "Nf6", note: "Die Zwei-Springer-Verteidigung." },
        { san: "Ng5", note: "Weiß greift f7 zum zweiten Mal an." },
        { san: "d5", note: "Richtig: Schwarz blockt die Diagonale." },
        { san: "exd5", note: "" },
        { san: "Nxd5", note: "Ungenau! Das ist die Stellung, in der Weiß ein Springeropfer hat (besser war 5...Sa5)." },
        { san: "Nxf7", note: "Das Opfer: Der Springer schlägt auf f7 und greift Dame und Turm an." },
        { san: "Kxf7", note: "Schwarz muss nehmen." },
        { san: "Qf3+", note: "Die Dame gibt Schach und greift zusammen mit dem Läufer c4 den Springer d5 an. Der schwarze König muss nach e6, um ihn zu decken, und steht dann mitten im Feuer." },
      ],
    },
  ],
};

export const queensGambit: Course = {
  slug: "damengambit",
  name: "Damengambit",
  side: "w",
  tagline: "Weiß bietet einen Flügelbauern an, um Schwarz das Zentrum streitig zu machen.",
  about:
    "Weiß bietet den c-Bauern an, um den schwarzen d5-Bauern vom Zentrum wegzulocken. Es ist kein echtes Gambit, denn den Bauern holt man fast immer zurück. Interessant für dich als London-Spieler: Statt Lf4 kann man mit c4 aktiver spielen.",
  plans: [
    "Mit c4 greifst du d5 an, damit Schwarz das Zentrum nicht halten kann.",
    "Lg5 fesselt den Springer f6.",
    "Die halboffene c-Linie ist ein typisches Ziel für deine Türme.",
  ],
  lines: [
    {
      id: "qg-declined",
      name: "Abgelehntes Damengambit",
      intro: "Schwarz hält d5 mit e6.",
      steps: [
        { san: "d4", note: "" },
        { san: "d5", note: "" },
        { san: "c4", note: "Das Damengambit." },
        { san: "e6", note: "Schwarz lehnt ab und stützt d5." },
        { san: "Nc3", note: "Mehr Druck auf d5." },
        { san: "Nf6", note: "" },
        { san: "Bg5", note: "Der Läufer fesselt den Springer, der d5 deckt." },
        { san: "Be7", note: "Schwarz löst die Fesselung auf." },
        { san: "e3", note: "" },
        { san: "O-O", note: "" },
        { san: "Nf3", note: "Beide Seiten sind gesund entwickelt. Weiß spielt später oft Tc1 und cxd5 (Minoritätsangriff mit b4-b5)." },
      ],
    },
  ],
};

export const sicilian: Course = {
  slug: "sizilianisch",
  name: "Sizilianische Verteidigung",
  side: "b",
  tagline: "Schwarz kämpft vom Flügel aus ums Zentrum. Scharf und unausgeglichen, mit Chancen für beide Seiten.",
  about:
    "Schwarz kämpft mit dem c-Bauern um d4, statt symmetrisch zu spielen. Es entstehen unausgeglichene Stellungen: Weiß greift oft am Königsflügel an, Schwarz am Damenflügel. Gut zu kennen, weil du als Caro-Kann-Spieler gegen 1.e4 manchmal Abwechslung suchst.",
  plans: ["Tausch des c-Bauern gegen den d-Bauern gibt Schwarz eine Mehrheit im Zentrum.", "Die halboffene c-Linie gehört Schwarz."],
  lines: [
    {
      id: "sic-najdorf",
      name: "Najdorf-Variante",
      intro: "Die berühmteste Variante.",
      steps: [
        { san: "e4", note: "" },
        { san: "c5", note: "Sizilianisch." },
        { san: "Nf3", note: "" },
        { san: "d6", note: "" },
        { san: "d4", note: "Weiß öffnet das Zentrum." },
        { san: "cxd4", note: "Schwarz tauscht seinen Flügelbauern gegen einen Zentrumsbauern." },
        { san: "Nxd4", note: "" },
        { san: "Nf6", note: "Mit Tempo gegen e4." },
        { san: "Nc3", note: "" },
        { san: "a6", note: "Najdorf: Der kleine Bauernzug kontrolliert b5 und bereitet ...e5 oder ...b5 vor." },
      ],
    },
  ],
};

export const scandinavian: Course = {
  slug: "skandinavisch",
  name: "Skandinavische Verteidigung",
  side: "b",
  tagline: "Schwarz greift sofort das weiße Zentrum an und bringt die Dame früh ins Spiel.",
  about:
    "Schwarz greift e4 sofort an. Nach exd5 Dxd5 kommt die Dame früh ins Spiel, was normalerweise riskant ist. Hier geht es aber, weil sie nach a5 ausweicht.",
  plans: ["Die Dame steht auf a5 sicher und fesselt manchmal Sc3.", "Der Läufer c8 kommt nach f5 oder g4, bevor e6 gespielt wird."],
  lines: [
    {
      id: "scan-main",
      name: "Hauptvariante mit ...Da5",
      intro: "",
      steps: [
        { san: "e4", note: "" },
        { san: "d5", note: "Skandinavisch." },
        { san: "exd5", note: "" },
        { san: "Qxd5", note: "Die Dame nimmt zurück." },
        { san: "Nc3", note: "Weiß entwickelt mit Tempo auf die Dame." },
        { san: "Qa5", note: "Die Dame weicht auf ein sicheres Feld aus." },
        { san: "d4", note: "" },
        { san: "Nf6", note: "" },
        { san: "Nf3", note: "" },
        { san: "c6", note: "Gibt der Dame ein Rückzugsfeld auf c7 und kontrolliert d5 und b5." },
        { san: "Bc4", note: "" },
        { san: "Bf5", note: "Der Läufer kommt vor e6 heraus. Das ist das gleiche Prinzip wie im Caro-Kann." },
      ],
    },
  ],
};
