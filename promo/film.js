import { computeRenames } from '../preview/engine.js';

const en = document.documentElement.lang === 'en';
const say = (zh, us) => en ? us : zh;
const root = new URL('../', import.meta.url);
const site = new URL(en ? 'en/' : './', root);
const promo = new URL('promo/', root);
const title = say('漫长的季节', 'Northern.Sky');
const year = '2023.';
const specs = '.2160p.HDR.H265.15Mbps';
const files = Array.from({ length: 240 }, (_, i) => ({
  name: title + '.E' + String(i + 1).padStart(2, '0') + '.mkv'
}));
const results = computeRenames({
  files, templateOriginal: files[0].name, templateEdited: title + '.' + year + 'E01' + specs + '.mkv'
});
const shown = results.slice(0, 5);
const previewName = name => name.replace(year, '<mark>' + year + '</mark>')
  .replace(specs, '<mark>' + specs + '</mark>');
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const arrow = icon('M4 12h16m-7-7 7 7-7 7');
const check = icon('M4 12l5 5L20 6');
const play = icon('M7 4v16l13-8Z');
const pause = icon('M8 5v14M16 5v14');
const replay = icon('M3 10a9 9 0 1 1 1.6 7M3 4v6h6');
const speaker = 'M3 9h4l5-4v14l-5-4H3z';
const video = '<i class="video">' + play + '</i>';
const pointer = '<svg viewBox="0 0 32 37"><path d="M2 2L28 20L16 21L10 33Z" fill="#10192d" stroke="white" stroke-width="2" stroke-linejoin="round"/></svg>';
const fileCount = say(files.length + ' 个文件', files.length + ' files');
const folder = '<svg class="art" viewBox="0 0 340 262" aria-hidden="true"><use href="#folder-art"/></svg>';
const brand = '<span class="logo">R</span>RenamerX';

document.body.innerHTML = `
  <svg style="position:absolute;width:0;height:0" aria-hidden="true">
<symbol id="folder-art" viewBox="0 0 340 262" fill="none">
  <defs>
    <linearGradient id="back" x2=".4" y2=".9">
      <stop stop-color="#7ddaff"/><stop offset=".28" stop-color="#2188ff"/><stop offset="1" stop-color="#053bb9"/>
    </linearGradient>
    <linearGradient id="cover" x1=".1" y1="0" x2=".34" y2="1">
      <stop stop-color="#85e0ff"/><stop offset=".38" stop-color="#47a6ff"/><stop offset="1" stop-color="#1260f5"/>
    </linearGradient>
    <linearGradient id="edge" x2=".15" y2="1">
      <stop stop-color="white"/><stop offset=".5" stop-color="#aecfff"/><stop offset="1" stop-color="#0b56de"/>
    </linearGradient>
    <linearGradient id="light" x1=".55" y1=".2" x2=".32" y2="1">
      <stop stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#c7ffff" stop-opacity=".25"/>
    </linearGradient>
    <linearGradient id="paper" x2=".16" y2="1">
      <stop stop-color="#fff"/><stop offset=".45" stop-color="#d5e7ff"/>
    </linearGradient>
    <filter id="shadow" x="-30%" y="-70%" width="160%" height="240%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <ellipse filter="url(#shadow)" cx="170" cy="240" rx="126" ry="9" fill="#1559be" opacity=".26"/>
  <path d="M25 51Q25 30 46 30H98Q108 30 117 39L132 54Q138 60 150 60H295Q315 60 315 80L303 220Q302 240 282 240H58Q38 240 37 220Z" fill="url(#back)" stroke="#247ceb" stroke-width="2"/>
  <g transform="rotate(-7 163 132)">
    <rect x="68" y="31" width="208" height="148" rx="11" fill="url(#paper)" stroke="#c3d5ee"/>
    <path d="M86 47H202M86 57H245" stroke="#d3e3fb" stroke-width="4" stroke-linecap="round"/>
  </g>
  <g transform="rotate(6 170 138)">
    <rect x="68" y="36" width="217" height="140" rx="11" fill="url(#paper)" stroke="#c3d5ee"/>
    <path d="M88 50H250M88 61H217" stroke="#d3e3fb" stroke-width="4" stroke-linecap="round"/>
  </g>
  <rect x="47" y="68" width="245" height="125" rx="12" fill="url(#paper)" stroke="#c3d5ee"/>
  <path d="M70 87H157M70 99H186" stroke="#bedaff" stroke-width="6" stroke-linecap="round"/>
  <path id="face" d="M16 130Q12 109 34 109H180Q191 109 198 102L214 87Q221 80 234 80H307Q328 80 325 101L303 222Q300 240 281 240H59Q40 240 37 222Z" fill="url(#cover)" stroke="url(#edge)" stroke-width="2.2"/>
  <path d="M16 130Q12 109 34 109H180Q191 109 198 102L214 87Q221 80 234 80H307Q328 80 325 101L303 222Q300 240 281 240H59Q40 240 37 222Z" fill="url(#light)"/>
  <path d="M146 176L158 188L194 152M147 155L159 143M181 190L193 178" stroke="#fff" stroke-opacity=".92" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
</symbol>
  </svg>
  <header>
    <a class="brand" href="${site}">${brand}</a>
    <nav aria-label="${say('播放选项','Viewing options')}">
      <div class="languages">
        <a lang="zh-CN" href="${promo}?lang=zh" ${!en ? 'aria-current="page"' : ''}>中文</a>
        <a lang="en" href="${promo}en/?lang=en" ${en ? 'aria-current="page"' : ''}>EN</a>
      </div>
      <a class="skip" href="${site}">${say('直接使用', 'Open app')} ${arrow}</a>
    </nav>
  </header>
  <main aria-label="${say('批量重命名演示', 'Batch rename demo')}">
    <div class="story" aria-hidden="true">
      <h1 class="headline"></h1>
      <div class="stage">
        <div class="stack">${shown.map(r => `<div class="sheet">${video}<span>${r.original.replace(/E\d+/, '<b>$&</b>')}</span></div>`).join('')}</div>
        <div class="window">
          <div class="bar"><span class="dots"></span><strong>RenamerX</strong><span class="total">${fileCount}</span></div>
          <div class="drop">${icon('M12 16V3m-5 5 5-5 5 5M4 14v5q0 2 2 2h12q2 0 2-2v-5')}<strong>${say('松手，读取文件夹','Drop folder here')}</strong></div>
          <div class="editor">
            <strong>${say('把第一个文件名改成','Change the first filename to')}</strong>
            <div class="field"><span>${title}.</span><mark id="year"></mark><span id="episode">E01</span><mark id="specs"></mark><i></i>.mkv</div>
            <div class="actions"><strong>${say('改名预览','Rename preview')}</strong><span class="apply">${say('确认改名','Rename files')} ${check}</span></div>
            <div class="list">${shown.map(r=>`
              <div class="line">
                <span class="old">${r.original}</span>
                ${arrow}
                <span class="new">${previewName(r.renamed)}</span>
              </div>`).join('')}
            </div>
            <div class="cursor">${pointer}</div>
          </div>
        </div>
        <div class="folder">${folder}<div class="drag">${pointer}</div></div>
      </div>
    </div>
    <div class="done" aria-hidden="true">
      <div class="tick">${check}</div>
      <h2>${say('已完成 ' + results.length + ' 个文件的批量改名',results.length + ' files renamed.')}</h2>
      <div class="cleaned">${[results[0],results[1],results.at(-1)].map(r=>`<div>${video}${r.renamed} ${check}</div>`).join('')}</div>
    </div>
    <section class="end">
      ${folder}
      <h2>RenamerX</h2>
      <p>${say('文件再多，改一次就够。','Rename once. Update thousands.')}</p>
      <div class="benefits">${say('批量重命名工具 · 免下载安装 · 文件不上传','Batch file renaming · No installation · No uploads')}</div>
      <a class="cta" href="${site}">${say('立即体验','Try it now')} ${arrow}</a>
    </section>
    <p class="sr">${say('拖入文件夹，修改第一个文件名，预览其他文件的变化，再确认改名。','Drop a folder, edit the first filename, preview the changes, then confirm to rename your files.')}</p>
  </main>
  <footer>
    <button id="play"></button>
    <span id="clock"></span>
    <input type="range" min="0" max="20" step=".05" value="0" aria-label="${say('播放进度','Seek')}">
    <span>0:20</span>
    <button id="sound"></button>
    <button id="restart" aria-label="${say('重新播放','Replay')}">${replay}</button>
  </footer>`;

const headings = [
  say('几百个文件，还在一个个改名？','Still renaming hundreds of files by hand?'),
  say('把文件夹拖进来。','Just drop a folder.'),
  say('只改第一个文件名。','Edit just the first filename.'),
  say('先看预览，再批量改名。','Preview the batch. Confirm once.')
];
const headline = $('.headline');
const sheets = all('.sheet');
const stage = $('.stage');
const panel = $('.window');
const drag = $('.folder');
const lines = all('.line');
const yearField = $('#year');
const specsField = $('#specs');
const caret = $('.field i');
const cursor = $('.cursor');
const apply = $('.apply');
const end = $('.end');
const bar = $('input');
const clock = $('#clock');
const clamp = x => Math.min(1, Math.max(0, x));
const part = (t,a,b) => clamp((t-a)/(b-a));
const ease = (t,a,b) => {
  const x = part(t,a,b);
  return x*x*(3-2*x);
};
const out = (t,a,b) => 1-(1-part(t,a,b))**3;
function pose(el, opacity, transform = '') {
  el.style.opacity = opacity;
  el.style.transform = transform;
  el.style.visibility = opacity <= 0 ? 'hidden' : 'visible';
}

// All shots share a seekable clock, including the cursor and the typed filename.
function draw(t) {
  const scene = t<3 ? 0 : t<6 ? 1 : t<10.8 ? 2 : 3;
  if (headline.textContent !== headings[scene]) headline.textContent = headings[scene];
  const enter = out(t,[0,3,6,10.8][scene], [.62,3.58,6.6,11.3][scene]);
  const leave = ease(t, [2.58,5.63,10.45,12.85][scene], [3,6,10.8,13.3][scene]);
  pose(headline,enter-leave,`translateY(${(1-enter-leave)*22}px)`);
  const fold = ease(t,2.45,3.28);
  if (t<=3.4) sheets.forEach((sheet,i)=>{
    const appear = out(t,.07+i*.13,.8+i*.13);
    const tuck = ease(t,2.35+i*.07,2.98+i*.07);
    const x = (i%2 ? 1 : -1)*(3+2*(1-appear));
    const y = (i-2)*105 + 55*(1-appear) - 6*part(t,1,2.55);
    pose(sheet,appear*(1-tuck),`translate(${x*(1-tuck)}%,${y*(1-tuck)}%) rotate(${(i-2)*.85}deg) scale(${1-.72*tuck})`);
    sheet.classList.toggle('focus', i===Math.min(4,Math.floor((t-.6)*2.8)) && t<2.5);
  });
  $('.stack').hidden = t>3.4;
  const flight = ease(t,3.84,5.03);
  const land = ease(t,5.06,5.56);
  const lift = Math.sin(flight*Math.PI);
  const shift = Math.min(stage.clientWidth*.33,340);
  pose(drag,fold*(1-land),`translate(${-shift*ease(t,3.1,3.9)*(1-flight)}px,${12+22*(1-flight)-32*lift}%) rotate(${-10*lift}deg) scale(${(.54+.46*fold)*(1-.43*ease(t,3.18,4.13)-.5*land)})`);
  pose($('.drag'),ease(t,3.34,3.8),`translate(${100*(1-ease(t,3.34,3.8))}%,50%)`);
  const open = out(t,3.24,4.14);
  const editing = ease(t,5.3,6);
  const exit = ease(t,12.94,13.56);
  const zoom = ease(t,6.38,7.14)-ease(t,8.2,9);
  pose(panel, open*(1-exit), `translateY(${7*(1-open)-exit*6}%) scale(${.78+.22*editing+.11*zoom-.1*exit})`);
  pose($('.drop'),1-editing);
  pose($('.total'),editing);
  pose($('.editor'),editing,`translateY(${12*(1-editing)}px)`);
  cursor.hidden = t<5 || t>=13.6;
  if(!cursor.hidden) {
    const first = t < 7.16;
    const yearText = year.slice(0, Math.floor(part(t,6.53,7.04)*year.length));
    const specsText = specs.slice(0, Math.floor(part(t,7.22,8.47)*specs.length));
    if (yearField.textContent !== yearText) yearField.textContent = yearText;
    if (specsField.textContent !== specsText) specsField.textContent = specsText;
    const anchor = first ? yearField : specsField;
    if (caret.previousElementSibling !== anchor) anchor.after(caret);
    const move = ease(t,10.8,12.04);
    const click = ease(t,12.1,12.2)-ease(t,12.2,12.4);
    const x = yearField.offsetLeft + 12;
    const y = yearField.offsetTop + yearField.offsetHeight + 4;
    const dx = apply.offsetLeft + apply.offsetWidth*.8 - x;
    const dy = apply.offsetTop + apply.offsetHeight*.7 - y;
    pose(cursor,ease(t,6.1,6.65)-ease(t,12.44,12.86),
      `translate(${x+dx*move}px,${y+dy*move+Math.sin(move*Math.PI)*24}px) scale(${1-.14*click})`);
    apply.classList.toggle('ready',t>=10.1);
    apply.style.transform = `scale(${1-.06*click})`;
    lines.forEach((line,i)=>{
      const wave = out(t,8.48+i*.27,9.04+i*.27);
      line.style.setProperty('--wave',wave);
      line.classList.toggle('changed',wave>.06);
    });
  }
  const success = out(t,13.23,13.98);
  const finish = ease(t,15.55,16.23);
  pose($('.done'),success*(1-finish),`translateY(${20*(1-success-finish)}px) scale(${.9+.1*success})`);
  $('.tick path').style.strokeDashoffset = (1-ease(t,13.5,14.07))*30;
  all('.cleaned div').forEach((el,i)=>{
    const a=out(t,13.68+i*.14,14.23+i*.14);
    pose(el,a,`translateY(${(1-a)*18}px)`);
  });
  const ending = out(t,15.97,16.77);
  pose(end,ending);
  end.inert = t<16.6;
  [...end.children].forEach((el,i)=>{
    const a=out(t,15.96+i*.16,16.77+i*.16);
    pose(el,a,`translateY(${(1-a)*26}px) scale(${1-.07*(1-a)})`);
  });
  clock.textContent = '0:'+String(Math.floor(t)).padStart(2,'0');
  bar.value = t;
  bar.style.setProperty('--played',t*5+'%');
}

let audio;
let audible = false;
const cues = [
  [.3,490], [.6,580], [.9,650], [3.75,450], [5.16,830], [6.6,510], [6.85,520], [7.25,494], [7.65,554], [8.04,620],
  ...lines.map((_,i)=>[8.54+i*.27, [523,659,784,988,1047][i]]),
  [12.16,420], [13.52,659,.34], [13.66,988,.42], [13.83,1319,.5]
];
function note(hz, duration=.1) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  oscillator.frequency.value = hz;
  gain.gain.setValueAtTime(.001,now);
  gain.gain.exponentialRampToValueAtTime(.07,now+.008);
  gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(now+duration);
}

const motion = matchMedia('(prefers-reduced-motion: reduce)');
let time = motion.matches ? 20 : 0;
let playing = !motion.matches;
let last = 0;
let frame;
const toggle = $('#play');
const sound = $('#sound');
function control(button, symbol, label) {
  button.innerHTML = symbol;
  button.title = label;
  button.setAttribute('aria-label',label);
}
function soundIcon() {
  control(sound, icon(speaker+(audible?' M16 8q4 4 0 8M19 5q7 7 0 14':' M16 9l6 6M22 9l-6 6')),
    audible?say('静音','Mute'):say('开启声音','Unmute'));
}
sound.hidden = !window.AudioContext;
sound.onclick = async () => {
  audio ??= new AudioContext();
  audible = !audible;
  soundIcon();
  if (audible) {
    await audio.resume();
    note(740);
  } else await audio.suspend();
};
function update() {
  cancelAnimationFrame(frame);
  last = performance.now();
  draw(time);
  if(playing) {
    control(toggle,pause,say('暂停','Pause'));
    frame=requestAnimationFrame(step);
  } else if(time===20) control(toggle,replay,say('重新播放','Replay'));
  else control(toggle,play,say('播放','Play'));
}
function step(now) {
  const next = Math.min(20,time+Math.max(0,now-last)/1000);
  if(audible) for(const [at,hz,duration] of cues) {
    if(at>time && at<=next) note(hz,duration);
  }
  time=next;
  last=now;
  if(time===20) {
    playing=false;
    update();
    return;
  }
  draw(time);
  frame=requestAnimationFrame(step);
}
toggle.onclick=()=>{
  if(time===20) time=0;
  playing=!playing;
  update();
};
$('#restart').onclick=()=>{
  time=0;
  playing=true;
  update();
};
bar.oninput=()=>{
  time=bar.valueAsNumber;
  if(time===20) playing=false;
  update();
};
document.addEventListener('keydown',event=>{
  if(event.code==='Space' && event.target===document.body) {
    event.preventDefault();
    toggle.click();
  }
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) cancelAnimationFrame(frame);
  else update();
});
window.addEventListener('resize',()=>draw(time));
motion.addEventListener('change',()=>{
  if(motion.matches) {
    time=20;
    playing=false;
    update();
  }
});
soundIcon();
update();
