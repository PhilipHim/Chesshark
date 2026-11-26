"use client";

export type EngineLine = {
  /** Centipawns from White's point of view (null when mate) */
  cp: number | null;
  /** Mate in N from White's point of view, positive = White mates */
  mate: number | null;
  /** Principal variation in UCI notation */
  pv: string[];
  depth: number;
};

export type PositionEval = {
  fen: string;
  lines: EngineLine[];
  bestMove: string | null;
};

type Job = {
  fen: string;
  depth: number;
  movetime: number;
  multiPv: number;
  onInfo?: (lines: EngineLine[]) => void;
  resolve: (e: PositionEval) => void;
  reject: (err: Error) => void;
};

class StockfishEngine {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private queue: Job[] = [];
  private current: Job | null = null;
  private lines: EngineLine[] = [];
  private whiteToMove = true;
  private listener: ((line: string) => void) | null = null;

  private boot(): Promise<void> {
    if (this.ready) return this.ready;
    this.ready = new Promise((resolve, reject) => {
      try {
        this.worker = new Worker("/engine/stockfish-19-lite-single.js");
      } catch (e) {
        reject(e as Error);
        return;
      }
      this.worker.onmessage = (ev: MessageEvent<string>) => {
        const line = typeof ev.data === "string" ? ev.data : String(ev.data);
        if (this.listener) this.listener(line);
        else if (line === "uciok") this.worker!.postMessage("isready");
        else if (line === "readyok") resolve();
      };
      this.worker.onerror = (e) => reject(new Error(e.message || "Engine konnte nicht starten"));
      this.worker.postMessage("uci");
    });
    return this.ready;
  }

  analyse(
    fen: string,
    opts: { depth?: number; movetime?: number; multiPv?: number; onInfo?: (l: EngineLine[]) => void } = {},
  ): Promise<PositionEval> {
    return new Promise((resolve, reject) => {
      this.queue.push({
        fen,
        depth: opts.depth ?? 16,
        movetime: opts.movetime ?? 1500,
        multiPv: opts.multiPv ?? 2,
        onInfo: opts.onInfo,
        resolve,
        reject,
      });
      void this.pump();
    });
  }

  /** Drops all queued jobs and stops the running search. */
  cancelAll() {
    for (const job of this.queue) job.reject(new Error("abgebrochen"));
    this.queue = [];
    if (this.current && this.worker) this.worker.postMessage("stop");
  }

  private async pump() {
    if (this.current) return;
    const job = this.queue.shift();
    if (!job) return;
    this.current = job;
    try {
      await this.boot();
    } catch (e) {
      this.current = null;
      job.reject(e as Error);
      return;
    }
    this.lines = [];
    this.whiteToMove = job.fen.split(" ")[1] !== "b";
    this.listener = (line) => this.onLine(line);
    const w = this.worker!;
    w.postMessage(`setoption name MultiPV value ${job.multiPv}`);
    w.postMessage(`position fen ${job.fen}`);
    w.postMessage(`go depth ${job.depth} movetime ${job.movetime}`);
  }

  private onLine(line: string) {
    const job = this.current;
    if (!job) return;
    if (line.startsWith("info") && line.includes(" pv ")) {
      const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
      const idx = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1) - 1;
      const cpM = / score cp (-?\d+)/.exec(line);
      const mateM = / score mate (-?\d+)/.exec(line);
      const pv = line.split(" pv ")[1].trim().split(/\s+/);
      const sign = this.whiteToMove ? 1 : -1;
      this.lines[idx] = {
        cp: cpM ? sign * Number(cpM[1]) : null,
        mate: mateM ? sign * Number(mateM[1]) : null,
        pv,
        depth,
      };
      job.onInfo?.(this.lines.filter(Boolean));
    } else if (line.startsWith("bestmove")) {
      const best = line.split(" ")[1];
      this.listener = null;
      this.current = null;
      const lines = this.lines.filter(Boolean);
      if (lines.length === 0 && (best === "(none)" || !best)) {
        // Checkmate or stalemate: no legal moves
        job.resolve({ fen: job.fen, lines: [], bestMove: null });
      } else {
        job.resolve({ fen: job.fen, lines, bestMove: best && best !== "(none)" ? best : null });
      }
      void this.pump();
    }
  }
}

let instance: StockfishEngine | null = null;

export function getEngine(): StockfishEngine {
  if (!instance) instance = new StockfishEngine();
  return instance;
}
