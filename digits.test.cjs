const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=vm.runInNewContext(['digit-model','digit-reader'].map(n=>fs.readFileSync('site/'+n+'.js','utf8')).join('\n')+'\nreadDigit',{atob});
// Independent stroke fixtures exercise the same RGBA input as a drawing pad.
const loop=(x,y,w,h)=>Array.from({length:49},(_,i)=>[x+w*Math.sin(i*Math.PI/24),y-h*Math.cos(i*Math.PI/24)]);
const digits=[
  [loop(5,5,3.6,5)],
  [[[5,0],[5,10]]],
  [[[1,2],[2,.6],[4,0],[7,.3],[8,2],[7,4],[1,10],[9,10]]],
  [[[1,1],[4,0],[7,.4],[8,2],[7,4],[4,5],[7,5.4],[8,7],[7,9],[4,10],[1,9]]],
  [[[7,0],[1,6],[9,6]],[[7,0],[7,10]]],
  [[[9,0],[2,0],[2,4],[5,4],[8,5],[9,7],[8,9],[5,10],[2,9]]],
  [[[7,0],[4,1],[2,4],[2,8],[3,9.5],[5,10],[8,9],[8,6],[6,5],[4,5],[2,6]]],
  [[[1,0],[9,0],[3,10]]],
  [loop(5,2.5,3,2.5),loop(5,7.5,3.5,2.5)],
  [loop(5,2.5,3,2.5),[[8,2.5],[8,10]]],
];
function draw(strokes,scale,tilt){
  const bytes=new Uint8ClampedArray(240*240*4);
  for(const stroke of strokes){
    let prev;
    for(const [x,y] of stroke){
      const a=110+scale*(x-5+tilt*(y-5)),b=123+scale*(y-5);
      if(prev){
        const dx=a-prev[0],dy=b-prev[1],n=Math.ceil(Math.hypot(dx,dy));
        for(let j=0;j<=n;j++){
          const u=Math.round(a-dx*j/n),v=Math.round(b-dy*j/n);
          for(let i=-8;i<=8;i++)for(let k=-8;k<=8;k++)if(i*i+k*k<=72)bytes[4*((v+k)*240+u+i)+3]=255;
        }
      }
      prev=[a,b];
    }
  }
  return read(bytes,240);
}
assert.equal(draw([],15,0),null);
assert.equal(draw([[[1,5],[9,5]]],15,0),null);
let correct=0;
for(const scale of [10,17])for(const tilt of [0,-.2,.12]){
  const guesses=digits.map(d=>draw(d,scale,tilt).first);
  console.log(scale,tilt,guesses.join(''));
  correct+=guesses.filter((n,i)=>i===n).length;
}
console.log(correct,'of 60 stroke fixtures');
assert.ok(correct>=54);
