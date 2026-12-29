// Original low-resolution silhouettes shared by the board and desktop shortcut.
function chessPiece(piece) {
  const shapes = {
    P:'M12 4h8v3h3v7h-3v3h-1v4h3v3H10v-3h3v-4h-1v-3H9V7h3z',
    N:'M7 24v-4l9-8-7 3H4V9l7-4V1l5 3h5l5 6v14z',
    B:'M16 1l4 4-5 6 2 2 5-6 2 4v5l-5 4 4 4H9l4-4-5-4v-6z',
    R:'M5 3h5v5h4V3h4v5h4V3h5v10l-5 3v6h2v2H8v-2h2v-6l-5-3z',
    Q:'M4 8l6 6 1-9 5 8 5-8 1 9 6-6-5 13v3H9v-3zM2 4h4v4H2zM26 4h4v4h-4zM14 1h4v4h-4z',
    K:'M14 1h4v3h4v3h-4v5l5-3h4v8l-5 5v2H10v-2l-5-5V9h4l5 3V7h-4V4h4z'
  };
  const light = chessRules.white(piece);
  const fill = light ? '#fff3c9' : '#222044';
  const accent = light ? '#33284b' : '#98dbef';
  const kind = piece.toUpperCase();
  return `<svg aria-hidden="true" viewBox="0 0 32 32" shape-rendering="crispEdges">
    <g fill="${fill}" stroke="#100e29" stroke-width="1.6">
      <path d="${shapes[kind]}"/>
      <path d="M8 23h16v3h3v4H5v-4h3z"/>
    </g>
    <path fill="${accent}" d="M9 26h14v1H9z ${kind === 'N' ? 'M12 7h3v3h-3z' : 'M11 20h10v1H11z'}"/>
  </svg>`;
}

function mountChess(view) {
  // Keep one game in memory while the visitor explores the rest of the desktop.
  if (mountChess.game) {
    view.append(mountChess.game);
    return;
  }
  const game = document.createElement('div');
  mountChess.game = game;
  game.className = 'chess-game';
  game.innerHTML = `
    <div class="chess-stage">
      <div class="chess-board" role="group" aria-label="Chess board"></div>
      <div class="chess-promotion chess-popup" hidden>
        <strong>Promote your pawn</strong>
        <div class="choices"></div>
      </div>
      <div class="chess-result chess-popup" hidden>
        <strong></strong><span></span>
        <div class="chess-controls"><button class="review">View board</button><button class="again">Play again</button></div>
      </div>
    </div>
    <div class="chess-side">
      <output aria-live="polite" aria-atomic="true"></output>
      <section class="taken cpu"><b>CPU · Black</b><small>Captured by CPU</small><div></div></section>
      <section class="taken player"><b>You · White</b><small>Captured by you</small><div></div></section>
      <details class="engine"><summary>Engine</summary><div></div></details>
      <div class="special-moves"></div>
      <label class="chess-level">Difficulty
        <select aria-label="Computer difficulty">
          <option value="1">Easy</option><option value="2" selected>Normal</option><option value="3">Hard</option>
        </select>
      </label>
      <div class="chess-controls"><button class="undo">Undo</button><button class="reset">New game</button></div>
    </div>`;
  view.append(game);
  const rules = chessRules;
  const board = game.querySelector('.chess-board');
  const status = game.querySelector('output');
  const promotion = game.querySelector('.chess-promotion');
  const result = game.querySelector('.chess-result');
  const special = game.querySelector('.special-moves');
  const undo = game.querySelector('.undo');
  const level = game.querySelector('select');
  const names = {P:'pawn',N:'knight',B:'bishop',R:'rook',Q:'queen',K:'king'};
  let history = [], selected = -1, pending = [], timer, ended;
  const current = () => history[history.length-1];

  const squares = Array.from({length:64}, (_,i) => {
    const cell = document.createElement('button');
    cell.onclick = () => select(i);
    cell.onkeydown = event => {
      const delta = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-8,ArrowDown:8}[event.key];
      if (!delta) return;
      event.preventDefault();
      if ((delta === -1 && i%8 === 0) || (delta === 1 && i%8 === 7)) return;
      squares[i+delta]?.focus();
    };
    cell.onfocus = () => squares.forEach(s => s.tabIndex = s === cell ? 0 : -1);
    cell.tabIndex = i === 52 ? 0 : -1;
    board.append(cell);
    return cell;
  });

  function captures(side, pieces) {
    const tray = game.querySelector('.' + side + ' div');
    tray.innerHTML = pieces.map(chessPiece).join('');
    tray.setAttribute('role','img');
    tray.setAttribute('aria-label',pieces.map(p => names[p.toUpperCase()]).join(', ') || 'None');
  }

  function announce(state, inCheck) {
    let title = state.white ? 'Your move' : 'Thinking…';
    let detail = state.white ? 'Select a white piece' : 'Computer to move';
    let tone = 'normal';
    if (ended) {
      const mate = inCheck && !current().legal.length;
      tone = mate ? (state.white ? 'loss' : 'win') : 'draw';
      title = {win:'You win!', loss:'You lose', draw:'Draw'}[tone];
      detail = mate ? 'Checkmate' : ended.split(' · ')[1];
      result.querySelector('strong').textContent = title;
      result.querySelector('span').textContent = detail;
    } else if (pending.length) {
      title = 'Promotion';
      detail = 'Choose a piece';
    } else if (inCheck) {
      tone = 'check';
      title = 'Check!';
      detail = state.white ? 'Protect your king' : 'Black is in check';
    } else if (selected !== -1) {
      detail = current().legal.some(m => m.from === selected) ? 'Pick a highlighted square' : 'No legal moves here';
    }
    game.dataset.tone = tone;
    const headline = document.createElement('strong');
    headline.textContent = title;
    status.replaceChildren(headline, detail);
  }

  function shortcuts(state, legal) {
    special.replaceChildren();
    if (ended || pending.length || !state.white) return;
    for (const move of legal) {
      const {from,to} = move;
      const castle = state.board[from] === 'K' && Math.abs(from-to) === 2;
      const ep = state.board[from] === 'P' && to === state.ep;
      if (!castle && !ep) continue;
      const button = document.createElement('button');
      button.textContent = castle ? (to > from ? 'Castle kingside' : 'Castle queenside')
        : 'En passant ' + rules.name(from) + ' → ' + rules.name(to);
      button.onclick = () => { commit(move); if (!ended) squares[to].focus(); };
      special.append(button);
    }
  }

  function draw() {
    const {state, legal, last} = current();
    const inCheck = rules.check(state);
    const targets = legal.filter(m => m.from === selected);
    squares.forEach((cell,i) => {
      const piece = state.board[i];
      const occupied = piece !== '.';
      const coord = rules.name(i);
      const target = targets.some(m => m.to === i);
      cell.className = (Math.floor(i/8)+i)%2 ? 'dark' : 'light';
      if (last && [last.from,last.to].includes(i)) cell.classList.add('recent');
      if (selected === i) cell.classList.add('selected');
      const ep = target && i === state.ep && state.board[selected] === 'P';
      const castle = target && state.board[selected] === 'K' && Math.abs(i-selected) === 2;
      if (target) cell.classList.add(occupied || ep ? 'capture' : 'target');
      if (ep || castle) cell.classList.add('special');
      cell.title = castle ? 'Castle' : ep ? 'En passant' : '';
      if (inCheck && piece === (state.white ? 'K' : 'k')) cell.classList.add('checked');
      cell.dataset.rank = i%8 === 0 ? coord[1] : '';
      cell.dataset.file = i >= 56 ? coord[0] : '';
      const label = occupied ? (rules.white(piece) ? 'white ' : 'black ') + names[piece.toUpperCase()] : 'empty';
      cell.setAttribute('aria-label', coord+' '+label+(target ? ', '+(cell.title || 'legal move') : ''));
      cell.setAttribute('aria-pressed',String(selected === i));
      cell.innerHTML = occupied ? chessPiece(piece) : '';
    });
    undo.disabled = history.length < 2;
    promotion.hidden = !pending.length;
    const taken = history.map(entry => entry.captured).filter(Boolean);
    captures('cpu',taken.filter(rules.white));
    captures('player',taken.filter(p => !rules.white(p)));
    shortcuts(state,legal);
    announce(state,inCheck);
    showSearch();
    result.hidden = !ended;
    board.inert = Boolean(ended || pending.length);
    if (ended && game.closest('.front')) result.querySelector('.review').focus();
  }

  function select(i) {
    const {state,legal} = current();
    if (ended || !state.white || pending.length) return;
    // Accept king-to-rook clicks as well as the standard two-square king move.
    if (state.board[selected] === 'K' && state.board[i] === 'R') {
      const castle = legal.find(m => m.from === selected && m.to === selected + 2*Math.sign(i-selected));
      if (castle) return commit(castle);
    }
    const options = legal.filter(m => m.from === selected && m.to === i);
    if (options.length === 1) return commit(options[0]);
    if (options.length > 1) {
      pending = options;
      draw();
      promotion.querySelector('button').focus();
      return;
    }
    selected = selected !== i && rules.white(state.board[i]) ? i : -1;
    draw();
  }

  const engine = game.querySelector('.engine');
  const inspect = engine.querySelector('div');
  const moveText = m => rules.name(m.from)+'→'+rules.name(m.to)+(m.promotion || '');
  const evaluation = n => Math.abs(n)>90000 ? (n>0?'mate':'mated') : (n>0?'+':'')+(n/100).toFixed(2);
  function showSearch() {
    for (const cell of squares) cell.classList.remove('candidate');
    if (!engine.open) return;
    const stats = current().stats;
    if (!stats) {
      inspect.textContent = current().state.white ? 'Make a move to see the search.' : 'Searching…';
      return;
    }
    const chosen = stats.branches.find(b=>b.move===stats.chosen);
    const top = stats.branches[0];
    const meter = document.createElement('meter');
    meter.min = -5;
    meter.max = 5;
    meter.value = chosen.evaluation/100;
    meter.setAttribute('aria-label','Black advantage in pawns');
    const summary = document.createElement('p');
    summary.textContent = 'Negamax · depth '+stats.depth+' / '+stats.nodes.toLocaleString()+' nodes / '+stats.cutoffs+' cutoffs / '+stats.elapsed.toFixed(1)+' ms';
    const why = document.createElement('p');
    why.textContent = chosen.evaluation === top.evaluation
      ? 'Best score for Black by material and position.'
      : 'Difficulty adds variation to move selection.';
    inspect.replaceChildren(summary, meter, why);
    for (const branch of [chosen,...stats.branches.filter(b=>b!==chosen).slice(0,2)]) {
      const row = document.createElement('button');
      row.textContent = (branch===chosen?'★ ':'↳ ')+moveText(branch.move)+' '+evaluation(branch.evaluation);
      const path = document.createElement('small');
      path.textContent = branch.line.length ? '└ '+branch.line.map(moveText).join(' / ') : 'Leaf';
      row.onclick = () => {
        for(const cell of squares) cell.classList.remove('candidate');
        for(const i of [branch.move.from,branch.move.to]) squares[i].classList.add('candidate');
      };
      inspect.append(row,path);
    }
  }
  engine.ontoggle = showSearch;

  function commit(move,stats) {
    const state = move ? rules.play(current().state, move) : rules.start();
    const legal = rules.moves(state);
    const key = rules.key(state,legal);
    let captured;
    if (move) {
      const before = current().state;
      const ep = before.board[move.from].toUpperCase() === 'P' && move.to === before.ep;
      const piece = before.board[ep ? move.to + (before.white ? 8 : -8) : move.to];
      if (piece !== '.') captured = piece;
    }
    history.push({state,legal,key,last:move,captured,stats});
    ended = rules.result(state,legal,history.filter(h => h.key === key).length);
    selected = -1;
    pending = [];
    draw();
    if (ended) {
      if (!state.white && rules.check(state) && !legal.length) os.unlock('chess');
      byte.say(!rules.check(state) ? 'A draw. Our loss functions agree.' :
        state.white ? 'My search paid off. Rematch?' : 'You beat me. Adding that to my training set.');
    } else if (!state.white) {
      timer = setTimeout(() => {
        const search = {};
        // Yield between root moves on slower devices. Undo cancels the next slice.
        const branches = rules.explore(state,legal,Number(level.value),search);
        function step() {
          const deadline = performance.now() + 8;
          do {
            const branch = branches.next();
            if (branch.done) return commit(branch.value,search);
          } while (performance.now() < deadline);
          timer = setTimeout(step,0);
        }
        step();
      },350);
    }
  }

  for (const kind of 'QRBN') {
    const button = document.createElement('button');
    button.innerHTML = chessPiece(kind) + names[kind];
    button.onclick = () => {
      const move = pending.find(m => m.promotion === kind);
      commit(move);
      if (!ended) squares[move.to].focus();
    };
    promotion.querySelector('.choices').append(button);
  }
  game.querySelector('.review').onclick = () => {
    result.hidden = true;
    board.inert = false;
    undo.focus();
  };
  game.querySelector('.again').onclick = () => game.querySelector('.reset').click();
  undo.onclick = () => {
    clearTimeout(timer);
    history.splice(current().state.white ? -2 : -1);
    selected = -1;
    pending = [];
    ended = '';
    draw();
  };
  game.querySelector('.reset').onclick = () => {
    clearTimeout(timer);
    history = [];
    commit();
  };
  commit();
}
