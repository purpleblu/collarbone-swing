(() => {
  const globe = document.querySelector('#globe');
  const stars = document.querySelector('#stars');
  const pause = document.querySelector('#pause');
  const ctx = globe.getContext('2d');
  const tau = Math.PI * 2;
  let seed = 296;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // Coordinates in the orbital scene share the SVG's 760 x 640 design space.
  function drawSpace() {
    const g = stars.getContext('2d');
    const rect = stars.getBoundingClientRect();
    const frame = stars.parentElement.getBoundingClientRect();
    const ratio = Math.min(2, devicePixelRatio);
    stars.width = rect.width * ratio;
    stars.height = rect.height * ratio;
    const scale = frame.width / 760;
    g.scale(scale * ratio, scale * ratio);
    g.translate((frame.left - rect.left) / scale, (frame.top - rect.top) / scale);
    for (let i = 0; i < 1750; i++) {
      let x = random()*1600-655, y = random()*1350-540;
      let strength = Math.min(1, Math.max(.08,(x+300)/600)) * (y < 0 ? .22 : 1);
      let size = .25 + random()**5 * 1.05;
      g.fillStyle = 'rgba(147,209,255,' + strength * (.15+random()*.75) + ')';
      g.beginPath();
      g.arc(x,y,size,0,tau);
      g.fill();
      if(size>1.18 && random()>.68) {
        let light = g.createRadialGradient(x,y,0,x,y,9);
        light.addColorStop(0,'rgba(115,232,255,'+strength*.72+')');
        light.addColorStop(1,'#1485ff00');
        g.fillStyle = light;
        g.fillRect(x-10,y-10,20,20);
      }
    }
    for (const [a,b,t,c] of [[425,139,-.47,.34],[411,153,-.47,.15],[485,205,.44,.23],[359,253,-.88,.22],[315,303,-.2,.13],[602,361,-.37,.13],[630,374,-.37,.08]]) {
      const fade = g.createLinearGradient(-25,0,765,0);
      fade.addColorStop(0,'#36aeff00');
      fade.addColorStop(.3,'#54dcff');
      fade.addColorStop(1,'#439fff');
      g.globalAlpha=c;
      g.beginPath();
      g.ellipse(395,313,a,b,t,0,tau);
      g.strokeStyle=fade;
      g.stroke();
    }
  }
  new ResizeObserver(drawSpace).observe(stars);
  drawSpace();

  const surface = document.createElement('canvas');
  surface.width = surface.height = globe.width;
  const sea = surface.getContext('2d');
  const radius = globe.width/2;
  [ctx,sea].forEach(c=>{
    c.translate(radius,radius);
    c.scale(radius/240,radius/240);
    c.beginPath();
    c.arc(0,0,240,0,tau);
    c.clip();
  });
  function shade(c,x,y,r,stops) {
    const color=c.createRadialGradient(x,y,0,x,y,r);
    for (let [position,value] of stops) color.addColorStop(position,value);
    c.fillStyle=color;
    c.fillRect(-240,-240,480,480);
  }
  shade(sea,0,0,240,[[0,'#031530'],[.65,'#052047'],[.88,'#043360'],[.96,'#075085'],[.994,'#2488b9'],[1,'#81f8ff']]);
  shade(sea,-92,-148,362,[[0,'#0774c281'],[.62,'#013b7526'],[1,'#010926ae']]);
  shade(sea,0,0,240,[[0,'#00eaff00'],[.954,'#00c4ff00'],[.99,'#05edff40'],[1,'#89fcff']]);
  // Keep the dots legible on small screens without changing their surface coverage.
  const colors=['#3ba6ef70','#47bbffad','#108ed0','#19c3f4','#50e6ff','#bdffff'];
  const groups=colors.map(()=>[]);
  let rows;
  function buildField(){
    const next=Math.min(260, Math.max(150, Math.round(globe.offsetWidth / 22) * 13));
    if(rows===next)return;
    rows=next;
    for(const group of groups) group.length=0;
    seed=983;
    for(let j=0;j<rows;j++){
      const lat=(j+.5)/rows*Math.PI-Math.PI/2;
      const y=Math.sin(lat), width=Math.cos(lat);
      const count=Math.round(2*rows*width);
      const bounds=landRows[Math.floor((j+.5)/rows*landRows.length)];
      let boundary=0;
      for(let k=0;k<count;k++){
        const u=(k+.5)/count;
        while(boundary<bounds.length && u*900>=bounds[boundary]) boundary++;
        const land=boundary%2===1;
        const lon=(u-.5)*tau;
        const isGrid=j%13===0 || Math.abs(u*24-Math.round(u*24))<11/count;
        if(!land && !isGrid && random()<.63) continue;
        const value=random();
        const level=land ? (value<.12?2:value<.42?3:value<.85?4:5) : (isGrid?1:0);
        const size=(land ? .63+random()* .54 : .34+random()* .27)*260/rows;
        groups[level].push([Math.sin(lon)*width,y,Math.cos(lon)*width,size]);
      }
    }
    draw();
  }
  let yaw=.83, pitch=.36;
  const tilt=-.22, co=Math.cos(tilt), si=Math.sin(tilt);
  function draw(){
    ctx.drawImage(surface,-240,-240,480,480);
    const a=Math.cos(yaw), b=Math.sin(yaw), c=Math.cos(pitch), d=Math.sin(pitch);
    for(let i=0;i<groups.length;i++){
      ctx.fillStyle=colors[i];
      ctx.beginPath();
      for(const p of groups[i]){
        const z=p[0]*b+p[2]*a;
        const depth=z*c-p[1]*d;
        if(depth<=0) continue;
        const x=p[0]*a-p[2]*b, y=p[1]*c+z*d;
        const sx=239.6*(x*co-y*si), sy=239.6*(x*si+y*co);
        const r=p[3]*(.63+.37*depth);
        ctx.moveTo(sx+r,sy);
        ctx.arc(sx,sy,r,0,tau);
      }
      ctx.fill();
    }
  }
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches, inView=true;
  let pointer=null, lastFrame=0, waitUntil=0, animation;
  function loop(now){
    if(paused || !inView || pointer) return;
    if(now-lastFrame>40 && now>waitUntil){
      yaw+=Math.min(65,now-lastFrame)*.000047;
      lastFrame=now;
      draw();
    }
    animation=requestAnimationFrame(loop);
  }
  function sync(){
    cancelAnimationFrame(animation);
    if(!paused && inView && !pointer) animation=requestAnimationFrame(loop);
    pause.setAttribute('aria-label',paused?'Resume rotation':'Pause rotation');
    pause.querySelector('path').setAttribute('d',paused?'M9 6l9 6-9 6z':'M9 7v10m6-10v10');
  }
  pause.onclick=()=>{ paused=!paused; sync() };
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync()}).observe(globe);
  function rotate(dx,dy){
    yaw-=dx;
    pitch=Math.max(-1.35,Math.min(1.35,pitch+dy));
    waitUntil=performance.now()+1400;
    draw();
  }
  globe.addEventListener('pointerdown',e=>{
    if(pointer || e.button!==0) return;
    globe.setPointerCapture(e.pointerId);
    pointer=e;
  });
  globe.addEventListener('pointermove',e=>{
    if(pointer?.pointerId!==e.pointerId) return;
    const speed=3.5/globe.offsetWidth;
    rotate((e.clientX-pointer.clientX)*speed,(e.clientY-pointer.clientY)*speed);
    pointer=e;
  });
  globe.addEventListener('lostpointercapture',()=>{pointer=null;sync()});
  globe.onkeydown=e=>{
    const delta={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,-.2],ArrowDown:[0,.2]}[e.key];
    if(delta){e.preventDefault();rotate(...delta)}
  };
  buildField();
  new ResizeObserver(buildField).observe(globe);
  sync();
})();
