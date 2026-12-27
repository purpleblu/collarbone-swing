const markets = [
  ['Mars','2.8 billion','Underground malls','Moderate','Most households live below ground. Red packaging improves recognition in underground retail.'],
  ['Europa','780 million','Sub-ice delivery','High','An ocean-wide distribution network runs beneath the ice. Schedule campaigns outside peak tidal windows.'],
  ['Titan','1.2 billion','Audio networks','Moderate','Dense haze limits screen visibility. Audio ads convert best during commuter hours.'],
  ['Venus','620 million','Aerostat retail','High','Cloud cities charge freight by weight. Concentrated products outperform full-size formats.'],
  ['Ganymede','940 million','Cooperative stores','Low','District buying groups pool household orders. Multi-unit packs secure more repeat purchases.'],
  ['Callisto','310 million','Supply exchanges','Moderate','Remote stations restock on fixed cycles. Preorders peak just before each cargo cutoff.']
];

// Small relief maps with different terrain, striations and lighting for each world.
function sphere(index){
  const canvas=document.createElement('canvas');
  const n=canvas.width=canvas.height=180;
  const context=canvas.getContext('2d'), pixels=context.createImageData(n,n);
  let seed=71+index;
  const field=Float32Array.from({length:65536},()=> (seed=seed*16807%2147483647)/2147483647);
  function noise(x,y){
    const row=Math.floor(y)&255, col=Math.floor(x)&255;
    const a=row*256+col;
    const u=x-Math.floor(x),v=y-Math.floor(y);
    return (field[a]*(1-u)+field[(a+1)&65535]*u)*(1-v)+(field[(a+256)&65535]*(1-u)+field[(a+257)&65535]*u)*v;
  }
  for(let y=0;y<n;y++){
    for(let x=0;x<n;x++){
      const u=x*2/n-1, v=y*2/n-1, r=u*u+v*v;
      if(r>1)continue;
      const z=Math.sqrt(1-r);
      const k=4*(y*n+x);
      let a=3*(u+.25*z),b=3*(v-.32*u);
      let h=0;
      for(let j=0;j<6;j++){
        const freq=1<<j;
        h+=(noise(a*freq,b*freq)-.5)/Math.pow(1.43,j);
      }
      const bands=index===2||index===3;
      if(bands) h=h*.23+.18*Math.sin(b*9+h*.9)+.09*Math.sin(b*19+h)+.05*Math.sin(b*52+h);
      if(index===1) h=h*.64-.27*Math.pow(Math.abs(Math.cos(3*a+b*b+h*.5)),19);
      const light=Math.max(0,.61*z-.49*v+(index===0?.64:-.64)*u);
      const value=(.9+h*.54)*Math.pow(light,.8);
      const rim=(1-z)**4;
      pixels.data[k]=6+value*(bands?105:164)+rim*63;
      pixels.data[k+1]=20+value*(bands?172:200)+rim*127;
      pixels.data[k+2]=40+value*228+rim*155;
      pixels.data[k+3]=255;
    }
  }
  context.putImageData(pixels,0,0);
  return 'url('+canvas.toDataURL()+')';
}

const table=document.querySelector('#market-list');
const form=document.querySelector('form');
const select=form.elements.market;
const dialog=document.querySelector('dialog');
const textures={};
markets.forEach(([name,population,channel,difficulty,insight],index)=>{
  const row=table.insertRow();
  row.dataset.market=name;
  row.innerHTML='<td><button><span class="orb"></span>'+name+'</button></td><td>'+insight+'</td><td>'+channel+'</td><td>'+difficulty+'</td><td><svg class="icon up"><use href="#arrow"/></svg></td>';
  select.add(new Option(name,name),select.options.length-1);
  textures[name]=sphere(index);
});
document.querySelectorAll('[data-market]').forEach(item=>{
  const name=item.dataset.market;
  item.querySelector('.orb').style.backgroundImage=textures[name];
  item.querySelector('button')?.setAttribute('aria-haspopup','dialog');
  if(item.tagName==='BUTTON')item.setAttribute('aria-haspopup','dialog');
  item.addEventListener('click',()=>{
    const [,population,channel,difficulty,insight]=markets.find(row=>row[0]===name);
    dialog.querySelector('h2').innerHTML='<span class="orb"></span>'+name;
    dialog.querySelector('.orb').style.backgroundImage=textures[name];
    dialog.querySelector('#insight').textContent=insight;
    dialog.querySelector('dl').innerHTML=[['Population',population],['Preferred channel',channel],['Entry difficulty',difficulty]].map(([key,value])=>'<div><dt>'+key+'</dt><dd>'+value+'</dd></div>').join('');
    dialog.querySelector('a').onclick=()=>{select.value=name;dialog.close()};
    dialog.showModal();
  });
});
document.querySelector('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{
  const box=dialog.getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();
};

const menu=document.querySelector('#menu');
const nav=document.querySelector('#nav');
const about=document.querySelector('#about-button');
const submenu=document.querySelector('#submenu');
function toggleAbout(open){
  submenu.hidden=!open;
  about.setAttribute('aria-expanded',open);
}
function toggleNav(open){
  nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',open);
  if(!open) toggleAbout(false);
}
menu.onclick=()=>toggleNav(!nav.classList.contains('open'));
about.onclick=()=>toggleAbout(submenu.hidden);
document.addEventListener('click',e=>{
  if(!e.target.closest('.about'))toggleAbout(false);
  if(e.target.closest('a')||!e.target.closest('header'))toggleNav(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!submenu.hidden){toggleAbout(false);about.focus()}
    else if(nav.classList.contains('open')){toggleNav(false);menu.focus()}
  }
});
document.querySelectorAll('.chart').forEach((chart,i)=>{
  const values=chart.dataset.values.split(' ');
  const points=values.map((y,x)=>x*10+','+(60-y)).join(' ');
  chart.setAttribute('viewBox','0 0 110 60');
  chart.innerHTML='<defs><linearGradient id="fill'+i+'" x2="0" y2="1"><stop stop-color="#34dfff" stop-opacity=".42"/><stop offset="1" stop-color="#34dfff" stop-opacity="0"/></linearGradient></defs><polygon points="0,60 '+points+' 110,60" fill="url(#fill'+i+')"/><polyline points="'+points+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="110" cy="6" r="3" fill="currentColor"/>';
});
form.onsubmit=e=>{
  e.preventDefault();
  const fields=Object.fromEntries(new FormData(form));
  const body=['Name: '+fields.fullName,'Work email: '+fields.email,'Company: '+fields.company,'Target market: '+fields.market,'Growth objectives: '+fields.message].join('\r\n');
  const subject='Call request — '+fields.market;
  document.querySelector('#form-status').textContent='Send the draft in your email app. If it did not open, email purpleblu2323@gmail.com directly.';
  location.href='mailto:purpleblu2323@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
};
