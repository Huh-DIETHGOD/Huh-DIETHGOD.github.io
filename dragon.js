// 游龙。以空间曲线为脊柱，在每个截面上排鳞，再把龙鬃、龙须挂到各自的关节。
// 头部用独立的透明插画，山水画只随阅读位置变化。
function createDragon(canvas, headImage) {
  'use strict';
  const g=canvas.getContext('2d',{alpha:true});
  const {cos,sin,PI,hypot,abs,max,min,pow}=Math;
  const tau=PI*2, cycle=10;
  const clamp=x=>max(0,min(1,x));
  const blend=(a,b,t)=>a+(b-a)*t;
  const bell=x=>Math.exp(-x*x);
  const grey=Array.from({length:256},(_,i)=>'rgb('+i+','+i+','+i+')');
  const ink=x=>grey[max(0,min(255,Math.round(x)))];
  const rand=i=>{const a=sin(i*73.149+9.41)*7621.35;return a-Math.floor(a);};
  let w=0,h=0,pixel=1,small=false,unit=1,boxH=0;
  let progress=0,time=0,running=false,last=0,raf=0,dirty=true;
  let joints=[],length=0;
  const grain=document.createElement('canvas');
  grain.width=grain.height=256;
  const film=grain.getContext('2d'),dots=film.createImageData(256,256);
  for(let i=0;i<dots.data.length;i+=4){
    const grey=rand(i)>.53?255:10;
    dots.data.set([grey,grey,grey,rand(i+1)*34],i);
  }
  film.putImageData(dots,0,0);
  const texture=g.createPattern(grain,'repeat');
  // Each cubic gives the centre in page coordinates and a relative depth.
  // The tangents at the joins match. The path runs through all four chapters.
  function buildSpine(){
    const hx=small ? .36 : .256;
    const neck=small ? .315 : .296;
    const mapX=x=>x*w;
    const mapY=y=>y<1 ? y*boxH : boxH+(y-1)*h;
    const path=[
      [hx,neck,.30],
      [small ? .14:.137,neck+.028,.42],[small?-.025:.008,.36,.10],[small ? .11:.088,.493,-.35],
      [small ? .26:.164,.63,-.78],[small ? .88:.413,.52,.19],[small ? .63:.329,.721,.53],
      [small ? .42:.275,.854,.72],[small ? .14:.16,.837,.06],[small ? .29:.251,.967,-.40],
      [small ? .46:.336,1.12,-.70],[.135,1.06,-.17],[small ? .18:.125,1.38,.12],
      [.113,1.68,.60],[.248,1.86,.49],[.52,1.946,-.27],
      [.81,2.04,-.69],[.91,2.11,-.13],[.848,2.37,.49],
      [.79,2.61,.92],[.52,2.67,.65],[.30,2.91,-.15],
      [.08,3.15,-.75],[.17,3.33,-.54],[.267,3.44,-.3],
      [.37,3.55,-.08],[.54,3.49,.17],[.576,3.68,.24]
    ].map(([x,y,z])=>[mapX(x),mapY(y),z*unit*110]);
    const dense=[];
    length=0;
    for(let i=0;i<path.length-1;i+=3){
      for(let j=0;j<=160;j++){
        if(i&&j===0)continue;
        const t=j/160,a=1-t;
        const v=path[i].map((c,k)=>a*a*a*c+3*t*a*a*path[i+1][k]+3*t*t*a*path[i+2][k]+t*t*t*path[i+3][k]);
        const prev=dense.at(-1);
        if(prev)length+=hypot(v[0]-prev.x,v[1]-prev.y,v[2]-prev.z);
        dense.push({x:v[0],y:v[1],z:v[2],s:length});
      }
    }
    // Equal chord-length sampling keeps the texture and tufts attached to the body.
    const n=Math.ceil(length/(unit*12));
    joints=[];
    let idx=1;
    for(let i=0;i<=n;i++){
      const s=i/n*length;
      while(idx<dense.length-1 && s>dense[idx].s)idx++;
      const a=dense[idx-1],b=dense[idx],q=(s-a.s)/(b.s-a.s),f=i/n;
      const x=blend(a.x,b.x,q),y=blend(a.y,b.y,q),z=blend(a.z,b.z,q);
      const reach=clamp((y-boxH*.86)/(.56*h));
      const radius=blend(unit*(small?41:43),min(h*.082,w*(small ? .089:.062)),reach)
        *(1-.16*f)*pow(clamp((1-f)/.32),.87);
      joints.push({X:x,Y:y,Z:z,s,f,R:radius});
    }
    for(let i=0;i<=n;i++){
      const j=joints[i],a=joints[max(i-4,0)],b=joints[min(i+4,n)];
      const l=hypot(b.X-a.X,b.Y-a.Y);
      j.px=-(b.Y-a.Y)/l; j.py=(b.X-a.X)/l;
    }
  }
  function resize(width,height,mobile){
    w=width;h=height;small=mobile;
    pixel=min(1.75,devicePixelRatio||1,2100/w);
    canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel);
    boxH=small?min(h*.67,w*1.54):h;
    unit=small ? min(w/760,boxH/915) : min(w/1460,h/835);
    buildSpine();
    schedule();
  }
  function curve(t){
    const scroll=progress*h;
    for(const j of joints){
      const u=j.s/unit;
      const phase=t-u*.0054;
      const bend=sin(phase)*.77+.23*sin(phase*2+.6);
      const lead=bell(u/340),tail=clamp((j.f-.71)*4);
      const amp=unit*(small?34:32)*(1+tail*.4);
      const sway=amp*bend;
      const z=j.Z+unit*49*cos(phase+.41);
      // Lateral wave travels away from the head, with a smaller depth component.
      j.x=j.X+sway*j.px+unit*41*cos(t-.2)*lead;
      j.y=j.Y+sway*j.py+unit*10*cos(t*2)*lead-scroll;
      j.z=z;
      j.r=j.R*(1+z/(unit*850));
      j.spin=.18*sin(phase+.7)+.07*cos(phase*2);
    }
    for(let i=0;i<joints.length;i++){
      const a=joints[max(0,i-1)],b=joints[min(i+1,joints.length-1)],j=joints[i];
      const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,flat=hypot(dx,dy)||.01;
      j.tx=dx/flat;j.ty=dy/flat;
      j.tz=dz/hypot(flat,dz);
      j.light=1-.16*bell((j.Y/boxH-.49)/.1)-.17*bell((j.Y/boxH-.84)/.081)-.1*bell((j.Y/boxH-1.07)/.15);
      j.light*=.94+.06*cos(j.Z/(100*unit));
    }
  }
  function vertex(j,angle){
    const across=sin(angle)*j.r,depth=cos(angle)*j.r*j.tz;
    return [j.x-j.ty*across-j.tx*depth,j.y+j.tx*across-j.ty*depth];
  }
  function visible(j){
    const margin=160*unit+j.r*2;
    return j.y> -margin && j.y<h+margin && j.x> -margin && j.x<w+margin;
  }
  function scales(start,end){
    // The inner tube fills the tiny spaces between the overlapping scales.
    g.beginPath();
    for(let i=start;i<=end;i++){
      const a=joints[i];g.lineTo(a.x-a.ty*a.r,a.y+a.tx*a.r);
    }
    for(let i=end;i>=start;i--){
      const a=joints[i];g.lineTo(a.x+a.ty*a.r,a.y-a.tx*a.r);
    }
    g.closePath();g.fillStyle='#9a9a9a';g.fill();
    const count=small?10:13,step=PI/count,edge=PI/2;
    const top=joints.length-1;
    for(let i=end;i>=start;i--){
      const a=joints[i],b=joints[min(top,i+1)],c=joints[min(top,i+2)];
      if(a.r<.8)continue;
      const twist=a.spin+((i%2)*.5-1)*step;
      for(let m=0;m<=count+2;m++){
        const left=max(-edge,twist-edge+m*step),right=min(edge,twist-edge+(m+1)*step);
        if(left>=right)continue;
        const mid=(left+right)*.5, side=sin(mid),front=cos(mid);
        const p0=vertex(a,left),p1=vertex(a,right),p2=vertex(b,right),tip=vertex(c,mid),p3=vertex(b,left);
        const light=clamp(.52*front-.63*side*a.tx+.23*side*a.ty+.18);
        const shine=38*pow(abs(side),5)+25*bell((side+.38*a.tx)/.29);
        const k=rand(i*40+m);
        const l=(65+light*142+shine+(k-.5)*43)*a.light;
        const grad=g.createLinearGradient((p0[0]+p1[0])*.5,(p0[1]+p1[1])*.5,tip[0],tip[1]);
        grad.addColorStop(0,ink(l-73));
        grad.addColorStop(.50,ink(l-33));
        grad.addColorStop(.85,ink(l+12));
        grad.addColorStop(1,ink(l+32));
        g.beginPath();g.moveTo(...p0);g.lineTo(...p1);g.lineTo(...p2);
        g.quadraticCurveTo(tip[0]*1.9-(p2[0]+p3[0])*.45,tip[1]*1.9-(p2[1]+p3[1])*.45,p3[0],p3[1]);
        g.closePath();g.fillStyle=grad;g.fill();
        g.beginPath();g.moveTo(...p2);
        g.quadraticCurveTo(tip[0]*1.9-(p2[0]+p3[0])*.45,tip[1]*1.9-(p2[1]+p3[1])*.45,p3[0],p3[1]);
        g.strokeStyle=ink(l+28+k*60);g.lineWidth=unit*(.38+k*.75);g.stroke();
      }
    }
  }
  function crest(first,last,t){
    const n=joints.length-1;
    // Filaments first follow the curve of the back, then trail behind the body.
    for(let i=last;i>=first;i--){
      const a=joints[i],k=rand(i+4);
      const tail=clamp((a.f-.906)/.07);
      const width=a.r*(.55+k*.48)+unit*(7+tail*32);
      const span=8+Math.floor(k*8)+Math.floor(tail*7);
      const b=joints[min(n,i+Math.floor(span*.34))],c=joints[min(n,i+Math.floor(span*.66))],d=joints[min(n,i+span)];
      const phase=t*2-i*.116+k*1.3;
      // Reduce the length of the visible ridge on the inside of a tight curl.
      const curve=clamp(.9+1.9*(a.tx*b.ty-a.ty*b.tx));
      const root=a.r*(.9+k*.11);
      const offset=width*curve;
      const lift=b.r+offset*(.58+.33*cos(phase));
      const arc=c.r+offset*(.25+.29*sin(phase+.3));
      const endD=d.r+offset*(.8+.47*sin(phase-1.1))*(.3+k);
      const sx=a.x-a.ty*root,sy=a.y+a.tx*root;
      const bx=b.x-b.ty*lift,by=b.y+b.tx*lift;
      const cx=c.x-c.ty*arc,cy=c.y+c.tx*arc;
      const trail=max(0,i+span-n)*unit*7;
      const ex=d.x-d.ty*endD+d.tx*trail,ey=d.y+d.tx*endD+d.ty*trail;
      const thick=width*(.18+.25*k);
      const specular=g.createLinearGradient(sx,sy,ex,ey);
      specular.addColorStop(0,ink(124*a.light));
      specular.addColorStop(.35,ink((220+43*k)*a.light));
      specular.addColorStop(.58,ink((168+67*k)*a.light));
      specular.addColorStop(1,'rgba(255,255,255,.82)');
      g.beginPath();g.moveTo(sx,sy);
      g.bezierCurveTo(bx-b.ty*thick,by+b.tx*thick,cx,cy,ex,ey);
      g.bezierCurveTo(cx+c.ty*thick*.7,cy-c.tx*thick*.7,bx+b.ty*thick*.82,by-b.tx*thick*.82,sx,sy);
      g.fillStyle=specular;g.fill();
      for(let j=0;j<5;j++){
        const delta=thick*(rand(j*734+i)-.5)*2.8;
        g.beginPath();g.moveTo(sx,sy);
        g.bezierCurveTo(bx+b.ty*delta,by-b.tx*delta,cx+c.ty*delta,cy-c.tx*delta,ex-d.ty*delta*.6,ey+d.tx*delta*.6);
        g.lineWidth=unit*(j===1?1.26:.67);
        g.strokeStyle=j===0?'#39393956':j===1?'#ffffffe6':'#ffffff8e';
        g.stroke();
      }
    }
  }
  function whisker(x,y,t,num){
    const d=unit*(small ? .85 : 1);
    const endX=d*(294-num*28+13*cos(t)),endY=d*(num*28-9-sin(t-1.2)*39);
    const x1=98*d, y1=d*(num*21+sin(t)*43);
    const x2=194*d,y2=d*(num*29-64*cos(t-.82));
    const x3=endX*.85,y3=endY-d*(22+sin(t+.9)*10);
    const end=(base,offset)=>base+offset*d;
    g.save();g.translate(x,y);
    g.beginPath();g.moveTo(0,-1*d);
    g.bezierCurveTo(x1,end(y1,-2),x2,end(y2,-1.6),x3,end(y3,-1));
    g.bezierCurveTo(x3+(x3-x2)*.4,y3+(y3-y2)*.4-1*d,endX-d*13,endY-d*28,endX,endY);
    g.bezierCurveTo(endX-d*13,endY-d*26,x3+(x3-x2)*.4,y3+(y3-y2)*.4+1*d,x3,end(y3,1));
    g.bezierCurveTo(x2,end(y2,1.6),x1,end(y1,2),0,d);
    g.strokeStyle='#292e3285';g.lineWidth=d;g.stroke();
    g.fillStyle='#f6f6f5';g.fill();g.restore();
  }
  function head(t){
    const a=joints[0];
    if(!visible(a)||!headImage.naturalWidth)return;
    const ww=unit*(small?450:474)*(1+.025*cos(t+.6)),hh=ww*.5;
    const angle=-.073+.09*sin(t-.95)+.035*cos(2*t+.2);
    g.save();g.translate(a.x,a.y);g.rotate(angle);
    // Rigid attachment at the base of the skull. The painted face does not deform.
    g.drawImage(headImage,-ww*.61,-hh*.54,ww,hh);
    whisker(ww*.302,-hh*.059,t*2,0);
    whisker(ww*.325,-hh*.061,t*2+.83,1);
    g.restore();
  }
  function draw(){
    if(!w||!joints.length)return;
    g.setTransform(pixel,0,0,pixel,0,0);
    g.clearRect(0,0,w,h);
    const t=time*tau/cycle;
    curve(t);
    let first=0,last=joints.length-1;
    while(first<last&&!visible(joints[first]))first++;
    while(last>first&&!visible(joints[last]))last--;
    if(first===last)return;
    g.lineJoin='round';
    scales(first,last);
    crest(first,last,t);
    // Suspended grain and drifting fog share the scenery's light.
    const fog=g.createLinearGradient(0,-progress*h,0,boxH+3*h-progress*h);
    const map=(y)=>min(1,(y<1?y*boxH:boxH+(y-1)*h)/(boxH+3*h));
    for(const [y,opacity] of [[0,1],[.32,1],[.48,.58],[.65,.98],[.76,.83],[.88,.38],[1.06,.77],[1.32,.98],[1.72,.84],[1.91,.47],[2.16,.88],[2.47,1],[2.87,.6],[3.28,.92],[3.7,.62],[4,0]]){
      fog.addColorStop(map(y),'rgba(255,255,255,'+opacity+')');
    }
    g.globalCompositeOperation='source-atop';
    g.fillStyle=texture;g.fillRect(0,0,w,h);
    g.globalCompositeOperation='destination-in';
    g.fillStyle=fog;g.fillRect(0,0,w,h);
    g.globalCompositeOperation='source-over';
    head(t);
  }
  function tick(now){
    raf=0;
    if(running){
      if(last)time=(time+min(.08,(now-last)/1000))%cycle;
      last=now;
    }
    if(dirty || running)draw();
    dirty=false;
    if(running)raf=requestAnimationFrame(tick);
  }
  function schedule(){dirty=true;if(!raf)raf=requestAnimationFrame(tick);}
  headImage.addEventListener('load',schedule);
  return {
    resize,
    move(p){progress=p;schedule();},
    pause(stop){running=!stop;last=0;schedule();}
  };
}

