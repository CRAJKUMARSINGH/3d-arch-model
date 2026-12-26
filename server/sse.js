export const HEARTBEAT_MS = 15000;

export function openStream(res, { heartbeat = HEARTBEAT_MS } = {}) {
  res.writeHead(200, {
    'content-type': 'text/event-stream',
    'cache-control': 'no-cache',
    connection: 'keep-alive',
    'x-accel-buffering': 'no'
  });

  // A comment frame keeps an idle proxy from closing the stream mid-run and
  // lets the browser notice a dropped connection before the next real event.
  const timer = setInterval(() => res.write(': keep-alive\n\n'), heartbeat);
  if (typeof timer.unref === 'function') timer.unref();

  const stop = () => clearInterval(timer);
  res.on('close', stop);
  return { stop };
}

// Every frame carries a monotonic id, so a reconnect can send Last-Event-ID
// and the count picks up where the client left off.
export function emitter(res, { start = 0 } = {}) {
  let n = start;
  return (type, data) => {
    n += 1;
    res.write(`id: ${n}\nevent: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
  };
}
