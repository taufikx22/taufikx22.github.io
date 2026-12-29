// Match the crop, pooling and centering used by train_digits.py.
const readDigit = (() => {
  const layers=digitWeights.map(([width,scale,encoded])=>{
    const weights=Float32Array.from(atob(encoded),c=>((c.charCodeAt(0)<<24)>>24)*scale);
    return input=>{
      const output=weights.slice(-width);
      for(let i=0;i<input.length;i++)if(input[i]>0){
        for(let j=0;j<width;j++)output[j]+=input[i]*weights[i*width+j];
      }
      return output;
    };
  });
  return (pixels,size)=>{
    let l=size,t=size,r=-1,b=-1;
    for(let i=0;i<size*size;i++){
      if(pixels[4*i+3]<64)continue;
      const x=i%size,y=Math.floor(i/size);
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    const w=r-l+1,h=b-t+1;
    if(h<size*.15 || w>h*1.55)return null;
    const width=Math.max(2,Math.min(11,Math.round(11*w/h)));
    const input=new Float32Array(144),counts=new Uint32Array(144);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=Math.floor((y+.5)*12/h)*12+Math.floor((x+.5)*width/w)+Math.floor((12-width)/2);
      input[i]+=pixels[4*((y+t)*size+x+l)+3];
      counts[i]++;
    }
    for(let i=0;i<144;i++)if(counts[i])input[i]/=255*counts[i];
    const scores=layers.reduce((a,layer)=>layer(a),input);
    const order=Array.from(scores.keys()).sort((a,b)=>scores[b]-scores[a]);
    return {first:order[0],second:order[1],uncertain:scores[order[0]]-scores[order[1]]<3};
  };
})();
