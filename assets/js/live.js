/* Host screens after Start. Phones may be offline, so the screens follow the shared clock. */
window.TOQUIZ_LIVE = function (host) {
  const F = window.TOQUIZ_FLOW;
  const root = host.root;
  const DATA_OFF_MS = 4000; // end of the countdown that shows "data off"
  let quiz = [];
  let offset = 0;
  let timer = null;
  let poll = null;
  let shown = '';
  let view = 'clock'; // clock, wait, board, podium, full
  let results = { rows: [], players: 0 };
  let drawn = '';          // the scores currently on screen
  let rising = false;      // true while the podium is animating
  let seen = new Set();    // names already on the board, so only new rows slide in

  function node(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const fmt = (n) => Number(n).toLocaleString('en-US');
  const show = (...children) => root.replaceChildren(...children);

  function button(label, fn) {
    const b = node('button', 'btn3', label);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  function actions(...buttons) {
    const a = node('div', 'actions');
    a.append(...buttons);
    return a;
  }
  function fill(...children) {
    const f = node('div', 'fill');
    f.append(...children);
    return f;
  }
  function loadLine(dur, left) {
    const bar = node('div', 'load');
    const i = node('i');
    i.style.animationDuration = `${dur}ms`;
    i.style.animationDelay = `${left - dur}ms`;
    bar.append(i);
    return bar;
  }

  function tiles(q, reveal) {
    const box = node('div', 'tiles');
    q.options.forEach((text, n) => {
      const t = node('div', `tile t${n}`);
      t.append(F.shape(n), node('span', 'letter', 'ABCD'[n]), node('span', 'text', text));
      t.style.animationDelay = reveal ? '0s' : `${n * 0.08}s`;
      if (reveal) {
        if (n === q.correct) t.append(node('span', 'mark', '✓'));
        else t.classList.add('dim');
      }
      box.append(t);
    });
    return box;
  }

  function drawClock(s) {
    const q = quiz[s.i];
    const key = `${s.phase}:${s.i}`;
    if (key !== shown) {
      shown = key;
      const count = `Question ${s.i + 1} of ${quiz.length}`;
      if (s.phase === 'lead') {
        // black screen: circle countdown first, then "data off" for the last seconds
        const off = node('div', 'lead-off');
        const loader = node('div', 'loader');
        loader.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="52"/><circle class="ring" cx="60" cy="60" r="52" pathLength="100"/></svg><b id="lead-num"></b>';
        const msg = node('div', 'off-msg pop', 'Turn data OFF, everyone!');
        msg.hidden = true;
        off.append(node('p', 'ready', 'Get ready!'), loader, msg);
        show(off);
      } else if (s.phase === 'popup') {
        const big = node('div', 'big-pop pop', `Question ${s.i + 1}`);
        if (q.points === 'double') big.append(node('small', '', 'Double points!'));
        show(fill(big));
      } else if (s.phase === 'read') {
        const banner = node('div', 'q-banner pop', q.text);
        show(fill(node('div', 'chip', count), banner, loadLine(s.dur, s.left)));
      } else if (s.phase === 'answer') {
        const mid = node('div', 'mid');
        const clock = node('div', 'circle');
        clock.id = 'live-time';
        const card = node('div', 'stage-card');
        if (q.media && String(q.media).startsWith('data:image/')) {
          const img = node('img');
          img.src = q.media;
          img.alt = '';
          card.append(img);
        }
        card.append(node('div', 'chip', count), node('div', 'chip', q.points === 'none' ? 'No points' : q.points === 'double' ? '2,000 pts' : '1,000 pts'));
        mid.append(clock, card, node('div'));
        show(node('div', 'q-banner', q.text), mid, tiles(q, false));
      } else {
        show(node('div', 'q-banner', q.text), fill(node('div', 'title pop', `✓ ${q.options[q.correct]}`)), tiles(q, true));
      }
    }
    if (s.phase === 'lead' && root.querySelector('.lead-off')) {
      const count = s.left - DATA_OFF_MS;
      root.querySelector('.loader').hidden = count <= 0;
      root.querySelector('.ready').hidden = count <= 0;
      root.querySelector('.off-msg').hidden = count > 0;
      root.querySelector('#lead-num').textContent = Math.max(0, Math.ceil(count / 1000));
      root.querySelector('.ring').style.strokeDashoffset = 100 - 100 * Math.max(0, count / (s.dur - DATA_OFF_MS));
    }
    const clock = root.querySelector('#live-time');
    if (clock) {
      const sec = Math.ceil(s.left / 1000);
      clock.textContent = sec;
      clock.classList.toggle('low', sec <= 5);
    }
  }

  function rowsList(list) {
    const board = node('div', 'board');
    list.forEach((p, n) => {
      const r = node('div', `row${n === 0 ? ' first' : ''}`);
      r.style.animationDelay = `${(list.length - 1 - n) * 0.18}s`;
      const img = node('img');
      img.src = host.avatar(p.avatar);
      img.alt = '';
      const who = node('div', 'who', p.nickname);
      who.append(node('small', '', `${p.correct} of ${quiz.length} correct`));
      r.append(node('span', 'no', n + 1), img, who, node('span', 'pts', `${fmt(p.score)} pts`));
      board.append(r);
    });
    return board;
  }

  function drawWait() {
    const key = `wait:${results.rows.length}:${results.players}`;
    if (key === shown) return;
    shown = key;
    show(fill(
      node('div', 'big-pop', 'Turn data ON'),
      node('div', 'title', `${results.rows.length} of ${results.players} scores in`),
      node('div', 'sub', 'The scoreboard appears as soon as the first score arrives.'),
    ));
  }

  const signature = () => JSON.stringify([results.players, results.rows]);

  function drawBoard() {
    shown = 'board';
    drawn = signature();
    const list = rowsList(results.rows.slice(0, 7));
    [...list.children].forEach((r, n) => {
      if (seen.has(results.rows[n].nickname)) r.style.animation = 'none';
    });
    seen = new Set(results.rows.slice(0, 7).map((p) => p.nickname));
    show(
      node('div', 'title pop', 'Scoreboard'),
      node('div', 'sub', `Top 7 · ${results.rows.length} of ${results.players} scores in`),
      list,
      actions(
        button('🏆 Final Podium', () => {
          if (results.rows.length < results.players && !window.confirm(`Only ${results.rows.length} of ${results.players} scores are in. Show the podium now?`)) return;
          view = 'podium';
          drawPodium(true);
        }),
      ),
    );
  }

  function confetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colours = ['#f0c22b', '#e53935', '#1e88e5', '#16a34a', '#fff0bd'];
    for (let n = 0; n < 180; n++) {
      const c = node('i', 'confetti');
      c.style.left = `${Math.random() * 100}vw`;
      c.style.background = colours[n % colours.length];
      c.style.animationDuration = `${2.6 + Math.random() * 2.4}s`;
      c.style.animationDelay = `${Math.random() * 1.8}s`;
      c.style.setProperty('--dx', `${Math.random() * 240 - 120}px`);
      c.style.setProperty('--r', `${Math.random() * 1400 - 700}deg`);
      document.body.append(c);
      setTimeout(() => c.remove(), 7500);
    }
  }

  let rises = [];
  function drawPodium(animate) {
    shown = 'podium';
    drawn = signature();
    rising = animate;
    rises.forEach(clearTimeout);
    rises = [];
    const stage = node('div', 'podium');
    const places = [];
    for (const n of [1, 0, 2]) { // silver left, gold middle, bronze right
      const p = results.rows[n];
      const place = node('div', `place p${n + 1}`);
      if (p) {
        const face = node('div', 'face');
        const img = node('img');
        img.src = host.avatar(p.avatar);
        img.alt = '';
        face.append(img, node('span', '', p.nickname));
        const pillar = node('div', 'pillar');
        const body = node('div', 'body');
        const score = node('span', '', `${fmt(p.score)} pts`);
        score.append(node('small', '', `${p.correct} / ${quiz.length} correct`));
        body.append(node('b', '', n + 1), score);
        pillar.append(node('div', 'cap'), body);
        place.append(face, pillar);
        places[n] = place;
      }
      stage.append(place);
    }
    show(node('div', 'title pop', 'Final Podium'), stage, actions(
      button('Full Top 10 Scoreboard', () => {
        view = 'full';
        rising = false;
        drawFull();
      }),
      button('Play again', host.newGame),
    ));
    if (!animate) {
      places.forEach((p) => p && p.classList.add('up'));
      return;
    }
    // bronze rises first, then silver, then the winner with confetti
    [2, 1, 0].forEach((n, step) => {
      if (places[n]) rises.push(setTimeout(() => places[n].classList.add('up'), 600 + step * 1900));
    });
    rises.push(setTimeout(() => { rising = false; confetti(); update(); }, 600 + 2 * 1900 + 1100));
  }

  function drawFull() {
    drawn = signature();
    const list = rowsList(results.rows.slice(0, 10));
    [...list.children].forEach((r) => { r.style.animation = 'none'; });
    show(node('div', 'title', 'Top 10 Scoreboard'), list, actions(
      button('Back to podium', () => { view = 'podium'; drawPodium(false); }),
      button('Play again', host.newGame),
    ));
  }

  // New scores from Supabase go straight onto whichever screen is open.
  function update() {
    if (view === 'wait' && results.rows.length) {
      view = 'board';
      drawBoard();
    } else if (signature() !== drawn) {
      if (view === 'board') drawBoard();
      else if (view === 'full') drawFull();
      else if (view === 'podium' && !rising) drawPodium(false);
    }
  }

  async function refresh() {
    const next = await host.results();
    if (!next || !timer) return; // the game was closed while we were waiting
    results = next;
    update();
  }

  function tick() {
    if (view !== 'clock' && view !== 'wait') return;
    const s = F.at(quiz, quiz[0].startAt, Date.now() + offset);
    if (s.phase === 'end') {
      view = 'wait';
      if (!poll) {
        poll = setInterval(refresh, 2500);
        refresh();
      }
      drawWait();
    } else {
      drawClock(s);
    }
  }

  function stop() {
    clearInterval(timer);
    clearInterval(poll);
    rises.forEach(clearTimeout);
    timer = poll = null;
    root.hidden = true;
    root.replaceChildren();
  }

  function start(pack, clockDifference) {
    stop();
    quiz = pack;
    offset = clockDifference;
    view = 'clock';
    shown = '';
    results = { rows: [], players: 0 };
    drawn = '';
    rising = false;
    seen = new Set();
    root.hidden = false;
    timer = setInterval(tick, 100);
    tick();
  }

  return { start, stop };
};
