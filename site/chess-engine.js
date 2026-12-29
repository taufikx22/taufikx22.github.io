// Uppercase pieces are White. Squares run from a8 (0) to h1 (63).
const chessRules = (() => {
  const start = () => ({
    board: Array.from('rnbqkbnrpppppppp' + '.'.repeat(32) + 'PPPPPPPPRNBQKBNR'),
    white: true, rights: 'KQkq', ep: -1, quiet: 0
  });
  const white = p => p !== '.' && p === p.toUpperCase();
  const file = i => i % 8;
  const rank = i => Math.floor(i / 8);
  const name = i => 'abcdefgh'[file(i)] + (8 - rank(i));
  const index = (x,y) => x >= 0 && x < 8 && y >= 0 && y < 8 ? 8*y + x : -1;
  const straight = [[1,0],[-1,0],[0,1],[0,-1]];
  const diagonal = [[1,1],[1,-1],[-1,1],[-1,-1]];
  const all = [...straight,...diagonal];
  const knight = diagonal.flatMap(([x,y]) => [[x*2,y],[x,y*2]]);

  function attacked(board, square, byWhite) {
    const x = file(square), y = rank(square);
    const enemy = p => byWhite ? p : p.toLowerCase();
    for (const dx of [-1,1]) {
      if (board[index(x+dx, y+(byWhite ? 1 : -1))] === enemy('P')) return true;
    }
    for (const [dx,dy] of knight) {
      if (board[index(x+dx,y+dy)] === enemy('N')) return true;
    }
    for (const [dx,dy] of all) {
      for (let n=1; n<8; n++) {
        const p = board[index(x+n*dx,y+n*dy)];
        if (p === '.') continue;
        if (p === enemy('Q') || p === enemy(dx && dy ? 'B' : 'R') ||
            (n === 1 && p === enemy('K'))) return true;
        break;
      }
    }
    return false;
  }

  const check = (s, side=s.white) => attacked(s.board,s.board.indexOf(side ? 'K' : 'k'),!side);
  const rookRights = {0:'q',7:'k',56:'Q',63:'K'};

  function play(s, {from,to,promotion}) {
    const board = s.board.slice();
    const piece = board[from], kind = piece.toUpperCase();
    const capture = board[to] !== '.';
    let rights = s.rights;
    for (const i of [from,to]) if (rookRights[i]) rights = rights.replace(rookRights[i],'');
    if (kind === 'K') {
      rights = rights.replace(s.white ? /[KQ]/g : /[kq]/g,'');
      if (Math.abs(to-from) === 2) {
        const rook = to > from ? from+3 : from-4;
        board[(from+to)/2] = board[rook];
        board[rook] = '.';
      }
    }
    if (kind === 'P' && to === s.ep) board[to+(s.white ? 8 : -8)] = '.';
    board[from] = '.';
    board[to] = promotion ? (s.white ? promotion : promotion.toLowerCase()) : piece;
    return {
      board, rights, white:!s.white,
      ep: kind === 'P' && Math.abs(to-from) === 16 ? (to+from)/2 : -1,
      quiet: kind === 'P' || capture ? 0 : s.quiet+1
    };
  }

  function moves(s) {
    const list = [], b = s.board;
    for (let from=0; from<64; from++) {
      const p = b[from];
      if (p === '.' || white(p) !== s.white) continue;
      const kind = p.toUpperCase(), x = file(from), y = rank(from);
      function add(to) {
        const promotions = kind === 'P' && (to < 8 || to >= 56) ? 'QRBN' : '-';
        for (const choice of promotions) {
          const move = {from,to,promotion:choice === '-' ? null : choice};
          if (!check(play(s,move),s.white)) list.push(move);
        }
      }
      if (kind === 'P') {
        const dy = s.white ? -1 : 1;
        if (b[from+dy*8] === '.') {
          add(from+dy*8);
          if (y === (s.white ? 6 : 1) && b[from+dy*16] === '.') add(from+dy*16);
        }
        for (const dx of [-1,1]) {
          const to = index(x+dx,y+dy);
          if (to >= 0 && (to === s.ep || (b[to] !== '.' && white(b[to]) !== s.white))) add(to);
        }
        continue;
      }
      const directions = {N:knight, B:diagonal, R:straight, Q:all, K:all}[kind];
      for (const [dx,dy] of directions) {
        for (let n=1; n<8; n++) {
          const to = index(x+n*dx,y+n*dy);
          if (to < 0 || (b[to] !== '.' && white(b[to]) === s.white)) break;
          add(to);
          if (kind === 'K' || kind === 'N' || b[to] !== '.') break;
        }
      }
      if (kind === 'K' && s.rights && !check(s)) {
        for (const dir of [-1,1]) {
          const rook = from+(dir === 1 ? 3 : -4);
          if (!s.rights.includes(rookRights[rook])) continue;
          if (b[from+dir] !== '.' || b[from+2*dir] !== '.' || (dir < 0 && b[from-3] !== '.')) continue;
          if (!attacked(b,from+dir,!s.white)) add(from+2*dir);
        }
      }
    }
    return list;
  }

  function key(s, legal) {
    const ep = s.ep >= 0 && legal.some(m => m.to === s.ep && s.board[m.from].toUpperCase() === 'P');
    return s.board.join('') + s.white + s.rights + (ep ? s.ep : '-');
  }

  function result(s,legal,repetitions) {
    if (!legal.length) return check(s) ? (s.white ? 'Checkmate · Computer wins' : 'Checkmate · You win!') : 'Draw · Stalemate';
    if (s.quiet >= 100) return 'Draw · 50 moves';
    if (repetitions >= 3) return 'Draw · Repetition';
    const pieces = s.board.join('').toUpperCase().replace(/[.K]/g,'');
    if (/^[BN]?$/.test(pieces)) return 'Draw · Insufficient material';
    if (/^B+$/.test(pieces)) {
      const colors = new Set();
      s.board.forEach((p,i) => { if (p.toUpperCase() === 'B') colors.add((rank(i)+file(i))%2); });
      if (colors.size === 1) return 'Draw · Insufficient material';
    }
    return '';
  }

  const value = {P:100,N:320,B:330,R:500,Q:900,K:0,'.':0};
  function score(s) {
    let total = 0;
    s.board.forEach((p,i) => {
      if (p === '.') return;
      const type = p.toUpperCase();
      const center = 7 - Math.abs(file(i)-3.5) - Math.abs(rank(i)-3.5);
      const bonus = type === 'P' ? (white(p) ? 6-rank(i) : rank(i)-1)*7 + center*2
        : type === 'K' ? -center*4 : center*(type === 'N' ? 7 : 2);
      total += (white(p) ? 1 : -1)*(value[type]+bonus);
    });
    return s.white ? total : -total;
  }

  // Negamax with capture ordering and alpha-beta pruning.
  function search(s,depth,alpha,beta,stats,line) {
    stats.nodes++;
    if (!depth) return score(s);
    const options = moves(s);
    if (!options.length) return check(s) ? -100000-depth : 0;
    const priority = m => value[s.board[m.to].toUpperCase()] + (m.promotion ? 900 : 0);
    options.sort((a,b) => priority(b)-priority(a));
    for (const move of options) {
      const reply = [];
      const rating = -search(play(s,move),depth-1,-beta,-alpha,stats,reply);
      if (rating > alpha) {
        alpha = rating;
        line.splice(0,line.length,move,...reply);
      }
      if (alpha >= beta) { stats.cutoffs++; break; }
    }
    return alpha;
  }

  function* explore(s,legal,depth,stats={}) {
    const started = performance.now();
    Object.assign(stats,{nodes:1,cutoffs:0,depth,branches:[]});
    let best, high = -Infinity;
    for (const move of legal) {
      const line = [];
      const evaluation = -search(play(s,move),depth-1,-Infinity,Infinity,stats,line);
      const rating = evaluation + Math.random()*(depth === 1 ? 90 : 5);
      stats.branches.push({move,evaluation,line});
      if (rating > high) { high = rating; best = move; }
      yield;
    }
    stats.elapsed = performance.now()-started;
    stats.chosen = best;
    stats.branches.sort((a,b)=>b.evaluation-a.evaluation);
    return best;
  }
  function choose(s,legal,depth,stats={}) {
    const search = explore(s,legal,depth,stats);
    while (!search.next().done) { /* synchronous mode for tests */ }
    return stats.chosen;
  }
  return {start, moves, play, white, name, check, key, result, choose, explore};
})();
