// TAMA TILES V3 WARAS - by Tama-ID - Rahmad Pratama
let audioCtx, analyser, mediaSrc = null;
let localAudio = document.getElementById('localAudio');
let ytPlayer=null, ytVideoId=null, ytBpm=120;
let mode='none', mp3Name='';
let diffLevel=0, score=0, combo=0, gameJalan=false, noteIdx=0, beatInterval=null, lastBeat=0;
let notes=[523,587,659,784,659,587,523,784,880,784,659,587];
const HIT_Y = window.innerHeight * 0.78;

function bunyi(n){
  if(!audioCtx) audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  let o=audioCtx.createOscillator(), g=audioCtx.createGain();
  o.type='triangle'; o.frequency=n;
  g.gain.setValueAtTime(0.25,audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001,audioCtx.currentTime+0.4);
  o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime+0.4);
}
function setDiff(i,el){ diffLevel=i; document.querySelectorAll('.diff').forEach(d=>d.classList.remove('active')); el.classList.add('active'); bunyi(659); }

// === PILIH LAGU ===
function pakaiSoundMp3(){
  mode='mp3'; localAudio.src='assets/sound.mp3';
  document.getElementById('defaultStatus').innerText='Siap! Pake assets/sound.mp3. Klik MULAI MAIN!';
  document.getElementById('defaultStatus').style.color='#A855F7';
  bunyi(784);
}
function getYoutubeId(u){ let m=u.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/); return m?m[1]:null; }
function loadYoutube(){
  let url=document.getElementById('ytLink').value.trim(); ytBpm=parseInt(document.getElementById('ytBpm').value)||120;
  let id=getYoutubeId(url); if(!id) return alert('Link YouTube salah bung!');
  mode='youtube'; ytVideoId=id;
  document.getElementById('ytStatus').innerText='Loaded: '+id+' | BPM: '+ytBpm;
  document.getElementById('ytStatus').style.color='#A855F7';
  if(window.YT && YT.Player){ if(ytPlayer) ytPlayer.loadVideoById(id); else ytPlayer=new YT.Player('yt-player',{height:'1',width:'1',videoId:id,playerVars:{autoplay:0,controls:0}}); }
  bunyi(784);
}
function onYouTubeIframeAPIReady(){ if(ytVideoId && !ytPlayer) ytPlayer=new YT.Player('yt-player',{height:'1',width:'1',videoId:ytVideoId,playerVars:{autoplay:0,controls:0}}); }

document.getElementById('mp3File').addEventListener('change', function(e){
  let f=e.target.files[0]; if(!f) return;
  mode='mp3'; mp3Name=f.name; localAudio.src=URL.createObjectURL(f);
  document.getElementById('mp3Status').innerText='Loaded: '+f.name+' | Siap main!';
  document.getElementById('mp3Status').style.color='#A855F7';
  bunyi(784);
});

// === MULAI ===
function mulaiGame(){
  if(mode==='none') return alert('Pilih lagu dulu bung! Klik "PAKE sound.mp3 GUA" atau isi YouTube atau pilih file HP.');
  document.getElementById('menu').classList.add('hidden');
  document.getElementById('score').innerText='0'; score=0; combo=0; noteIdx=0; gameJalan=true;
  document.querySelectorAll('.tile').forEach(t=>t.remove());
  if(mode==='mp3'){
    localAudio.currentTime=0;
    localAudio.play().catch(e=>alert('Klik MULAI lagi bung, Safari nge-block audio pertama. Coba klik lagi.'));
    if(!audioCtx) audioCtx=new (window.AudioContext||window.webkitAudioContext)();
    if(!mediaSrc){ mediaSrc=audioCtx.createMediaElementSource(localAudio); analyser=audioCtx.createAnalyser(); analyser.fftSize=512; mediaSrc.connect(analyser); analyser.connect(audioCtx.destination); }
    requestAnimationFrame(detectBeat);
  } else if(mode==='youtube'){
    if(ytPlayer){ ytPlayer.unMute(); ytPlayer.playVideo(); }
    let intervalMs=60000/ytBpm; let mul=[1,0.75,0.5][diffLevel];
    beatInterval=setInterval(()=>{ if(gameJalan) buatTile(); }, intervalMs*mul);
  }
}
function detectBeat(){
  if(!gameJalan) return;
  if(analyser){
    let data=new Uint8Array(analyser.frequencyBinCount); analyser.getByteFrequencyData(data);
    let low=0; for(let i=0;i<10;i++) low+=data[i]; low/=10;
    let now=performance.now();
    if(low>150 && now-lastBeat>300){ lastBeat=now; buatTile(); }
  }
  requestAnimationFrame(detectBeat);
}

// === TILE ===
function buatTile(){
  if(!gameJalan) return;
  let lane=Math.floor(Math.random()*4);
  let isLong=Math.random()<0.25; // 25% ubin panjang kayak asli
  let tile=document.createElement('div');
  tile.className='tile'+(isLong?' long':''); tile.style.left=(lane*25)+'%'; tile.style.top='-260px';
  tile.innerHTML=isLong?'🎹<br><small style="font-size:10px">HOLD</small>':['🎹','🎵','🎶','✨','💜'][Math.floor(Math.random()*5)];
  tile.dataset.lane=lane;
  tile.onclick=(e)=>{e.stopPropagation(); tapTile(tile);};
  tile.ontouchstart=(e)=>{e.preventDefault(); e.stopPropagation(); tapTile(tile);};
  document.getElementById('tiles-layer').appendChild(tile);
  let pos=-260; let speed=5+diffLevel*2.2;
  let jatuh=setInterval(()=>{
    if(!gameJalan){clearInterval(jatuh); return;}
    pos+=speed; tile.style.top=pos+'px';
    // Lewat garis batas = KALAH, kayak asli
    if(pos > window.innerHeight){
      clearInterval(jatuh);
      if(tile.parentNode && !tile.classList.contains('hit')) gameOver('Ubin kelewat garis!');
    }
  },16);
}
function tapTile(tile){
  if(!gameJalan || tile.classList.contains('hit')) return;
  let rect=tile.getBoundingClientRect();
  let jarak=Math.abs(rect.top+65 - HIT_Y);
  let j=document.getElementById('judgement');
  tile.classList.add('hit'); combo++; score+=10+combo;
  document.getElementById('score').innerText=score;
  document.getElementById('comboText').innerText='COMBO x'+combo;
  let badge=document.getElementById('comboBadge');
  if(combo>=5){badge.classList.remove('hidden'); badge.innerText='COMBO x'+combo+' 🔥';}
  if(jarak<60){ j.innerText='PERFECT!'; j.className='judgement perfect'; score+=20; efekLedakan(rect); }
  else if(jarak<140){ j.innerText='GOOD'; j.className='judgement good'; }
  else { j.innerText='BAD'; j.className='judgement bad'; }
  bunyi(notes[noteIdx%notes.length]); noteIdx++;
  setTimeout(()=>{ j.innerText=''; if(tile.parentNode) tile.remove(); },250);
}
function efekLedakan(rect){
  let layer=document.getElementById('fx-layer');
  for(let i=0;i<8;i++){
    let p=document.createElement('div'); p.className='particle';
    p.style.left=(rect.left+rect.width/2)+'px'; p.style.top=(rect.top+65)+'px';
    p.style.setProperty('--dx',(Math.random()*120-60)+'px'); p.style.setProperty('--dy',(Math.random()*120-60)+'px');
    layer.appendChild(p); setTimeout(()=>p.remove(),500);
  }
  document.getElementById('game').classList.add('shake'); setTimeout(()=>document.getElementById('game').classList.remove('shake'),200);
}
// === SALAH TAP DI LANE KOSONG = LANGSUNG KALAH ===
document.getElementById('game').addEventListener('touchstart', (e)=>{
  if(!gameJalan) return;
  let t=e.target;
  // Kalau yang di-tap bukan tile, berarti salah tap
  if(!t.classList.contains('tile') && t.id!=='hit-line'){
    gameOver('Salah tap! Lu tap lane kosong!');
  }
}, {passive:false});
document.getElementById('game').addEventListener('mousedown', (e)=>{
  if(!gameJalan) return;
  let t=e.target;
  if(!t.classList.contains('tile')) gameOver('Salah tap! Lu tap lane kosong!');
});

function gameOver(alasan){
  gameJalan=false; clearInterval(beatInterval);
  if(localAudio) localAudio.pause();
  if(ytPlayer) try{ytPlayer.pauseVideo();}catch(e){}
  document.querySelectorAll('.tile').forEach(t=>t.remove());
  let menu=document.getElementById('menu'); menu.classList.remove('hidden');
  menu.innerHTML=`
    <img src="assets/icon.jpg" class="menu-logo">
    <div class="menu-sub">BY TAMA-ID • GAME OVER</div>
    <h1 style="font-size:32px;margin-top:10px">SKOR ${score}<br><span>COMBO x${combo}</span></h1>
    <p>Alasan kalah: ${alasan||'Game Over'}<br>${score>500?'GILA, LU PRO BANGET! 🔥':'Coba lagi, pasti bisa lebih tinggi!'}</p>
    <button class="btn btn-green" onclick="location.reload()">🔄 MAIN LAGI</button>
    <div class="footer">TAMA TILES • by Tama-ID • Made by Rahmad Pratama</div>
  `;
}
