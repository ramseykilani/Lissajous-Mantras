/** Stippled portrait in spine coordinates. Rasterize only the static artwork. */
export function seatedFigure() {
  const sheet=document.createElement("canvas");
  sheet.width=1008;
  sheet.height=1050;
  const ctx=sheet.getContext("2d")!;
  ctx.scale(3,3);
  ctx.translate(49,0);
  function plane(d:string,x:number,y:number,x2:number,y2:number,...tones:string[]) {
    const gradient=ctx.createLinearGradient(x,y,x2,y2);
    tones.forEach((tone,i)=>gradient.addColorStop(i/(tones.length-1),tone));
    ctx.fillStyle=gradient;
    ctx.fill(new Path2D(d));
  }
  const light="#d6ece8", mist="#8bb4c3", slate="#405971", shadow="#172439", deep="#0d1526";
  for(const side of [1,-1]) {
    ctx.save();
    ctx.translate(119,0);
    ctx.scale(side,1);
    ctx.translate(-119,0);
    // Neck and shoulders
    plane(`M120 68 L103 70 Q105 91 98 96 C90 104 72 106 62 110
      C41 115 46 139 57 161 Q70 201 65 224 C63 238 49 251 48 278
      Q53 298 120 307Z`,55,115,115,138,mist,slate,"#2e445e",shadow);
    plane("M119 121 C100 113 83 109 65 111 Q92 111 101 108 L119 104Z",
      94,109,93,119,"#40597100","#84a9c47a");
    plane("M101 88 Q102 96 86 103 Q109 111 119 116 L119 91Z",
      112,91,102,110,deep,slate);
    // Inclined chin
    plane(`M120 25 C101 24 90 36 92 57 C86 53 91 72 96 72
      C98 81 108 93 115 94 H120Z`,92,48,120,58,light,slate,"#29394f",shadow);
    plane("M92 55 Q92 26 120 25 V47 Q98 42 92 55",116,25,116,46,light,"#97c4da77","#50688100");
    plane("M96 69 Q104 87 119 94 Q104 93 96 69",100,72,111,92,slate,"#597692");
    // Bent thigh behind the arm
    plane(`M120 273 C89 245 69 248 48 256 C26 263 -19 253 -24 279
      C-30 318 45 322 120 323Z`,42,254,48,311,mist,slate,shadow,deep);
    // Arm and upturned palm
    plane(`M68 110 Q47 110 44 132 C40 151 43 163 37 183
      C32 202 29 217 13 240 Q9 245 0 247 L-11 246 Q-13 248 -8 250
      L-18 251 Q-18 254 -10 255 Q-6 266 14 261 Q22 259 29 249
      C42 234 56 219 59 199 Q60 187 65 173 C71 154 72 137 68 130Z`,
      39,173,66,181,light,mist,slate,shadow);
    plane("M40 174 Q44 151 44 133 Q46 111 68 110 L74 135Z",
       44,119,68,139,light,"#98cfe477","#4d688000");
    plane("M-8 252 Q4 255 13 249 Q18 246 20 249 Q12 258 -8 252",6,249,6,256,light,mist);
    plane("M1 247 Q3 237 10 239 L16 245 L13 247 Q7 238 4 248Z",3,240,12,244,light,mist);
    ctx.restore();
  }
  // Crossed shins and tucked feet
  plane(`M259 274 C255 291 222 295 191 294 C141 293 103 315 76 313
    Q52 308 40 316 C31 327 59 333 81 331 C139 330 215 324 245 310 Q273 296 259 274`,
    164,290,168,324,mist,slate,shadow);
  plane(`M-24 279 C-19 303 35 289 79 301 Q126 316 154 316
    C168 316 180 306 199 312 L218 317 Q224 321 207 322
    Q202 328 181 329 C156 334 135 339 82 332 C45 327 -29 319 -24 279`,
    67,296,60,332,mist,slate,"#23354b",shadow);
  plane("M153 316 Q180 303 196 311 L217 317 Q189 310 153 320Z",
    176,309,177,319,light,slate);

  // Keep the grain still across reloads and playback.
  let seed=128;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pixels=ctx.getImageData(0,0,sheet.width,sheet.height);
  const data=pixels.data;
  for(let i=0;i<data.length;i+=4) {
    if(!data[i+3]) continue;
    const x=Math.abs((i/4%sheet.width)/3-168);
    const y=Math.floor(i/4/sheet.width)/3;
    // Let the lit edges dissolve into individual grains, particularly
    // where the forearms turn away from the light.
    const edge=Math.max(0,Math.min(1,(x-78)/47));
    const shade=1-.48*edge*Math.max(0,Math.min(1,(275-y)/18));
    const grain=(random()-.5)*85;
    for(let c=0;c<3;c++) data[i+c]=data[i+c]*shade+grain;
    data[i+3]*=.34+.48*random();
  }
  ctx.putImageData(pixels,0,0);
  ctx.fillStyle="#e0faff";
  for(let i=0;i<54000;i++) {
    const x=random()*336,y=random()*350;
    const value=data[4*(Math.floor(y*3)*sheet.width+Math.floor(x*3))+1];
    if(random()>value/210+.004) continue;
    const scatter=random()**6*18;
    ctx.globalAlpha=.2+.8*random();
    const r=.25+.6*random()**3;
    ctx.beginPath();
    ctx.arc(x-49+(random()-.5)*scatter,y+(random()-.5)*scatter,r,0,Math.PI*2);
    ctx.fill();
  }
  return sheet.toDataURL();
}
