// TAMA TILES - by Tama-ID - Made by Rahmad Pratama
let audioCtx, analyser, localAudio = document.getElementById('localAudio');
let ytPlayer = null, ytVideoId = null, ytBpm = 120;
let mp3Loaded = false, mp3Name = '';
let diffLevel = 0, score = 0, combo = 0, gameJalan = false, noteIdx = 0, beatInterval = null, lastBeat = 0;

let notes = [523,587,659,784,659,587,523,784,880,784,659,587];

function bunyi(not){
  if(!audioCtx) audioCtx = new (window.AudioContext||window.webkitAudioContext)();
  let o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type='triangle'; o.frequency=not;
  g.gain.setValueAtTime(0.25, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime+0.4);
  o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime+0.4);
}

function setDiff(i, el){
  diffLevel=i;
  document.querySelectorAll('.diff').forEach(d=>d.classList.remove('active'));
  el.classList.add('active'); bunyi(659);
}

function getYoutubeId(url){
  let m = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
  return m ? m[1] : null;
}
function loadYoutube(){
  let url = document.getElementById('ytLink').value.trim();
  ytBpm = parseInt(document.getElementById('ytBpm').value) || 120;
  let id = getYoutubeId(url);
  if(!id) return alert('Link YouTube-nya salah bung, contoh: https://youtu.be/xxxx');
  ytVideoId = id;
  document.getElementById('ytStatus').innerText = 'Loaded: '+id+' | BPM: '+ytBpm+' | Siap main!';
  document.getElementById('ytStatus').style.color = '#A855F7';
  if(window.YT && YT.Player){
    if(ytPlayer) ytPlayer.loadVideoById(id);
    else ytPlayer = new YT.Player('yt-player',{height:'70',width:'120',videoId:id,playerVars:{autoplay:0,controls:0}});
  }
  bunyi(784);
}
function onYouTubeIframeAPIReady(){
  if(ytVideoId && !ytPlayer){
    ytPlayer = new YT.Player('yt-player',{height:'70',width:'120',videoId:ytVideoId,playerVars:{autoplay:0,controls:0}});
  }
}

document.getElementById('mp3File').addEventListener('change', function(e){
  let file = e.target.files[0]; if(!file) return;
  let url = URL.createObjectURL(file);
  localAudio.src = url; mp3Loaded = true; mp3Name = file.name;
  document.getElementById('mp3Status').innerText = 'Loaded: '+file.name+' | Beat auto-detect drum!';
  document.getElementById('mp3Status').style.color = '#A855F7';
  bunyi(784);
});

function mulaiGame(){
  if(!ytVideoId && !mp3Loaded) return alert('Pilih lagu dulu bung! Isi link YouTube ATAU pilih MP3 dari HP lu.');
  document.getElementById('menu').classList.add('hidden');
  document.getElementById('score').innerText='0'; score=0; combo=0; noteIdx=0; gameJalan=true;
  document.querySelectorAll('.tile').forEach(t=>t.remove());
  if(mp3Loaded){
    // Mode MP3: play + beat detection drum
    localAudio.play();
    if(!audioCtx) audioCtx = new (window.AudioContext||window.webkitAudioContext)();
    let src = audioCtx.createMediaElementSource(localAudio);
    analyser = audioCtx.createAnalyser(); analyser.fftSize=512;
    src.connect(analyser); analyser.connect(audioCtx.destination);
    requestAnimationFrame(detectBeat);
  } else if(ytPlayer){
    // Mode YouTube: play + spawn sesuai BPM manual
    ytPlayer.playVideo();
    let intervalMs = 60000 / ytBpm; // BPM -> ms per ketukan
    let speedMul = [1, 0.75, 0.5][diffLevel];
    beatInterval = setInterval(()=>{ if(gameJalan) buatTile(); }, intervalMs * speedMul);
  }
}

function detectBeat(){
  if(!gameJalan) return;
  let data = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(data);
  let low = 0; for(let i=0;i<10;i++) low += data[i]; low/=10;
  let now = performance.now();
  // Kalau bass / drum gede banget, itu ketukan drum -> spawn tile
  if(low > 170 && now - lastBeat > 280){
    lastBeat = now; buatTile();
  }
  requestAnimationFrame(detectBeat);
}

function buatTile(){
  if(!gameJalan) return;
  let lane = Math.floor(Math.random()*4);
  let tile = document.createElement('div');
  tile.className='tile'; tile.style.left=(lane*25)+'%'; tile.style.top='-140px';
  tile.innerHTML = ['🎹','🎵','🎶','✨','💜'][Math.floor(Math.random()*5)];
  tile.onclick=(e)=>{e.stopPropagation(); tapTile(tile);};
  tile.ontouchstart=(e)=>{e.preventDefault(); e.stopPropagation(); tapTile(tile);};
  document.getElementById('tiles-layer').appendChild(tile);
  let pos=-140;
  let speed = 5 + diffLevel*2;
  let jatuh=setInterval(()=>{
    if(!gameJalan){clearInterval(jatuh); return;}
    pos+=speed; tile.style.top=pos+'px';
    if(pos>window.innerHeight){
      clearInterval(jatuh);
      if(tile.parentNode && !tile.classList.contains('hit')) gameOver();
    }
  },16);
}

function tapTile(tile){
  if(!gameJalan || tile.classList.contains('hit')) return;
  let rect = tile.getBoundingClientRect();
  let jarak = Math.abs(rect.top+65 - window.innerHeight/2);
  let j = document.getElementById('judgement');
  tile.classList.add('hit'); combo++; score+=10+combo;
  document.getElementById('score').innerText=score;
  document.getElementById('comboText').innerText='COMBO x'+combo;
  let badge=document.getElementById('comboBadge');
  if(combo>=5){badge.classList.remove('hidden'); badge.innerText='COMBO x'+combo+' 🔥';}
  if(jarak<70){j.innerText='PERFECT!'; j.className='judgement perfect'; score+=20;}
  else if(jarak<160){j.innerText='GOOD'; j.className='judgement good';}
  else {j.innerText='BAD'; j.className='judgement bad';}
  bunyi(notes[noteIdx%notes.length]); noteIdx++;
  setTimeout(()=>{j.innerText=''; if(tile.parentNode) tile.remove();},250);
}

function gameOver(){
  gameJalan=false; clearInterval(beatInterval);
  if(localAudio) localAudio.pause();
  if(ytPlayer) try{ytPlayer.pauseVideo();}catch(e){}
  document.querySelectorAll('.tile').forEach(t=>t.remove());
  let menu=document.getElementById('menu');
  menu.classList.remove('hidden');
  menu.innerHTML = `
    <img src="assets/icon.jpg" class="menu-logo">
    <div class="menu-sub">BY TAMA-ID</div>
    <h1 style="font-size:36px;margin-top:10px">GAME OVER<br><span>SKOR ${score}</span></h1>
    <p>Combo tertinggi: x${combo}<br>${score>500?'GILA BUNG, LU PRO BANGET! 🔥':score>200?'Lumayan bung, dikit lagi pro!':'Coba lagi bung, masih bisa lebih bagus!'}</p>
    <button class="btn btn-green" onclick="location.reload()">🔄 MAIN LAGI</button>
    <div class="footer">TAMA TILES • by Tama-ID • Made by Rahmad Pratama</div>
  `;
}
