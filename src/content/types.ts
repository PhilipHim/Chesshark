export type Step = {
  san: string;
  /** Explanation shown after this move is played */
  note: string;
};

export type OpeningLine = {
  id: string;
  name: string;
  intro: string;
  /** "trap" lines are shown as warnings and not trained */
  kind?: "main" | "trap";
  steps: Step[];
};

export type Course = {
  slug: string;
  name: string;
  side: "w" | "b";
  mine?: boolean;
  tagline: string;
  about: string;
  plans: string[];
  lines: OpeningLine[];
};

export type Exercise = {
  fen: string;
  prompt: string;
  /** Solution moves in UCI: user, opponent, user, ... */
  solution: string[];
  explanation: string;
};

export type Lesson = {
  slug: string;
  phase: "mittelspiel" | "endspiel";
  title: string;
  tagline: string;
  sections: { title: string; text: string }[];
  exercises: Exercise[];
};
