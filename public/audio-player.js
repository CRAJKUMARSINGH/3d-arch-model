import { makeStore, resumeDecision, keyAction, chapterAt } from './audio-progress.js';

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function mountPlayer(host, { slug, src, transcript, seconds = 0, chapters = [], sha, store = makeStore(localStorage) }) {
  // No rendered track — a fresh clone ignores audio/, or a lesson has no script
  // yet. Show the transcript and say so, rather than a Play button that plays
  // nothing behind a silent 0:00 / 0:00.
  if (!seconds) {
    host.innerHTML = `
      <div class="ap ap-none" role="group" aria-label="Lesson audio">
        <p class="ap-none-msg">Audio for this lesson is not rendered in this checkout. Read the transcript below — it is the same script the narration reads.</p>
        <details class="ap-transcript" open><summary>Transcript</summary><p>${transcript}</p></details>
      </div>`;
    return null;
  }

  const saved = store.read(slug, sha);
  const decision = resumeDecision(saved, seconds);

  host.innerHTML = `
    <div class="ap" role="group" aria-label="Lesson audio">
      <button class="ap-toggle" type="button" aria-label="Play lesson">Play</button>
      <span class="ap-time" aria-hidden="true">0:00 / ${fmt(seconds)}</span>
      <input class="ap-seek" type="range" min="0" max="${seconds}" step="0.1" value="0" aria-label="Seek">
      <a class="ap-dl" href="${src}" download>Download</a>
      <span class="ap-mark" hidden>✓ listened</span>
      ${decision ? `<button class="ap-resume" type="button">${decision === 'resume' ? `Resume ${fmt(saved.at)}` : 'Start over'}</button>` : ''}
      ${chapters.length ? `<ol class="ap-chapters">${chapters.map((c, i) =>
        `<li><button type="button" data-at="${c.at}" data-i="${i}">${c.title}</button></li>`).join('')}</ol>` : ''}
      <details class="ap-transcript"><summary>Transcript</summary><p>${transcript}</p></details>
      <details class="ap-keys"><summary>Keys</summary>
        <dl><dt>Space</dt><dd>play or pause</dd><dt>← →</dt><dd>5 seconds</dd>
        <dt>[ ]</dt><dd>previous or next chapter</dd><dt>Home End</dt><dd>start or end</dd></dl>
      </details>
      <audio preload="metadata" src="${src}"></audio>
    </div>`;

  const audio = host.querySelector('audio');
  const toggle = host.querySelector('.ap-toggle');
  const seek = host.querySelector('.ap-seek');
  const time = host.querySelector('.ap-time');
  const mark = host.querySelector('.ap-mark');
  const items = [...host.querySelectorAll('.ap-chapters button')];

  if (saved?.done) mark.hidden = false;

  const setToggle = (playing) => {
    toggle.textContent = playing ? 'Pause' : 'Play';
    toggle.setAttribute('aria-label', playing ? 'Pause lesson' : 'Play lesson');
  };

  const seekTo = (t) => { audio.currentTime = Math.max(0, Math.min(seconds, t)); };

  host.querySelector('.ap-resume')?.addEventListener('click', (e) => {
    if (decision === 'resume' && saved) seekTo(saved.at);
    e.currentTarget.remove();
    audio.play();
  });

  toggle.addEventListener('click', () => (audio.paused ? audio.play() : audio.pause()));
  audio.addEventListener('play', () => setToggle(true));
  audio.addEventListener('pause', () => setToggle(false));

  audio.addEventListener('timeupdate', () => {
    seek.value = audio.currentTime;
    time.textContent = `${fmt(audio.currentTime)} / ${fmt(seconds)}`;
    const i = chapterAt(chapters, audio.currentTime);
    items.forEach((el, n) => el.setAttribute('aria-current', n === i ? 'true' : 'false'));
    if (audio.currentTime > 0 && !audio.ended) store.write(slug, sha, audio.currentTime);
  });

  seek.addEventListener('input', () => seekTo(Number(seek.value)));
  items.forEach((el) => el.addEventListener('click', () => seekTo(Number(el.dataset.at))));

  audio.addEventListener('ended', () => {
    setToggle(false);
    mark.hidden = false;
    store.write(slug, sha, 0, true);
    const box = host.closest('.lesson')?.querySelector('input[type=checkbox]');
    if (box && !box.checked) { box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })); }
  });

  host.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return;
    const action = keyAction(e.key, { chapters: chapters.length });
    if (!action) return;
    e.preventDefault();
    if (action.type === 'toggle') return audio.paused ? audio.play() : audio.pause();
    if (action.type === 'skip') return seekTo(audio.currentTime + action.value);
    if (action.type === 'start') return seekTo(0);
    if (action.type === 'end') return seekTo(seconds);
    const i = Math.max(0, Math.min(chapters.length - 1, chapterAt(chapters, audio.currentTime) + action.value));
    seekTo(chapters[i].at);
  });

  return audio;
}

export function mountCaptions(el, cues) {
  el.innerHTML = '<p class="cap-line" aria-live="polite"></p>';
  const line = el.querySelector('.cap-line');
  return { at(seconds) { const cue = [...cues].reverse().find((c) => c.at <= seconds); line.textContent = cue ? cue.text : ''; } };
}
