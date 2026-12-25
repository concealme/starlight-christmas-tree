// Tree coordinates run from -0.5 at the tip to 0.5 at the foot.
// Each needle has a second, persistent destination in the beating heart.
const TAU=Math.PI*2, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,x)=>a+(b-a)*x;
function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function buildNeedles(){
  const rand=rng(121224), out=[], sparks=[];
  function add(x,y,z,r,g,b,size,glint){
    const a=rand()*TAU, t=rand(), s=Math.sin(a), c=Math.cos(a);
    const u=1-Math.pow(t,glint?2.2:1.45)*.99;
    const hx=.306*u*s*s*s, hy=.015-.0185*u*(13*c-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+2.5);
    const hz=(rand()-.5)*.31*Math.sqrt(1-u*u);
    (glint?sparks:out).push(x,y,z,hx,hy,hz,r,g,b,size,rand(),u);
  }
  // Staggered whorls, with side twigs growing from the main branch.
  for(let layer=0;layer<14;layer++){
    const v=(layer+1)/14, count=8+Math.round(v*20);
    for(let k=0;k<count;k++){
      const a=TAU*(k+rand()*.45)/count+layer*2.4, ca=Math.cos(a),sa=Math.sin(a);
      const length=(.019+v*.301)*(.84+rand()*.23);
      const root=v-.120+rand()*.027, bow=(rand()-.5)*.085*v;
      const dose=.69+rand()*.84, base=rand();
      const steps=10+Math.floor(v*16);
      for(let j=0;j<steps;j++){
        const f=(j+rand()*.5)/steps;
        const radius=length*(.18+.82*f), y0=root+(.117-.018*v)*Math.pow(f,.78)-.022*Math.pow(f,7);
        const lateral=bow*Math.sin(f*Math.PI);
        for(let side=-1;side<=1;side+=2){
          const sideLength=(.009+v*.038)*(1-.66*f)*(.56+.8*rand());
          const up=(rand()-.62)*.066, tint=rand();
          for(let p=0;p<7;p++){
            const n=(p+rand())/7;
            const d=radius+n*sideLength*.85+(rand()-.5)*.013;
            const w=lateral+n*side*sideLength+(rand()-.5)*.015;
            const y=y0+n*up+(rand()-.5)*.019;
            if(y<.002)continue;
            const hot=rand(), l=dose*(.31+f*.42+.48*n)*(.28+1.33*hot*hot);
            const x=sa*d+ca*w, z=ca*d-sa*w;
            add(x,y-.5,z,l*(.036+.137*tint+.058*base),l*(.436+.286*base),l*(.209+.204*base),.0017+rand()*.0037,false);
            if(rand()<.094){
              const gold=rand()<.49;
              add(x,y-.5,z,gold?1:.42+rand()*.44,gold?.62+rand()*.29:1,gold?.23+rand()*.38:.62,.0017+rand()*.0035,true);
            }
          }
        }
      }
    }
  }
  // Each point keeps its own azimuth, height and radial distance for reversible dispersion.
  const array=new Float32Array(out.concat(sparks)),field=new Float32Array(array.length/4);
  for(let n=0;n<field.length;n+=3){
    const y=rand()*2-1;
    field[n]=rand()*TAU;
    field[n+1]=y*.415+(rand()-.5)*.15;
    field[n+2]=Math.sqrt(rand()*(1-.48*y*y))*(.8+.46*rand())
  }
  return {array,field,count:out.length/12,extra:sparks.length/12};
}
const scatterDensity=1.2;
const vsSource=`
precision highp float;
attribute vec3 tree,heart,tint,spec,field;
uniform vec2 viewport,center;
uniform float scale,angle,tilt,seconds,opening,morph,scatter,spread;
uniform mediump float lightPass;
varying mediump vec4 vColour;
void main(){
  float seed=spec.y;
  float t=seconds;
  float twinkle=sin(seed*151.+t*(1.2+3.1*seed))*.5+.5;
  float m=smoothstep(seed*.16,.84+seed*.16,morph);
  float appear=smoothstep(0.,.23,opening*1.09-(tree.y+.5)*.73-seed*.125);
  float a=angle+2.8*pow(1.-appear,2.);
  float cs=cos(a),sn=sin(a);
  vec3 p=vec3(cs*tree.x+sn*tree.z,tree.y,cs*tree.z-sn*tree.x);
  float drift=smoothstep(.17*seed,.82+.18*seed,scatter);
  float wave=4.*drift*(1.-drift);
  if(scatter>0.){
    float theta=field.x+angle+.48*wave+t*(.022+.035*seed);
    vec3 dest=vec3(spread*sin(theta)*field.z,field.y+.012*sin(t+seed*61.),.405*cos(theta)*field.z);
    p=mix(p,dest,drift);
    p.y+=wave*.085*sin(field.x*2.+3.*scatter);
  }
  float face=smoothstep(-.07,.17,p.z);
  p.yz=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*p.yz;
  p.xz*=1.+.52*(1.-appear);
  p.y+=.085*(1.-appear);
  float beat=1.+.026*pow(max(0.,sin(3.45*t)),4.)+.009*sin(t*3.45);
  vec3 h=heart*beat;
  h.x+=h.z*.13*sin(.65*t);
  float fly=4.*m*(1.-m);
  vec3 q=mix(p,h,m);
  q.xy+=vec2(cos(seed*431.+m*3.),sin(seed*431.+m*3.))*(.024+.174*seed)*fly;
  q.z+=fly*.11*sin(seed*31.);
  float k=3.5/(3.5-q.z);
  vec2 pixel=center+q.xy*k*scale;
  gl_Position=vec4((pixel/viewport*2.-1.)*vec2(1.,-1.),0.,1.);
  float size=spec.x*scale*k;
  float rim=smoothstep(.80,1.,spec.z);
  vec3 rose=mix(vec3(.95,.045,.12),vec3(1.,.285,.25),seed);
  rose=mix(rose,vec3(1.,.67,.35),rim*seed);
  vec3 colour=tint*(.59+.6*face)*(.87+twinkle*.35);
  float alpha=.81;
  if(lightPass>.5){
    colour=tint*(.44+.56*face);
    alpha=.49+.51*pow(twinkle,2.);
    rose=mix(vec3(1.,.36,.22),vec3(1.,.91,.61),twinkle);
    size*=1.19+twinkle*1.18;
  }else{
    alpha*=.72+.28*face;
    alpha=mix(alpha,(.28+.64*rim)*(.47+.53*twinkle),m);
    size*=mix(1.25,1.05,m);
  }
  colour=mix(colour,rose,m);
  colour=mix(colour,vec3(1.,.77,.31),(.54*wave+.21*drift)*(1.-m));
  // Thin the dense fir canopy to leave dark space between floating lights.
  float airy=smoothstep(0.,.89,scatter);
  float density=clamp(spread*1.32,.54,1.)*${scatterDensity.toFixed(2)};
  float edge=1.-smoothstep(.29,.515,abs(field.y));
  float sparkle=fract(seed*237.41);
  float lit=step(1.-density*mix(.101,.36,lightPass),sparkle);
  size*=mix(1.,mix(.68,1.14,lightPass),airy);
  alpha*=mix(1.,(.037+lit*.90)*(.13+.87*edge),airy);
  colour=mix(colour,vec3(1.,.73,.32),max(.82*fly,.94*(1.-appear)));
  vColour=vec4(colour,alpha*appear*(1.-.18*fly));
  gl_PointSize=max(1.,size);
}`;
const fsSource=`
precision mediump float;
varying mediump vec4 vColour;
uniform float lightPass;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float r=dot(p,p);
 float falloff=lightPass>.5?exp(-r*6.):1.-smoothstep(.0,1.,r);
 float a=falloff*vColour.a;
 gl_FragColor=vec4(vColour.rgb*a,a);
}`;
function particleEngine(canvas){
  const cloud=buildNeedles();
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true});
  if(!gl)return softEngine(canvas,cloud);
  function shader(type,source){
    const obj=gl.createShader(type);gl.shaderSource(obj,source);gl.compileShader(obj);
    if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(obj));
    return obj;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vsSource));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fsSource));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,cloud.array,gl.STATIC_DRAW);
  ['tree','heart','tint','spec'].forEach((key,i)=>{
    const id=gl.getAttribLocation(program,key);gl.enableVertexAttribArray(id);
    gl.vertexAttribPointer(id,3,gl.FLOAT,false,48,12*i);
  });
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,cloud.field,gl.STATIC_DRAW);
  const fieldLoc=gl.getAttribLocation(program,'field');
  gl.enableVertexAttribArray(fieldLoc);gl.vertexAttribPointer(fieldLoc,3,gl.FLOAT,false,0,0);
  const loc={};
  const params=['angle','tilt','seconds','opening','morph','scatter','spread'];
  for(const key of ['viewport','center','scale','lightPass',...params])loc[key]=gl.getUniformLocation(program,key);
  gl.enable(gl.BLEND);gl.clearColor(0,0,0,0);
  return function drawCloud(v){
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(loc.viewport,canvas.width,canvas.height);
    gl.uniform2f(loc.center,v.x*v.dpr,v.y*v.dpr);
    gl.uniform1f(loc.scale,v.size*v.dpr);
    for(const k of params)gl.uniform1f(loc[k],v[k]);
    gl.uniform1f(loc.lightPass,0);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS,0,cloud.count);
    gl.uniform1f(loc.lightPass,1);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.drawArrays(gl.POINTS,cloud.count,cloud.extra);
  }
}
// A lighter software path for web views without WebGL.
function softEngine(canvas,cloud){
  const c=canvas.getContext('2d'),p=cloud.array;
  return v=>{
    c.setTransform(v.dpr,0,0,v.dpr,0,0);c.clearRect(0,0,v.w,v.h);
    const m=v.morph, ca=Math.cos(v.angle),sa=Math.sin(v.angle);
    for(let i=0;i<p.length;i+=36){
      if(p[i+1]+.5>v.opening*1.16)continue;
      if(p[i+10]<v.scatter*(1-.11*scatterDensity))continue;
      const f=cloud.field,j=i/4,theta=f[j]+v.angle+.036*v.seconds;
      const z=mix(p[i+2]*ca-p[i]*sa,Math.cos(theta)*f[j+2]*.405,v.scatter);
      const y0=mix(p[i+1],f[j+1],v.scatter);
      const k=v.size*3.5/(3.5-mix(z*v.ct-y0*v.st,p[i+5],m));
      const x=mix(mix(p[i]*ca+p[i+2]*sa,Math.sin(theta)*f[j+2]*v.spread,v.scatter),p[i+3],m);
      const y=mix(y0*v.ct+z*v.st,p[i+4],m);
      c.globalAlpha=(.4+.35*p[i+10])*(z<0?.56:1);
      c.fillStyle=m>.5?(p[i+11]>.94?'#ffb791':'#e54850'):i>=cloud.count*12?'#ffe794':p[i+7]>.35?'#379860':'#105437';
      const size=k*p[i+9]*.92;c.fillRect(v.x+x*k,v.y+y*k,size,size);
    }
  }
}
