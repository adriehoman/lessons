/* Topic music (31 Dec 2026, trial in CHCCCS038 lesson 1). A lesson file with `music: {...}` gets two cards: one before
   Section 1 and one after the last section. Only a computer that is signed in to the teacher view sees them (also when the
   notes are hidden), so student devices never play it. Popular songs play from YouTube (yt: id). Adrie's own songs play from the site (src: 'media/videos/x.mp4'). */
(function(){
  var M = window.MUSIC, wrap = document.querySelector('.wrap'), first = document.querySelector('section.slide');
  if(!M || !wrap || !first) return;
  var css = document.createElement('style');
  css.textContent = '.tmusic{display:none}body.tv-pill .tmusic{display:grid;grid-template-columns:minmax(260px,46%) 1fr;gap:22px;align-items:center;margin:26px 0 34px;padding:20px;background:var(--deep,#12384a);color:#fff;border-radius:14px}'
    + '.tmusic .tm-vid{aspect-ratio:16/9;background:#000;border-radius:10px;overflow:hidden}.tmusic iframe{width:100%;height:100%;border:0;display:block}'
    + '.tmusic h2{margin:0 0 6px;color:#fff;font-size:1.25em}.tmusic .tm-ask{font-size:1.45em;font-weight:700;line-height:1.3;margin:0 0 14px}'
    + '.tmusic button{font:inherit;font-weight:700;cursor:pointer;min-height:48px;padding:10px 20px;border-radius:8px;border:2px solid #fff;background:#fff;color:var(--deep,#12384a);margin:0 8px 8px 0}'
    + '.tmusic button.tm-fade{background:transparent;color:#fff}.tmusic button:disabled{opacity:.5;cursor:default}'
    + '.tmusic .tm-stat{min-height:1.5em;margin:4px 0 8px}.tmusic details{font-size:.8em}.tmusic summary{cursor:pointer}.tmusic label{display:inline-block;margin:8px 16px 0 0}'
    + '.tmusic input{font:inherit;width:4.5em;padding:4px 6px;border-radius:6px;border:0;color:#14213d;background:#fff}'
    + '@media (max-width:800px){body.tv-pill .tmusic{grid-template-columns:1fr}}@media print{.tmusic{display:none!important}}';
  document.head.appendChild(css);
  if(M.src) css.textContent += 'body.tv-pill .tmusic{grid-template-columns:minmax(300px,60%) 1fr}@media (max-width:800px){body.tv-pill .tmusic{grid-template-columns:1fr}}.tmusic video{width:100%;height:100%;display:block}.tmusic .tm-vid.hid video{visibility:hidden}';
  /* a video file with the same buttons as the YouTube player */
  function filePlayer(box, ready, bad){
    var v = document.createElement('video'); v.controls = true; v.playsInline = true; v.preload = 'metadata'; v.src = M.src; v._music = true;
    v.addEventListener('loadedmetadata', ready); v.addEventListener('error', bad); box.replaceWith(v);
    return { setVolume: function(x){ v.volume = x / 100; }, seekTo: function(x){ v.currentTime = x; }, playVideo: function(){ v.play().catch(function(){}); }, pauseVideo: function(){ v.pause(); },
      getPlayerState: function(){ return v.ended ? 0 : v.paused ? 2 : 1; }, getCurrentTime: function(){ return v.currentTime; }, getDuration: function(){ return v.duration; } };
  }
  var cards = [], KEY = 'music:' + location.pathname.split('/').slice(-2).join('/');
  var kept = {}; try{ kept = JSON.parse(localStorage.getItem(KEY)) || {}; }catch(e){}
  function api(cb){
    if(window.YT && YT.Player) return cb();
    var old = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = function(){ if(old) old(); cb(); };
    if(!document.getElementById('yt-api')){ var s = document.createElement('script'); s.id = 'yt-api'; s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s); }
  }
  function card(kind, d){
    var el = document.createElement('section'); el.className = 'tmusic'; el.id = 'music-' + kind; el.setAttribute('aria-label', 'Topic music');
    el.innerHTML = '<div class="tm-vid"><div></div></div><div><h2></h2><p class="tm-ask"></p><button type="button" class="tm-play" disabled>&#9654; Play music</button><button type="button" class="tm-fade" disabled></button>' + (M.src ? '<button type="button" class="tm-hide" aria-pressed="false">Hide the picture</button>' : '')
      + '<p class="tm-stat" role="status">Loading the song...</p><details><summary>Change the timing</summary><label>Start at <input type="number" min="0" class="tm-from"> seconds</label><label>Play for <input type="number" min="5" class="tm-for"> seconds</label></details></div>';
    var q = function(s){ return el.querySelector(s); }, play = q('.tm-play'), fade = q('.tm-fade'), stat = q('.tm-stat'), from = q('.tm-from'), len = q('.tm-for');
    q('h2').textContent = d.head; q('.tm-ask').textContent = d.ask; fade.textContent = d.fadeText;
    var k = kept[kind] || {}; from.value = k.from != null ? k.from : d.from; len.value = k.len || d.len;
    function keep(){ kept[kind] = { from: +from.value || 0, len: +len.value || d.len }; try{ localStorage.setItem(KEY, JSON.stringify(kept)); }catch(e){} }
    from.onchange = len.onchange = keep;
    var hb = q('.tm-hide'); if(hb) hb.onclick = function(){ var h = q('.tm-vid').classList.toggle('hid'); hb.textContent = h ? 'Show the picture' : 'Hide the picture'; hb.setAttribute('aria-pressed', h); };
    var p = null, tick = null, ramp = null, on = false, c = { stop: stop };
    function idle(t){ on = false; clearInterval(tick); clearInterval(ramp); tick = ramp = null; play.disabled = false; fade.disabled = true; stat.textContent = t; }
    function stop(){ if(on){ p.pauseVideo(); idle('Music stopped.'); } }
    function out(then){
      if(!on || ramp) return; clearInterval(tick); fade.disabled = true; stat.textContent = 'Fading out...';
      var t0 = Date.now(), ms = (M.fade || 4) * 1000;
      ramp = setInterval(function(){
        var x = Math.min(1, (Date.now() - t0) / ms); p.setVolume(Math.round(100 * (1 - x) * (1 - x)));
        if(x === 1){ p.pauseVideo(); p.setVolume(100); idle(d.done); if(then) then(); }
      }, 80);
    }
    play.onclick = function(){
      cards.forEach(function(o){ o.stop(); }); document.querySelectorAll('.say.playing').forEach(function(b){ b.click(); });
      on = true; play.disabled = true; fade.disabled = false; stat.textContent = 'Starting...';
      var a = +from.value || 0, n = Math.max(5, +len.value || d.len), seen = false;
      p.setVolume(100); p.seekTo(a, true); p.playVideo();
      tick = setInterval(function(){
        if(seen && p.getPlayerState() === 0){ idle(d.done); return; }
        if(p.getPlayerState() !== 1) return; var gone = p.getCurrentTime() - a; if(gone < 0 || (!seen && gone > 5)) return; seen = true;
        if(a + n >= (p.getDuration() || 1e9)){ stat.textContent = 'Playing to the end of the song.'; return; }
        var left = Math.ceil(n - (M.fade || 4) - gone); stat.textContent = left > 0 ? 'Playing. Fades out in ' + left + ' seconds.' : ''; if(left <= 0) out();
      }, 250);
    };
    fade.onclick = function(){ out(d.go); };
    c.load = function(){
      if(p) return; p = true;
      if(M.src){ p = filePlayer(q('.tm-vid > div'), function(){ if(!on) idle('Ready.'); }, function(){ stat.textContent = 'The song file did not load. Refresh the page.'; }); return; }
      api(function(){ p = new YT.Player(q('.tm-vid > div'), { host: 'https://www.youtube-nocookie.com', videoId: M.yt, playerVars: { playsinline: 1, rel: 0, controls: 1 },
        events: { onReady: function(){ idle('Ready.'); }, onError: function(){ stat.textContent = 'YouTube cannot play this song here. Check the internet, or open it on YouTube.'; } } }); });
    };
    cards.push(c); return el;
  }
  var song = M.song + ', ' + M.by;
  wrap.insertBefore(card('start', { head: 'Listen: ' + song, ask: M.ask, from: M.start || 0, len: M.play || 40, fadeText: 'Fade out and start', done: 'Ready to start.',
    go: function(){ first.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }), wrap.firstChild);
  var last = [].slice.call(document.querySelectorAll('section.slide')).pop();
  last.parentNode.insertBefore(card('end', { head: 'End of this topic: ' + song, ask: M.askEnd || 'What is one thing you will remember?', from: M.endStart || 0, len: M.endPlay || 15, fadeText: 'Fade out', done: 'Topic finished.' }), last.nextSibling);
  function maybe(){ if(document.body.classList.contains('tv-pill')) cards.forEach(function(c){ c.load(); }); else cards.forEach(function(c){ c.stop(); }); }
  new MutationObserver(maybe).observe(document.body, { attributes: true, attributeFilter: ['class'] }); maybe();
  /* any Listen button or video in the lesson stops the music */
  document.addEventListener('click', function(e){ if(e.isTrusted && e.target.closest('.say,.greet-all-btn')) cards.forEach(function(c){ c.stop(); }); }, true);
  document.addEventListener('play', function(e){ if(e.target._music) return; cards.forEach(function(c){ c.stop(); }); }, true);
})();
