import { openStream } from '../sse.js';

// One run per key, journaled. A reconnect carries Last-Event-ID, attaches to the
// run already in flight (or only just finished) for that key, and replays only
// the frames this client has not seen — so no element batch is applied twice and
// the run record is written once, not once per reconnect. A fresh click (no
// Last-Event-ID) starts a new run, replacing the previous one.
export function createRunHub({ keepMs = 60_000 } = {}) {
  const jobs = new Map();

  // A finished run stays addressable for a moment, so a reconnect that lands
  // just after the last frame still replays the tail instead of re-running.
  const retire = (key, job) => {
    if (jobs.get(key) !== job || job.subs.size > 0) return;
    const timer = setTimeout(() => {
      if (jobs.get(key) === job && job.subs.size === 0) jobs.delete(key);
    }, keepMs);
    if (typeof timer.unref === 'function') timer.unref();
  };

  return {
    stream(key, res, { lastId = 0, run }) {
      const reconnect = lastId > 0;
      let job = reconnect ? jobs.get(key) : null;

      if (!job) {
        job = { frames: [], done: false, subs: new Set() };
        jobs.set(key, job);
        Promise.resolve()
          .then(() => run((type, data) => {
            job.frames.push({ type, data });
            for (const sub of [...job.subs]) sub.pump();
          }))
          .catch((err) => {
            job.frames.push({ type: 'error', data: { message: err.message } });
          })
          .finally(() => {
            job.done = true;
            for (const sub of [...job.subs]) sub.pump();
          });
      }

      openStream(res);

      const sub = {
        cursor: Math.max(0, lastId),
        closed: false,
        pump() {
          if (sub.closed) return;
          while (sub.cursor < job.frames.length) {
            const frame = job.frames[sub.cursor];
            res.write(`id: ${sub.cursor + 1}\nevent: ${frame.type}\ndata: ${JSON.stringify(frame.data)}\n\n`);
            sub.cursor += 1;
          }
          if (job.done && !sub.closed) {
            sub.closed = true;
            job.subs.delete(sub);
            res.end();
            retire(key, job);
          }
        }
      };

      job.subs.add(sub);
      res.on('close', () => {
        if (sub.closed) return;
        sub.closed = true;
        job.subs.delete(sub);
        retire(key, job);
      });

      sub.pump();
    }
  };
}
