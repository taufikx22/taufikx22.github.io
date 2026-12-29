const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync(__dirname + '/site/chess-engine.js','utf8');
const r = vm.runInThisContext(code + '\nchessRules');
function count(s,depth) {
  if (!depth) return 1;
  return r.moves(s).reduce((n,m) => n+count(r.play(s,m),depth-1),0);
}
function line(moves) {
  let state = r.start();
  for (const text of moves.split(' ')) {
    const move = r.moves(state).find(m => r.name(m.from)+r.name(m.to) === text);
    assert.ok(move,text);
    state = r.play(state,move);
  }
  return state;
}
assert.equal(count(r.start(),3),8902);
const castle=line('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 e1g1');
assert.equal(castle.board.slice(60,64).join(''),'.RK.');
assert.equal(castle.rights,'kq');
const ep=line('e2e4 a7a6 e4e5 d7d5 e5d6');
assert.equal(ep.board[19],'P');
assert.equal(ep.board[27],'.');
const mate=line('f2f3 e7e5 g2g4 d8h4');
assert.match(r.result(mate,r.moves(mate),1),/Computer wins/);
const promote={...r.start(),rights:'',board:Array.from('....k...P' + '.'.repeat(51)+'K...')};
assert.equal(r.moves(promote).filter(m=>m.promotion).length,4);
const position=line('e2e4');
for(const depth of [1,2,3]){
  const legal=r.moves(position);
  const stats = {};
  const chosen = r.choose(position,legal,depth,stats);
  assert.ok(legal.includes(chosen));
  assert.equal(stats.chosen,chosen);
  assert.equal(stats.depth,depth);
  assert.equal(stats.branches.length,legal.length);
  assert.ok(stats.nodes > legal.length && stats.elapsed >= 0);
  for (const branch of stats.branches) {
    let state = r.play(position,branch.move);
    assert.ok(branch.line.length < depth);
    for (const move of branch.line) {
      assert.ok(r.moves(state).some(m => m.from === move.from && m.to === move.to && m.promotion === move.promotion));
      state = r.play(state,move);
    }
  }
}

// Queenside castling, and restrictions on castling through check or after a rook move.
const longCastle = line('d2d4 d7d5 c1f4 g8f6 b1c3 e7e6 d1d2 f8e7 e1c1');
assert.equal(longCastle.board.slice(56,61).join(''),'..KR.');
const openBoard = {...r.start(), board:Array.from('k....r..' + '.'.repeat(48) + 'R...K..R'), rights:'KQ'};
const castleTargets = s => r.moves(s).filter(m=>m.from===60 && Math.abs(m.to-60)===2).map(m=>m.to);
assert.deepEqual(castleTargets(openBoard),[58]);
const movedRook = line('h2h4 d7d5 h1h3 d5d4 h3h1');
assert.ok(!movedRook.rights.includes('K'));
const stale = {...r.start(),board:Array.from(('k.......' + '..Q.....' + '..K.....').padEnd(64,'.')),white:false,rights:''};
assert.match(r.result(stale,r.moves(stale),1),/Stalemate/);
assert.match(r.result(position,r.moves(position),3),/Repetition/);
assert.match(r.result({...position,quiet:100},r.moves(position),1),/50 moves/);
console.log('Chess tests passed');
