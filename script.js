let hasUserInteracted = false;

// A slow blink, then a little wave. Rest between gestures.
(() => {
  const cat = '=^.^=';
  const frames = [
    [cat, 1650], ['=^-^=', 150], [cat, 2450], ['=^-^=', 160],
    [cat, 440], ['=^-^=', 140], [cat, 1000]
  ];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let timer;
  function resetTitle() {
    clearTimeout(timer);
    let index = 0;
    function tick() {
      const [face, delay] = frames[index];
      document.title = face;
      if (document.hidden || motion.matches) return;
      index = (index + 1) % frames.length;
      timer = setTimeout(tick, delay);
    }
    tick();
  }
  document.addEventListener('visibilitychange', resetTitle);
  motion.addEventListener('change', resetTitle);
  resetTitle();
})();


(function feb8FooterFireworks(){
  try {
    const now = new Date();
    const isFeb8 = (now.getMonth() === 1) && (now.getDate() === 8); 
    if (!isFeb8) return;

    document.body && document.body.classList.add('feb8');

    const canvas = document.getElementById('feb8-fireworks');
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const state = {
      dpr: 1,
      w: 0,
      h: 0,
      lastT: 0,
      particles: [],
      nextBurstAt: 0
    };

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      state.dpr = dpr;
      const cssW = rect.width || canvas.clientWidth || window.innerWidth || 1;
      const cssH = rect.height || canvas.clientHeight || window.innerHeight || 1;
      state.w = Math.max(1, Math.floor(cssW * dpr));
      state.h = Math.max(1, Math.floor(cssH * dpr));
      canvas.width = state.w;
      canvas.height = state.h;
    }

    function rand(min, max) {
      return min + Math.random() * (max - min);
    }

    function pickColor() {
      const hue = Math.floor(rand(0, 360));
      
      return { h: hue, s: rand(62, 84), l: rand(48, 62) };
    }

    function hsla(c, a) {
      return `hsla(${c.h}, ${c.s}%, ${c.l}%, ${a})`;
    }

    function explodeAt(x, y, c) {
      
      const left = x;
      const right = state.w - x;
      const top = y;
      const bottom = state.h - y;
      const maxR = Math.max(40 * state.dpr, Math.min(left, right, top, bottom) * 0.92);

      
      const life = rand(2400, 3400);
      const baseSpeed = Math.max(0.10, Math.min(0.26, (maxR / life) / 0.62)); 
      const count = Math.floor(rand(80, 120));

      for (let i = 0; i < count; i++) {
        const ang = rand(0, Math.PI * 2);
        const sp = baseSpeed * rand(0.65, 1.05);
        const vx = Math.cos(ang) * sp;
        const vy = Math.sin(ang) * sp;

        state.particles.push({
          x,
          y,
          trail: [{ x, y }],
          vx,
          vy,
          color: c,
          age: 0,
          life,
          size: rand(1.0, 2.2) * state.dpr,
          drag: rand(0.993, 0.997),
          
          g: rand(0.000014, 0.000030) 
        });
      }
    }

    function step(t) {
      if (!state.lastT) state.lastT = t;
      const dt = Math.min(34, t - state.lastT); 
      state.lastT = t;

      
      ctx.clearRect(0, 0, state.w, state.h);

      
      if (t >= state.nextBurstAt) {
        const x = rand(state.w * 0.22, state.w * 0.78);
        const y = rand(state.h * 0.20, state.h * 0.52);
        explodeAt(x, y, pickColor());
        state.nextBurstAt = t + rand(1000, 4000);
      }

      
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          state.particles.splice(i, 1);
          continue;
        }

        
        const ox = p.x;
        const oy = p.y;

        try {
          if (!Array.isArray(p.trail)) p.trail = [];
          p.trail.unshift({ x: ox, y: oy });
          
          const maxTrail = Math.max(12, Math.min(24, Math.floor(20 * state.dpr)));
          if (p.trail.length > maxTrail) p.trail.length = maxTrail;
        } catch (e) { console.warn('[FIREWORKS] particle trail update failed', e); }

        p.vx *= p.drag;
        p.vy *= p.drag;
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        
        if (p.x < -80 * state.dpr || p.x > state.w + 80 * state.dpr || p.y < -80 * state.dpr || p.y > state.h + 80 * state.dpr) {
          state.particles.splice(i, 1);
          continue;
        }

        const a = Math.max(0, 1 - p.age / p.life);
        const alpha = 0.38 * a;

        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        
        const trail = Array.isArray(p.trail) ? p.trail : [];
        const maxSeg = Math.min(trail.length, 18);
        for (let k = 0; k < maxSeg; k++) {
          const t0 = (k === 0) ? { x: p.x, y: p.y } : trail[k - 1];
          const t1 = trail[k];
          const fade = Math.max(0, 1 - (k / (maxSeg + 0.0001)));
          
          const segAlpha = Math.max(0, alpha * 1.05 * fade * fade);
          if (segAlpha <= 0.001) continue;

          ctx.strokeStyle = hsla(p.color, segAlpha);
          ctx.lineWidth = Math.max(1, p.size * (1.55 * fade));
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(t0.x, t0.y);
          ctx.lineTo(t1.x, t1.y);
          ctx.stroke();
        }

        
        ctx.fillStyle = hsla(p.color, Math.max(0, alpha));
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.9, p.size * 0.85), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      
      if (state.particles.length > 1400) {
        state.particles.splice(0, state.particles.length - 1400);
      }

      requestAnimationFrame(step);
    }

    
    resize();
    window.addEventListener('resize', resize, { passive: true });

    
    state.nextBurstAt = performance.now() + rand(450, 1100);

    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    requestAnimationFrame(step);
  } catch (e) {
    
  }
})();


function chooseDisplayName(discordUser) {
  if (!discordUser) return '';
  const g = (discordUser.global_name || '').toString().trim();
  const u = (discordUser.username || '').toString().trim();
  return g.length > 0 ? g : u;
}



function statusLabelEs(status) {
  const s = String(status || '').toLowerCase();
  const statusMap = {
    online: '',
    idle: 'Ausente',
    dnd: 'No molestar',
    offline: 'Desconectado'
  };
  return statusMap[s] || '';
}

// Track only the stationary hit area. Never animate the pointer target itself.
function followPointer(element, draw) {
  let frame = 0;
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    element.classList.remove('pointer-lit');
  }
  function move(event) {
    if (event.pointerType === 'touch') return reset();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = 0;
      const box = element.getBoundingClientRect();
      if (!box.width || !box.height) return reset();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) return reset();
      draw(x, y);
      element.classList.add('pointer-lit');
    });
  }
  element.addEventListener('pointerenter', move);
  element.addEventListener('pointermove', move);
  element.addEventListener('pointerleave', reset);
  element.addEventListener('pointercancel', reset);
  window.addEventListener('blur', reset);
  return reset;
}

function isPlaceholderActivity(text) {
  const t = String(text || '').trim().toLowerCase();
  if (!t) return true;
  return t === 'nada por ahora' || t === 'sin actividad' || t === 'none';
}

function isListeningToSpotify(presenceLike) {
  try {
    const v = presenceLike ? presenceLike.listening_to_spotify : undefined;
    if (v === true) return true;
    if (v === false) return false;

    
    const hasSpotifyObj = !!(presenceLike && presenceLike.spotify);
    const hasSong = !!(hasSpotifyObj && (presenceLike.spotify.song || presenceLike.spotify.album_art_url));
    const acts = Array.isArray(presenceLike && presenceLike.activities) ? presenceLike.activities : [];
    const hasSpotifyAct = acts.some(a => a && String(a.name || '').toLowerCase() === 'spotify' && (a.details || a.state || a.assets));
    return hasSong || hasSpotifyAct;
  } catch (e) {
    return false;
  }
}


let _lastSpotifyTransitionKey = '';

function _buildSpotifyTransitionKey(presenceLike, spotifySong, spotifyArtist, albumArtUrl) {
  try {
    const p = presenceLike || {};
    const sp = (p && p.spotify) ? p.spotify : {};
    const trackId = String(sp.track_id || sp.trackId || '').trim();
    const song = String(spotifySong || sp.song || '').trim();
    const artist = String(spotifyArtist || sp.artist || '').trim();
    const art = String(albumArtUrl || sp.album_art_url || sp.albumArtUrl || '').trim();
    
    return [trackId || '(no-track-id)', song, artist, art].join('||');
  } catch (e) {
    return '';
  }
}

function _beginSpotifySwapIfChanged(handleCard, newKey) {
  try {
    const card = handleCard || document.getElementById('discord-handle-global') || document.querySelector('.discord-handle');
    if (!card) return { active: false, card: null };

    const key = String(newKey || '').trim();

    
    if (!key) {
      _lastSpotifyTransitionKey = '';
      try { card.classList.remove('spotify-swap'); } catch(e) {}
      return { active: false, card };
    }

    const isSame = !!(_lastSpotifyTransitionKey && key === _lastSpotifyTransitionKey);
    const isSongToSongChange = !!(_lastSpotifyTransitionKey && !isSame);
    _lastSpotifyTransitionKey = key;

    if (isSongToSongChange) {
      try { card.classList.add('spotify-swap'); } catch(e) {}
      return { active: true, card };
    }

    return { active: false, card };
  } catch (e) {
    return { active: false, card: null };
  }
}

function _endSpotifySwap(cardLike) {
  try {
    const card = cardLike || document.getElementById('discord-handle-global') || document.querySelector('.discord-handle');
    if (!card) return;
    
    try {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          try { card.classList.remove('spotify-swap'); } catch(e) {}
        });
      });
    } catch (e) {
      setTimeout(() => { try { card.classList.remove('spotify-swap'); } catch(_){} }, 0);
    }
  } catch (e) {}
}

function filterIgnoredActivities(arr) {
  try {
    const list = Array.isArray(arr) ? arr : (arr ? [arr] : []);
    return list.filter(a => {
      if (!a) return false;
      const appId = String((a.applicationId || a.application_id || (a.application && a.application.id) || '')).trim();
      return appId !== '914970580812447764';
    });
  } catch (e) {
    return Array.isArray(arr) ? arr : [];
  }
}

function cleanActivityLabel(text) {
  const t = String(text || '').trim();
  if (!t) return '';
  
  return t
    .replace(/^jugando\s+a\s*[:\-–—]?\s*/i, '')
    .replace(/^viendo\s+[:\-–—]?\s*/i, '')
    .replace(/^escuchando\s+[:\-–—]?\s*/i, '')
    .trim();
}




function normalizePresencePayload(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const user = obj.discord_user || {};
  const status = obj.discord_status || obj.status || '';
  const activities = obj.activities || obj.discord_activities;
  const activity = cleanActivityLabel(obj.activity);
  const song = obj.spotify?.song || obj.song || obj.spotify_song;
  // Only infer a game for legacy payloads without a Discord activity list.
  const legacyGame = !isPlaceholderActivity(activity) && activity !== song &&
    !/^(?:spotify\b|escuchando\s|viendo\s)/i.test(obj.activity);
  return {
    ...obj,
    discord_status: status,
    discord_user: {
      ...user,
      id: user.id || obj.discord_id || obj.id || obj.user_id,
      username: user.username || obj.username || obj.discord_username,
      global_name: user.global_name || obj.discord_global_name || obj.global_name || obj.display_name,
      avatar_url: user.avatar_url || obj.avatar_url || obj.discord_avatar || obj.avatar
    },
    activities: Array.isArray(activities) ? activities : (legacyGame ? [{ type: 0, name: activity }] : []),
    listening_to_spotify: obj.listening_to_spotify ?? obj.listeningToSpotify,
    spotify: {
      ...obj.spotify,
      song,
      artist: obj.spotify?.artist || obj.artist || obj.spotify_artist,
      album_art_url: obj.spotify?.album_art_url || obj.song_art_url ||
        (song && (obj.activity_art_url || obj.art_url)),
      track_id: obj.spotify?.track_id || obj.track_id || obj.spotify_track_id,
      track_url: obj.spotify?.track_url || obj.spotify_link || obj.track_url || obj.spotify_url
    }
  };
}

function resolveStatusFromDesktop(presenceObj, payloadObj) {
  try {
    const fallback = (presenceObj && (presenceObj.discord_status || presenceObj.status)) || (payloadObj && (payloadObj.discord_status || payloadObj.status)) || null;
    if (fallback) {
      const sf = String(fallback).toLowerCase();
      if (sf === 'do not disturb' || sf === 'do_not_disturb') return 'dnd';
      if (sf === 'away' || sf === 'idle') return 'idle';
      if (sf === 'online' || sf === 'active') return 'online';
      if (sf === 'offline' || sf === 'invisible') return 'offline';
      if (['online','idle','dnd','offline'].includes(sf)) return sf;
    }

    const hasDesktop = !!(presenceObj && presenceObj.active_on_discord_desktop) || !!(payloadObj && payloadObj.active_on_discord_desktop);
    const hasMobile = !!(presenceObj && presenceObj.active_on_discord_mobile) || !!(payloadObj && payloadObj.active_on_discord_mobile);
    const hasWeb = !!(presenceObj && presenceObj.active_on_discord_web) || !!(payloadObj && payloadObj.active_on_discord_web);
    if (hasDesktop || hasMobile || hasWeb) return 'online';
    return 'offline';
  } catch (e) { return 'offline'; }
}




let _lastOfflineAt = null;
try {
  const stored = localStorage.getItem('lastOfflineAt');
  if (stored) _lastOfflineAt = parseInt(stored, 10) || null;
} catch (e) { _lastOfflineAt = null; }
let _offlineTickerId = null;

function formatTimeAgo(ms) {
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s} ${s === 1 ? 'segundo' : 'segundos'}`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} ${m === 1 ? 'minuto' : 'minutos'}`;
  const h = Math.floor(m / 60);
  if (h < 24) {
    const remMin = m % 60;
    if (remMin === 0) return `${h} ${h === 1 ? 'hora' : 'horas'}`;
    return `${h} ${h === 1 ? 'hora' : 'horas'} ${remMin} ${remMin === 1 ? 'minuto' : 'minutos'}`;
  }
  const d = Math.floor(h / 24);
  const remH = h % 24;
  if (remH === 0) return `${d} ${d === 1 ? 'día' : 'días'}`;
  return `${d} ${d === 1 ? 'día' : 'días'} ${remH} ${remH === 1 ? 'hora' : 'horas'}`;
}

function getOfflineText() {
  if (!_lastOfflineAt) return 'Desconectado';
  const diff = Date.now() - _lastOfflineAt;
  return `Desconectado hace ${formatTimeAgo(diff)}`;
}


function getTiempoDesconectadoText() {
  try {
    const el = document.getElementById('tiempo-desconectado');
    if (!el) return null;
    const t = String(el.textContent || '').trim();
    return t && t.length ? t : null;
  } catch (e) { return null; }
}





function updateInlineAlbum(url) {
  try {
    
    try {
      document.querySelectorAll('.handle-album-art.inline').forEach(n => {
        try { n.remove(); } catch(e) {}
      });
    } catch (e) {}

    const handleCard = document.getElementById('discord-handle-global') || document.querySelector('.discord-handle');
    if (!handleCard) return;
    const album = handleCard.querySelector('.handle-album-art:not(.inline)') || handleCard.querySelector('.handle-album-art');
    if (!album) return;

    if (!url) {
      try { album.src = ''; } catch(e) {}
      try { album.style.display = 'none'; } catch(e) {}
      return;
    }

    const srcToSet = url + '?_=' + Date.now();
    album.src = srcToSet;
    album.alt = 'Album art';
    album.style.display = '';
    album.classList.remove('inline');
    album.onerror = function() {
      try {
        this.onerror = null;
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24">'
                  + '<rect fill="#1DB954" width="24" height="24" rx="4"/>'
                  + '<path fill="#fff" d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/>'
                  + '</svg>';
        this.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
        this.style.display = '';
      } catch(e) { try { this.style.display = 'none'; } catch(_){} }
    };
  } catch (e) { console.warn('updateInlineAlbum error', e); }
}


function setHandleMusicState(hasMusic) {
  try {
    const handleCard = document.getElementById('discord-handle-global') || document.querySelector('.discord-handle');
    if (!handleCard) return;
    if (hasMusic) {
      handleCard.classList.remove('no-music');
      handleCard.classList.add('has-music');
    } else {
      handleCard.classList.remove('has-music');
      handleCard.classList.add('no-music');
      _lastSpotifyTransitionKey = '';
      
      try { const inlineAlbum = handleCard.querySelector('.handle-album-art.inline'); if (inlineAlbum) inlineAlbum.remove(); } catch(e){}
      try { const abs = handleCard.querySelector('.handle-album-art:not(.inline)'); if (abs) abs.style.display = 'none'; } catch(e){}
    }
  } catch(e) { }
}

function syncHandleActivityState(activityEl) {
  try {
    if (!activityEl) return;
    const hasStructuredContent = !!activityEl.querySelector('.handle-activity-top, .handle-activity-bottom, .handle-activity-line, .handle-spotify, .handle-spotify-title');
    const plainText = String(activityEl.textContent || '').replace(/\u200B/g, '').trim();
    const hasContent = hasStructuredContent || plainText.length > 0;

    activityEl.classList.toggle('has-content', hasContent);

    const textWrap = activityEl.closest('.handle-text-content');
    if (textWrap) textWrap.classList.toggle('has-activity', hasContent);

    if (!hasContent) {
      try { activityEl.innerHTML = ''; } catch (e) {}
      try {
        activityEl.style.display = '';
        activityEl.style.fontSize = '';
        activityEl.style.fontStyle = '';
        activityEl.style.verticalAlign = '';
      } catch (e) {}
    }
  } catch (e) {}
}

function bindHandleActivityWatcher() {
  try {
    const activityEl = document.querySelector('#discord-handle-global .handle-activity') || document.querySelector('.discord-handle .handle-activity');
    if (!activityEl) return;

    if (activityEl.dataset.activityWatcherBound !== '1') {
      const observer = new MutationObserver(() => syncHandleActivityState(activityEl));
      observer.observe(activityEl, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['style', 'class']
      });
      activityEl.dataset.activityWatcherBound = '1';
    }

    syncHandleActivityState(activityEl);
  } catch (e) {}
}

function startOfflineTicker(activityEl) {
  if (_offlineTickerId) return; 
  if (!activityEl) return;
  
  activityEl.style.fontSize = '13px';
  activityEl.style.fontStyle = 'normal';
  activityEl.style.display = 'inline-flex';
  activityEl.style.verticalAlign = 'middle';
  activityEl.textContent = getTiempoDesconectadoText() || getOfflineText();
  syncHandleActivityState(activityEl);
  _offlineTickerId = setInterval(() => {
    try {
      activityEl.textContent = getTiempoDesconectadoText() || getOfflineText();
      syncHandleActivityState(activityEl);
    } catch (e) {}
  }, 60000); 
}

function stopOfflineTicker(activityEl) {
  if (_offlineTickerId) { clearInterval(_offlineTickerId); _offlineTickerId = null; }
  _lastOfflineAt = null;
  try { localStorage.removeItem('lastOfflineAt'); } catch(e) {}
  if (activityEl) {
    
    try { activityEl.textContent = ''; activityEl.style.fontSize = ''; activityEl.style.fontStyle = ''; activityEl.style.display = ''; } catch (e) {}
    syncHandleActivityState(activityEl);
  }
}



try {
  if (_lastOfflineAt) {
    const initialActivityEl = document.querySelector('.handle-activity');
    if (initialActivityEl) startOfflineTicker(initialActivityEl);
  }
} catch (e) {}

document.addEventListener('DOMContentLoaded', () => {
  try { bindHandleActivityWatcher(); } catch (e) {}
});

function initMedia() {
  console.log("initMedia called");
  const backgroundMusic = document.getElementById('background-music');
  const backgroundElem = document.getElementById('background');
  if (!backgroundMusic || !backgroundElem) {
    console.error("Media elements not found");
    return;
  }
  backgroundMusic.volume = 0.3;
  
  try {
    const overlay = document.getElementById('intro-overlay');
    if (overlay) {
      if (!backgroundMusic.dataset.origVolume) backgroundMusic.dataset.origVolume = String(backgroundMusic.volume);
      try { backgroundMusic.volume = 0.06; } catch (e) {}
    }
  } catch (e) {}
  
  
}

document.addEventListener('DOMContentLoaded', () => {
  const startScreen = document.getElementById('start-screen');
  const startText = document.getElementById('start-text');
  
  const profileBio = document.getElementById('profile-bio');
  const visitorCount = document.getElementById('visitor-count');
  const backgroundMusic = document.getElementById('background-music');
  const bgCycleButton = document.getElementById('bg-cycle-button');
  const resultsButtonContainer = document.getElementById('results-button-container');
  const resultsButton = document.getElementById('results-theme');
  const transparencySlider = document.getElementById('transparency-slider');
  let backgroundVideo = document.getElementById('background');
  let standbyVideo = document.getElementById('background-next');
  const normalVideos = [backgroundVideo, standbyVideo];
  const specialVideo = document.getElementById('rapunzel-background');
  const rapunzelScene = window.rapunzelScene;
  const hackerOverlay = document.getElementById('hacker-overlay');
  const snowOverlay = document.getElementById('snow-overlay');
  const glitchOverlay = document.querySelector('.glitch-overlay');
  const profileBlock = document.getElementById('profile-block');
  const skillsBlock = document.getElementById('skills-block');
  const pythonBar = document.getElementById('python-bar');
  const cppBar = document.getElementById('cpp-bar');
  const csharpBar = document.getElementById('csharp-bar');
  const resultsHint = document.getElementById('results-hint');
  const profilePicture = document.querySelector('.profile-picture');
  const profileContainer = document.querySelector('.profile-container');
  const socialIcons = document.querySelectorAll('.social-icon');
  const badges = document.querySelectorAll('.badge');

  const portrait = matchMedia('(orientation: portrait) and (max-width: 900px)');

  
  const cursor = document.querySelector('.custom-cursor');
  const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;

  for (const icon of document.querySelectorAll('.footer-social-vertical .social-icon')) {
    const link = icon.parentElement;
    link.classList.add('social-reflection');
    // Use the exact silhouette of the live logo, including the inline Roblox SVG.
    const source = icon instanceof HTMLImageElement ? icon.src :
      'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(icon));
    link.style.setProperty('--social-mask', 'url("' + source + '")');
    followPointer(link, (x, y) => {
      link.style.setProperty('--social-point', (x * 100) + '% ' + (y * 100) + '%');
    });
  }

  const profileName = document.getElementById('profile-name');
  if (profileName) {
    profileName.dataset.glint = profileName.textContent.trim();
    followPointer(profileName, (x, y) => {
      profileName.style.setProperty('--glint-x', x * 100 + '%');
      profileName.style.setProperty('--glint-y', y * 100 + '%');
    });
  }
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = 16;
  sampleCanvas.height = 9;
  const sampleContext = sampleCanvas.getContext('2d', { willReadFrequently: true });
  const credit = document.querySelector('.profile-credit');
  const sceneHistory = [];
  let shade = .12;
  let lastSample = -Infinity;
  let previousTint = null, sampledVideo = null;

  function sampleScene(video) {
    if (!sampleContext || document.hidden || video.readyState < 2) return;
    let pixels;
    try {
      // Match object-fit: cover so off-screen highlights don't tint the profile.
      const scale = Math.max(innerWidth / video.videoWidth, innerHeight / video.videoHeight);
      const w = innerWidth / scale, h = innerHeight / scale;
      const focus = portrait.matches ? portraitFocus[video.dataset.bgIndex] ?? 50 : 50;
      sampleContext.drawImage(video, (video.videoWidth - w) * focus / 100,
        (video.videoHeight - h) / 2, w, h, 0, 0, 16, 9);
      pixels = sampleContext.getImageData(0, 0, 16, 9).data;
    } catch { return; }

    const sums = [0, 0, 0];
    let weight = 0, centralLight = 0, count = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      const light = 0.213 * r + 0.715 * g + 0.072 * b;
      // Only the part behind the profile, in the same 16 x 9 sample.
      const x = (i / 4) % 16, y = Math.floor(i / 64);
      if (x >= 5 && x <= 10 && y >= 2 && y <= 6) {
        centralLight += light;
        count++;
      }
      if (light < 18 || light > 237) continue;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      const w = 0.5 + 3 * (chroma / 100) ** 2;
      sums[0] += r * w;
      sums[1] += g * w;
      sums[2] += b * w;
      weight += w;
    }
    const nextShade = Math.min(.54, Math.max(.04, (centralLight / count - 50) / 320));
    if (Math.abs(nextShade - shade) > .035) {
      shade = nextShade;
      profileBlock.style.setProperty('--local-shade', shade.toFixed(3));
    }
    if (weight < 14) return;
    return sums.map(sum => sum / weight);
  }

  function applySceneTint(tint, duration) {
    if (previousTint && tint.every((v, i) => Math.abs(v - previousTint[i]) < 5)) return;
    profileName.style.setProperty('--scene-fade', duration + 'ms');
    profileName.style.setProperty('--scene-tint', 'rgb(' + tint.join(' ') + ')');
    credit?.style.setProperty('--signature-light', 'rgb(' + tint.join(' ') + ' / .58)');
    previousTint = tint;
  }

  // Read just the incoming frame. CSS interpolates the colour on the video's easing curve.
  function beginSceneFade(video, duration) {
    const sample = sampleScene(video);
    if (!sample) return;
    applySceneTint(sample.map(v => Math.round(115 + v * .55)), duration);
  }

  function updateSceneTint() {
    if (specialRun || switchingBackground) return;
    const video = backgroundVideo;
    if (!sampleContext || document.hidden || video.paused || video.readyState < 2) return;
    if (sampledVideo !== video) { sampledVideo = video; sceneHistory.length = 0; }
    const now = performance.now();
    if (now - lastSample < 600) return;
    lastSample = now;

    const sample = sampleScene(video);
    if (!sample) return;
    sceneHistory.push(sample);
    if (sceneHistory.length < 3) return;
    if (sceneHistory.length > 3) sceneHistory.shift();
    const tint = sample.map((_, channel) => {
      const [a, b, c] = sceneHistory.map(sample => sample[channel]);
      const median = a + b + c - Math.max(a, b, c) - Math.min(a, b, c);
      return Math.round(115 + median * 0.55);
    });
    applySceneTint(tint, 700);
  }
  for (const video of normalVideos) {
    video.addEventListener('timeupdate', () => {
      if (video === backgroundVideo) updateSceneTint();
    });
  }


  
  
  (function setupRobloxHoverTooltip(){
    try {
      const robloxCard = document.getElementById('roblox-card');
      if (!robloxCard) return;

      const anchor = document.querySelector('.footer-social-vertical a[aria-label="Roblox"]');
      if (!anchor) return;

      try { anchor.classList.add('roblox-tooltip-anchor'); } catch (e) {}

      
      try {
        robloxCard.classList.remove('roblox-hover-card');
        robloxCard.classList.remove('show');
        robloxCard.classList.add('roblox-tooltip-card');
      } catch (e) {}

      
      try {
        if (robloxCard.parentElement !== anchor) {
          anchor.appendChild(robloxCard);
        }
      } catch (e) {}
    } catch (e) {}
  })();

  
  
  function enforceCustomCursorOnInteractive() {
    try {
      const custom = "url('assets/gta5cursor.cur'), url('assets/custom_cursor.png') 16 16, auto";
      
      const sel = 'a, button, input, [role="link"], [onclick], .social-icon, .badge-container, .play-pause-btn, .mini-player, [style*="cursor:"]';
      document.querySelectorAll(sel).forEach(el => {
        try {
          
          el.style.cursor = custom;
        } catch (e) {}
      });

      
      const mo = new MutationObserver(muts => {
        for (const m of muts) {
          if (m.addedNodes && m.addedNodes.length) {
            m.addedNodes.forEach(n => {
              if (!n || n.nodeType !== Node.ELEMENT_NODE) return;
              try {
                if (n.matches && (n.matches(sel) || (n.getAttribute && String(n.getAttribute('style') || '').includes('cursor:')))) {
                  n.style.cursor = custom;
                }
                
                n.querySelectorAll && n.querySelectorAll(sel).forEach(ch => { try { ch.style.cursor = custom; } catch(e){} });
              } catch(e){}
            });
          }
          if (m.type === 'attributes' && m.attributeName === 'style' && m.target) {
            try { if (m.target && m.target.style) m.target.style.cursor = custom; } catch(e){}
          }
        }
      });
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
    } catch (e) { console.warn('enforceCustomCursorOnInteractive error', e); }
  }

  
  setTimeout(enforceCustomCursorOnInteractive, 120);
  document.body.classList.toggle('touch-device', isTouchDevice);
  if (isTouchDevice && cursor) {
    
    document.addEventListener('touchstart', (e) => {
      const touch = e.touches[0];
      cursor.style.left = touch.clientX + 'px';
      cursor.style.top = touch.clientY + 'px';
      cursor.style.display = 'block';
    });

    document.addEventListener('touchmove', (e) => {
      const touch = e.touches[0];
      cursor.style.left = touch.clientX + 'px';
      cursor.style.top = touch.clientY + 'px';
      cursor.style.display = 'block';
    });

    document.addEventListener('touchend', () => {
      cursor.style.display = 'none'; 
    });
  } else if (!isTouchDevice) {

    if (cursor) {
      document.addEventListener('mousemove', (e) => {
        cursor.style.left = e.clientX + 'px';
        cursor.style.top = e.clientY + 'px';
        cursor.style.display = 'block';
      });
    }

    
    
    
    (function setupProfileBlockHoverTilt() {
      try {
        const pb = document.getElementById('profile-block');
        if (!pb) return;

        const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
        const MAX_ROT_X = 6;
        const MAX_ROT_Y = 6;

        let hovering = false;
        let rotX = 0;
        let rotY = 0;
        let rafId = 0;

        function render() {
          rafId = 0;
          pb.style.setProperty('--pb-tilt-x', `${rotX}deg`);
          pb.style.setProperty('--pb-tilt-y', `${rotY}deg`);
        }

        function schedule() {
          if (!rafId) rafId = requestAnimationFrame(render);
        }

        pb.addEventListener('mouseenter', () => {
          hovering = true;
        });

        pb.addEventListener('mouseleave', () => {
          hovering = false;
          rotX = 0;
          rotY = 0;
          schedule();
        });

        pb.addEventListener('mousemove', (e) => {
          if (!hovering) return;
          const rect = pb.getBoundingClientRect();
          if (!rect || rect.width <= 0 || rect.height <= 0) return;

          const px = (e.clientX - rect.left) / rect.width;   
          const py = (e.clientY - rect.top) / rect.height;   
          const dx = clamp((px - 0.5) / 0.5, -1, 1);         
          const dy = clamp((py - 0.5) / 0.5, -1, 1);         

          rotX = dy * MAX_ROT_X;
          rotY = -dx * MAX_ROT_Y;
          schedule();
        }, { passive: true });
      } catch (e) {}
    })();

    if (cursor) {
      document.addEventListener('mousedown', () => {
        cursor.style.transform = 'scale(0.8) translate(0, 0)';
      });

      document.addEventListener('mouseup', () => {
        cursor.style.transform = 'scale(1) translate(0, 0)';
      });
    }
  }

  
  const startMessage = "Bendiciones";
  let startTextContent = '';
  let startIndex = 0;
  let startCursorVisible = true;

  function typeWriterStart() {
    if (!startText) return;
    if (startIndex < startMessage.length) {
      startTextContent = startMessage.slice(0, startIndex + 1);
      startIndex++;
    }
    startText.textContent = startTextContent + (startCursorVisible ? '|' : ' ');
    setTimeout(typeWriterStart, 100);
  }

  if (startText) {
    setInterval(() => {
        startCursorVisible = !startCursorVisible;
        if(startText) {
            startText.textContent = startTextContent + (startCursorVisible ? '|' : ' ');
        }
    }, 500);
  }


  function initializeVisitorCounter() {
    let totalVisitors = localStorage.getItem('totalVisitorCount');
    if (!totalVisitors) {
      totalVisitors = 4;
      localStorage.setItem('totalVisitorCount', totalVisitors);
    } else {
      totalVisitors = parseInt(totalVisitors);
    }

    const hasVisited = localStorage.getItem('hasVisited');
    if (!hasVisited) {
      totalVisitors++;
      localStorage.setItem('totalVisitorCount', totalVisitors);
      localStorage.setItem('hasVisited', 'true');
    }

    if (visitorCount) {
        visitorCount.textContent = totalVisitors.toLocaleString();
    }
  }


  initializeVisitorCounter();

  if (startScreen) {
    startScreen.addEventListener('click', () => {
      
      
      

        startScreen.classList.add('hidden');
        try {
          if (!window.__bgIsVideo) {
            backgroundMusic.muted = false;
            backgroundMusic.play().catch(err => { console.error("Failed to play music after start screen click:", err); });
          } else {
            try { backgroundMusic.pause(); backgroundMusic.muted = true; } catch(e){}
          }
        } catch(e) {}
        profileBlock.classList.remove('hidden');
        gsap.fromTo(profileBlock,
        { opacity: 0, y: -50 },
        { opacity: 1, y: 0, duration: 1, ease: 'power2.out', onComplete: () => {
            profileBlock.classList.add('profile-appear');
            profileContainer.classList.add('orbit');
        }}
        );
        if (!isTouchDevice) {
        try {
            new cursorTrailEffect({
            length: 10,
            size: 8,
            speed: 0.2
            });
            console.log("Cursor trail initialized");
        } catch (err) {
            console.error("Failed to initialize cursor trail effect:", err);
        }
        }
    });

    startScreen.addEventListener('touchstart', (e) => {
      e.preventDefault();
      
      

        startScreen.classList.add('hidden');
        try {
          if (!window.__bgIsVideo) {
            backgroundMusic.muted = false;
            backgroundMusic.play().catch(err => { console.error("Failed to play music after start screen touch:", err); });
          } else {
            try { backgroundMusic.pause(); backgroundMusic.muted = true; } catch(e){}
          }
        } catch(e) {}
        profileBlock.classList.remove('hidden');
        gsap.fromTo(profileBlock,
        { opacity: 0, y: -50 },
        { opacity: 1, y: 0, duration: 1, ease: 'power2.out', onComplete: () => {
            profileBlock.classList.add('profile-appear');
            profileContainer.classList.add('orbit');
        }}
        );
        if (!isTouchDevice) {
        try {
            new cursorTrailEffect({
            length: 10,
            size: 8,
            speed: 0.2
            });
            console.log("Cursor trail initialized");
        } catch (err) {
            console.error("Failed to initialize cursor trail effect:", err);
        }
        }
    });
  }




  const notice = document.getElementById('media-notice');
  let noticeTimer;
  function showMediaNotice(message) {
    if (notice.classList.contains('visible') && notice.textContent === message) return;
    clearTimeout(noticeTimer);
    notice.textContent = message;
    notice.classList.add('visible');
    noticeTimer = setTimeout(() => notice.classList.remove('visible'), 3200);
  }

  let volumeFadeTimer;
  function stopVolumeFade() {
    clearTimeout(volumeFadeTimer);
  }

  function fadeVolume(target, duration, announce = false) {
    stopVolumeFade();
    const video = backgroundVideo;
    if (video.dataset.special) return;
    const start = video.volume;
    if (Math.abs(start - target) < .005) return;
    const started = performance.now();
    function step() {
      if (video !== backgroundVideo || video.dataset.special) return;
      const t = Math.min(1, (performance.now() - started) / duration);
      setVideoVolume(video, start + (target - start) * t * t * (3 - 2 * t));
      if (t < 1) volumeFadeTimer = setTimeout(step, 30);
      else if (announce && !video.muted && video.volume < start - .005) {
        showMediaNotice('Volumen reducido');
      }
    }
    volumeFadeTimer = setTimeout(step, 30);
  }
  document.addEventListener('profileopen', () => {
    if (!replayingBackground) fadeVolume(.22, 1800);
  }, { once: true });

  if (transparencySlider) {
    transparencySlider.addEventListener('input', () => {
      const opacity = transparencySlider.value;
      if (opacity == 0) {
        profileBlock.style.background = '';
        profileBlock.style.borderOpacity = '0';
        profileBlock.style.borderColor = 'transparent';
        skillsBlock.style.background = 'rgba(0, 0, 0, 0)';
        skillsBlock.style.borderOpacity = '0';
        skillsBlock.style.borderColor = 'transparent';
   
        profileBlock.style.pointerEvents = 'auto';
        socialIcons.forEach(icon => {
          icon.style.pointerEvents = 'auto';
          icon.style.opacity = '1';
        });
        badges.forEach(badge => {
          badge.style.pointerEvents = 'auto';
          badge.style.opacity = '1';
        });
        profilePicture.style.pointerEvents = 'auto';
        profilePicture.style.opacity = '1';
        
        if (profileBio) profileBio.style.opacity = '1';
        visitorCount.style.opacity = '1';
      } else {
        profileBlock.style.background = '';
        profileBlock.style.borderOpacity = opacity;
        profileBlock.style.borderColor = '';
        skillsBlock.style.background = `rgba(0, 0, 0, ${opacity})`;
        skillsBlock.style.borderOpacity = opacity;
        skillsBlock.style.borderColor = '';
        profileBlock.style.pointerEvents = 'auto';
        socialIcons.forEach(icon => {
          icon.style.pointerEvents = 'auto';
          icon.style.opacity = '1';
        });
        badges.forEach(badge => {
          badge.style.pointerEvents = 'auto';
          badge.style.opacity = '1';
        });
        profilePicture.style.pointerEvents = 'auto';
        profilePicture.style.opacity = '1';
        
        if (profileBio) profileBio.style.opacity = '1';
        visitorCount.style.opacity = '1';
      }
    });
  }


  
  
    (function ensureDiscordCardCentered(){
      try {
        function moveCardToSocialBlock() {
          const social = document.querySelector('.social-block');
          const card = document.querySelector('.discord-card');
          if (!social || !card) return;
          if (card.parentElement === social) return;
          social.appendChild(card);
          card.style.position = 'absolute';
          card.style.left = '50%';
          card.style.transform = 'translateX(-50%) translateY(8px)';
          card.style.bottom = 'calc(100% + 10px)';
          card.style.right = 'auto';
          card.style.zIndex = 200;
        }

        
        moveCardToSocialBlock();
        const mo = new MutationObserver(() => moveCardToSocialBlock());
        mo.observe(document.body, { childList: true, subtree: true });
        document.addEventListener('DOMContentLoaded', () => setTimeout(moveCardToSocialBlock, 50));
      } catch (e) {}
    })();


  const flower = document.getElementById('rapunzel-flower');
  const rapunzelClip = 'assets/rapunzel.mp4';
  const backgroundFiles = window.profileBackgroundFiles || {};
  const backgroundIndices = Object.keys(backgroundFiles).map(Number);
  const catalogKey = '__bgVideoCatalog';
  const catalog = JSON.stringify(backgroundFiles);
  const bagKey = '__bgVideoBag';
  const lastKey = '__bgVideoLastIndex';
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const blendDuration = 540;
  const backgroundFadeMs = 1150;
  const replayVolume = .03;
  let specialRun = null;
  let switchingBackground = false;
  let replayingBackground = false;
  let lastBackgroundTime = 0;
  let backgroundBag = [];
  let lastBackgroundIndex;

  try {
    const storedBag = JSON.parse(sessionStorage.getItem(bagKey));
    if (sessionStorage.getItem(catalogKey) === catalog && Array.isArray(storedBag)) {
      backgroundBag = [...new Set(storedBag.map(Number).filter(index => backgroundIndices.includes(index)))];
    }
    lastBackgroundIndex = Number(sessionStorage.getItem(lastKey));
  } catch { /* The list still works when storage is unavailable. */ }

  function nextBackgroundIndex(excluded, avoidFirst) {
    const available = index => index !== avoidFirst && !excluded.has(index);
    const next = backgroundBag.find(available);
    if (next !== undefined) return next;

    backgroundBag = [...backgroundIndices];
    for (let i = backgroundBag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [backgroundBag[i], backgroundBag[j]] = [backgroundBag[j], backgroundBag[i]];
    }
    return backgroundBag.find(available) ?? backgroundBag.find(index => !excluded.has(index));
  }

  function consumeBackground(index, shown) {
    backgroundBag = backgroundBag.filter(candidate => candidate !== index);
    if (shown) lastBackgroundIndex = index;
    try {
      sessionStorage.setItem(bagKey, JSON.stringify(backgroundBag));
      sessionStorage.setItem(catalogKey, catalog);
      if (shown) sessionStorage.setItem(lastKey, String(index));
    } catch { /* Keep using the in-memory list. */ }
  }

  // Portrait framing for the five local edits. Landscape keeps the original centre.
  const portraitFocus = { 2: 49, 4: 54, 5: 52, 7: 67, 8: 47 };
  const sound = document.getElementById('sound-toggle');
  const play = document.getElementById('play-toggle');
  const mediaControls = document.querySelector('.controls');
  const closeCinema = document.getElementById('close-cinema');
  let pausedByUser = false;
  let awaitingSoundGesture = false;
  let cinema = false;
  const currentVideo = () => specialRun ? specialVideo : backgroundVideo;

  function prepareBackground(video, index) {
    if (Number(video.dataset.bgIndex) === index) return;
    video.muted = true;
    video.dataset.bgIndex = String(index);
    video.style.setProperty('--focus-x', (portraitFocus[index] ?? 50) + '%');
    video.src = 'assets/' + encodeURIComponent(backgroundFiles[index]);
  }

  function unloadVideo(video) {
    video.pause();
    video.removeAttribute('src');
    delete video.dataset.bgIndex;
    video.load();
  }

  function updateBackgroundControls() {
    const locked = switchingBackground || Boolean(specialRun);
    const hasBackground = backgroundVideo.hasAttribute('data-active');
    bgCycleButton.disabled = locked || backgroundIndices.length === 0 || (hasBackground && backgroundIndices.length === 1);
    flower.disabled = locked || !hasBackground;
    // Keep the controls on screen until the first frame is ready to replace them.
    mediaControls.inert = Boolean(specialRun);
    bgCycleButton.hidden = mediaControls.hidden = specialRun?.phase === 'playing';
    closeCinema.hidden = !cinema;
    const busy = locked || !hasBackground;
    for (const control of [sound, play]) control.disabled = Boolean(busy);
    const audible = specialRun ? !specialRun.muted && specialRun.volume > 0 :
      !backgroundVideo.muted && backgroundVideo.volume > 0;
    sound.classList.toggle('is-on', audible);
    play.classList.toggle('is-on', pausedByUser);
    sound.setAttribute('aria-label', audible ? 'Silenciar' : 'Activar sonido');
    sound.setAttribute('aria-pressed', String(audible));
    play.setAttribute('aria-label', pausedByUser ? 'Reproducir vídeo' : 'Pausar vídeo');
    play.setAttribute('aria-pressed', String(pausedByUser));
  }

  function setVideoVolume(video, value) {
    try { video.volume = value; } catch {}
  }

  async function playVideo(video) {
    const src = video.src;
    try {
      await video.play();
    } catch (error) {
      if (error.name !== 'NotAllowedError' || video.muted || video.src !== src) throw error;
      video.muted = true;
      if (normalVideos.includes(video)) awaitingSoundGesture = true;
      await video.play();
    }
  }

  async function playReady(video) {
    if (video.error) throw new Error('Video failed to load');
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Video not ready')), 5000);
    });
    try {
      await Promise.race([playVideo(video), timeout]);
    } finally {
      clearTimeout(timer);
    }

    await new Promise((resolve, reject) => {
      let frameCallback, deadline;
      const started = video.currentTime;
      const progress = () => video.readyState >= 2 && (document.hidden || (!video.paused && video.currentTime > started));
      const done = (ok) => {
        clearTimeout(deadline);
        video.removeEventListener('timeupdate', onTimeUpdate);
        video.removeEventListener('error', onError);
        if (frameCallback != null) video.cancelVideoFrameCallback?.(frameCallback);
        if (ok) resolve(); else reject(new Error('Video did not advance'));
      };
      const onTimeUpdate = () => { if (progress()) done(true); };
      const onError = () => done(false);
      deadline = setTimeout(() => done(progress()), 700);
      video.addEventListener('timeupdate', onTimeUpdate);
      video.addEventListener('error', onError, { once: true });
      if (typeof video.requestVideoFrameCallback === 'function') {
        const onFrame = () => {
          if (progress()) done(true);
          else frameCallback = video.requestVideoFrameCallback(onFrame);
        };
        frameCallback = video.requestVideoFrameCallback(onFrame);
      }
    });
  }

  function setSpecialMix(run, amount) {
    run.mix = amount;
    specialVideo.style.opacity = String(amount);
    if (run.canSetVolume) {
      setVideoVolume(backgroundVideo, run.volume * (1 - amount));
      setVideoVolume(specialVideo, run.volume * amount);
    }
  }

  function blendVideos(run, target, render, stillPlayable = () => true) {
    run.cancelBlend?.();
    const from = run.mix;
    const duration = motionPreference.matches ? 0 : (run.duration ?? blendDuration);
    if (!duration || from === target) {
      if (!stillPlayable()) return Promise.resolve(false);
      render(target);
      return Promise.resolve(true);
    }
    return new Promise(resolve => {
      const start = performance.now();
      let frame, deadline;
      const finish = completed => {
        cancelAnimationFrame(frame);
        clearTimeout(deadline);
        run.cancelBlend = null;
        if (completed) render(target);
        resolve(completed);
      };
      const tick = now => {
        if (!stillPlayable()) {
          finish(false);
          return;
        }
        const t = Math.min(1, (now - start) / duration);
        const eased = t * t * (3 - 2 * t);
        render(from + (target - from) * eased);
        if (t >= 1) finish(true);
        else frame = requestAnimationFrame(tick);
      };
      run.cancelBlend = () => finish(false);
      frame = requestAnimationFrame(tick);
      deadline = setTimeout(() => finish(stillPlayable()), duration + 80);
    });
  }

  function commitBackground(incoming, outgoing, index) {
    incoming.loop = true;
    replayingBackground = false;
    lastBackgroundTime = incoming.currentTime;
    incoming.setAttribute('data-active', '');
    incoming.removeAttribute('data-incoming');
    incoming.style.removeProperty('opacity');
    if (outgoing) {
      outgoing.removeAttribute('data-active');
      outgoing.id = 'background-next';
      incoming.id = 'background';
      backgroundVideo = incoming;
      standbyVideo = outgoing;
      unloadVideo(outgoing);
    }

    consumeBackground(index, true);
    if (pausedByUser || document.hidden) incoming.pause();
    updateSceneTint();
  }

  async function advanceBackground() {
    if (switchingBackground || specialRun || document.hidden) return;
    const restoreFocus = bgCycleButton.matches(':focus-visible');
    switchingBackground = true;
    updateBackgroundControls();
    stopVolumeFade();

    const outgoing = backgroundVideo.hasAttribute('data-active') ? backgroundVideo : null;
    const incoming = outgoing ? standbyVideo : backgroundVideo;
    const searched = new Set(outgoing ? [lastBackgroundIndex] : []);
    const volume = outgoing?.volume ?? .08;
    const muted = outgoing?.muted ?? false;
    const targetVolume = outgoing ? .22 : volume;

    try {
      let index;
      while ((index = nextBackgroundIndex(searched, lastBackgroundIndex)) !== undefined) {
        searched.add(index);
        prepareBackground(incoming, index);
        setVideoVolume(incoming, outgoing ? 0 : targetVolume);
        const mixAudio = outgoing && incoming.volume === 0;
        incoming.muted = muted || pausedByUser || document.hidden || Boolean(outgoing && !mixAudio);

        try {
          await playReady(incoming);
          if (pausedByUser || document.hidden) incoming.pause();
          if (outgoing) {
            // Keep the outgoing layer opaque until the new video covers it.
            const remainingMs = (outgoing.duration - outgoing.currentTime) * 1000 / outgoing.playbackRate;
            const duration = Number.isFinite(remainingMs) && remainingMs > 0
              ? Math.min(backgroundFadeMs, Math.max(blendDuration, remainingMs))
              : backgroundFadeMs;
            const mix = { mix: 0, duration };
            beginSceneFade(incoming, motionPreference.matches ? 0 : duration);
            const render = amount => {
              mix.mix = amount;
              incoming.style.opacity = String(amount);
              if (mixAudio) {
                setVideoVolume(outgoing, volume * (1 - amount));
                setVideoVolume(incoming, targetVolume * amount);
              }
            };
            incoming.setAttribute('data-incoming', '');
            const completed = await blendVideos(mix, 1, render, () => !incoming.error && !incoming.ended);
            if (!completed) throw new Error('Background interrupted during the fade');
          }
        } catch {
          if (document.hidden && !incoming.error) {
            // A visibility pause can interrupt play() while waiting for the first frame.
            unloadVideo(incoming);
            return;
          }
          incoming.style.removeProperty('opacity');
          if (outgoing) {
            setVideoVolume(outgoing, volume);
            if (incoming.hasAttribute('data-incoming')) beginSceneFade(outgoing, 300);
          }
          incoming.removeAttribute('data-incoming');
          unloadVideo(incoming);
          consumeBackground(index, false);
          continue;
        }

        const handOverMute = outgoing && !mixAudio && !muted;
        commitBackground(incoming, outgoing, index);
        setVideoVolume(incoming, targetVolume);
        if (pausedByUser || document.hidden) incoming.muted = muted;
        else if (handOverMute) {
          incoming.muted = false;
          playVideo(incoming).catch(() => {});
        }
        return;
      }
    } finally {
      switchingBackground = false;
      updateBackgroundControls();
      if (restoreFocus && document.activeElement === document.body) bgCycleButton.focus({ preventScroll: true });
      if (backgroundVideo.paused && !document.hidden && !pausedByUser && !backgroundVideo.error && !backgroundVideo.ended) resumeBackground();
      if (!outgoing && incoming.hasAttribute('data-active') && profileBlock.classList.contains('show')) {
        fadeVolume(.22, 1800);
      }
    }
  }

  function checkBackgroundProgress(video) {
    if (video !== backgroundVideo || !video.hasAttribute('data-active') ||
        switchingBackground || !Number.isFinite(video.duration)) return;

    const time = video.currentTime;
    const restarted = video.loop && lastBackgroundTime > video.duration / 2 && time < video.duration / 4;
    lastBackgroundTime = time;
    if (!replayingBackground && restarted) {
      replayingBackground = true;
      video.loop = backgroundIndices.length === 1;
      if (!specialRun && video.volume > replayVolume) fadeVolume(replayVolume, 1200, true);
    }

    if (!replayingBackground || backgroundIndices.length < 2 || specialRun || document.hidden) return;
    const remaining = (video.duration - time) / video.playbackRate;
    if (remaining <= 5 && !standbyVideo.hasAttribute('src')) {
      const index = nextBackgroundIndex(new Set([lastBackgroundIndex]));
      prepareBackground(standbyVideo, index);
    }
    // Start on the final pass while both layers can still move. Keep ended as a fallback.
    if (!motionPreference.matches && !video.seeking && !video.paused &&
        remaining > 0 && remaining <= backgroundFadeMs / 1000 + .18) {
      advanceBackground();
    }
  }

  for (const video of normalVideos) {
    video.addEventListener('timeupdate', () => checkBackgroundProgress(video));
    video.addEventListener('seeking', () => checkBackgroundProgress(video));
    video.addEventListener('ended', () => {
      if (video === backgroundVideo && !document.hidden) advanceBackground();
    });
    video.addEventListener('error', () => {
      if (video === backgroundVideo && video.hasAttribute('data-active')) advanceBackground();
    });
  }

  function resumeBackground() {
    if (pausedByUser || switchingBackground || specialRun || document.hidden || !backgroundVideo.hasAttribute('data-active')) return;
    if (backgroundVideo.error || backgroundVideo.ended) advanceBackground();
    else if (backgroundVideo.paused) playVideo(backgroundVideo).catch(() => {});
  }

  // A browser autoplay refusal is different from the visitor choosing mute.
  document.addEventListener('click', event => {
    if (!awaitingSoundGesture || !event.isTrusted || document.hidden || specialRun ||
        sound.contains(event.target) || !backgroundVideo.src) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    awaitingSoundGesture = false;
    backgroundVideo.muted = false;
    if (!pausedByUser) playVideo(backgroundVideo).catch(() => {}).finally(updateBackgroundControls);
    if (standbyVideo.hasAttribute('data-incoming') && standbyVideo.volume < 1) standbyVideo.muted = false;
    updateBackgroundControls();
  }, true);

  sound.addEventListener('click', () => {
    if (specialRun) return;
    awaitingSoundGesture = false;
    const video = currentVideo();
    video.muted = !video.muted;
    updateBackgroundControls();
  });
  play.addEventListener('click', () => {
    if (specialRun) return;
    const video = currentVideo();
    pausedByUser = !pausedByUser;
    if (pausedByUser) video.pause();
    else playVideo(video).catch(() => {}).finally(updateBackgroundControls);
    updateBackgroundControls();
  });

  function syncVisibility() {
    if (document.hidden || cinema) profilePicture.pause();
    else if (profilePicture.paused) profilePicture.play().catch(() => {});
    if (document.hidden) {
      for (const video of normalVideos) video.pause();
    } else if (!specialRun && !switchingBackground && !backgroundVideo.hasAttribute('data-active')) {
      advanceBackground();
    } else if (specialRun?.phase === 'playing') {
      if (specialVideo.paused && !specialVideo.ended) resumeSpecial(specialRun);
    } else resumeBackground();
  }
  document.addEventListener('visibilitychange', syncVisibility);

  function setCinema(value) {
    if (specialRun || !profileBlock.classList.contains('show') || credit?.classList.contains('in-transit')) return;
    cinema = value;
    profileBlock.inert = cinema;
    document.body.classList.toggle('cinema', cinema);
    updateBackgroundControls();
    syncVisibility();
  }
  const emptyArea = target => !target.closest('#profile-block, .controls, a, button, input, #intro-overlay');
  let lastTouch = -Infinity;
  document.addEventListener('dblclick', event => {
    if (event.timeStamp - lastTouch > 500 && !event.sourceCapabilities?.firesTouchEvents && emptyArea(event.target)) setCinema(!cinema);
  });
  let tap;
  document.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch') lastTouch = event.timeStamp;
    if (event.pointerType !== 'touch' || !event.isPrimary || !emptyArea(event.target)) {
      tap = null;
      return;
    }
    if (tap && event.timeStamp - tap.timeStamp < 350 &&
        Math.hypot(event.clientX - tap.clientX, event.clientY - tap.clientY) < 32) {
      tap = null;
      setCinema(!cinema);
    } else tap = event;
  });
  closeCinema.addEventListener('click', () => setCinema(false));
  function resumeSpecial(run) {
    playVideo(specialVideo).catch(() => run.complete?.());
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && cinema) setCinema(false);
  });
  bgCycleButton.addEventListener('click', advanceBackground);

  function setSpecialPhase(run, phase) {
    run.phase = phase;
    document.body.dataset.rapunzel = phase;
  }

  function resetSpecial(run) {
    if (specialRun !== run) return;
    specialRun = null;
    run.cancelBlend?.();
    setSpecialMix(run, 0);
    unloadVideo(specialVideo);
    setVideoVolume(backgroundVideo, run.volume);
    backgroundVideo.muted = run.muted || run.backgroundMutedFallback;
    delete backgroundVideo.dataset.special;
    const restoreFocus = run.keyboard && document.activeElement === document.body;
    rapunzelScene?.release(restoreFocus);
    delete document.body.dataset.rapunzel;
    profileBlock.inert = cinema;
    beginSceneFade(backgroundVideo, 0);
    if (replayingBackground && backgroundVideo.volume > replayVolume) fadeVolume(replayVolume, 1200, true);
    updateBackgroundControls();
    if (restoreFocus) flower.focus({ preventScroll: true });
    syncVisibility();
  }

  async function finishSpecial(run) {
    if (!run || run !== specialRun || run.phase === 'returning') return;
    if (run.phase === 'loading') {
      resetSpecial(run);
      return;
    }

    setSpecialPhase(run, 'returning');
    beginSceneFade(backgroundVideo, 0);
    updateBackgroundControls();
    run.cancelBlend?.();
    // The original video still has its last frame, even when playback was paused.
    // Start the return immediately, without a second network wait on the black tail.
    if (!run.canSetVolume) specialVideo.muted = true;
    backgroundVideo.muted = run.muted;
    if (!pausedByUser && !document.hidden) playVideo(backgroundVideo).catch(() => {});
    if (!document.hidden && !cinema) profilePicture.play().catch(() => {});
    try {
      await blendVideos(run, 0, amount => setSpecialMix(run, amount));
    } finally {
      run.backgroundMutedFallback = !run.muted && backgroundVideo.muted;
      resetSpecial(run);
    }
  }

  function waitForRapunzelEnd(run) {
    return new Promise(resolve => {
      // Release the UI if a connection stalls without firing a media error.
      let lastTime = specialVideo.currentTime;
      const watchdog = setInterval(() => {
        if (!document.hidden && specialVideo.currentTime === lastTime) complete();
        lastTime = specialVideo.currentTime;
      }, 15000);
      run.complete = complete;
      function complete() {
        clearInterval(watchdog);
        run.complete = null;
        specialVideo.removeEventListener('ended', complete);
        specialVideo.removeEventListener('error', complete);
        resolve();
      }
      if (specialVideo.ended || specialVideo.error) return complete();
      specialVideo.addEventListener('ended', complete);
      specialVideo.addEventListener('error', complete);
    });
  }

  flower.addEventListener('click', async event => {
    if (specialRun || cinema || switchingBackground || !backgroundVideo.hasAttribute('data-active')) return;
    const run = {
      keyboard: flower.matches(':focus-visible'), mix: 0, duration: 620,
      volume: backgroundVideo.volume, muted: backgroundVideo.muted,
      backgroundMutedFallback: false
    };
    rapunzelScene?.capture(event);
    specialRun = run;
    setSpecialPhase(run, 'loading');
    profileBlock.inert = true;
    updateBackgroundControls();
    stopVolumeFade();
    clearTimeout(noticeTimer);
    notice.classList.remove('visible');
    backgroundVideo.dataset.special = 'rapunzel';
    setVideoVolume(specialVideo, 0);
    run.canSetVolume = specialVideo.volume === 0;
    specialVideo.muted = run.muted;
    try {
      specialVideo.src = rapunzelClip;
      try {
        await playReady(specialVideo);
      } catch {
        return; // finally restores the untouched profile on a failed or slow load.
      }
      setSpecialPhase(run, 'entering');
      if (!run.canSetVolume && !specialVideo.muted) backgroundVideo.muted = true;
      await blendVideos(run, 1, amount => setSpecialMix(run, amount));
      backgroundVideo.pause();
      setSpecialPhase(run, 'playing');
      updateBackgroundControls();
      const end = waitForRapunzelEnd(run);
      if (!document.hidden && specialVideo.paused && !specialVideo.ended) resumeSpecial(run);
      await end;
      await rapunzelScene?.holdEnding?.();
    } finally {
      await finishSpecial(run);
    }
  });

  window.__bgIsVideo = true;
  advanceBackground();

  function handleTilt(e, element) {
    const rect = element.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    let clientX, clientY;

    if (e.type === 'touchmove') {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const mouseX = clientX - centerX;
    const mouseY = clientY - centerY;

    const maxTilt = 6;
    const tiltX = (mouseY / rect.height) * maxTilt;
    const tiltY = -(mouseX / rect.width) * maxTilt;

    gsap.to(element, {
      rotationX: tiltX,
      rotationY: tiltY,
      duration: 0.3,
      ease: 'power2.out',
      transformPerspective: 1000
    });
  }

  if (skillsBlock) {
    skillsBlock.addEventListener('mousemove', (e) => handleTilt(e, skillsBlock));
    skillsBlock.addEventListener('touchmove', (e) => {
      e.preventDefault();
      handleTilt(e, skillsBlock);
    });

    skillsBlock.addEventListener('mouseleave', () => {
      gsap.to(skillsBlock, {
        rotationX: 0,
        rotationY: 0,
        duration: 0.5,
        ease: 'power2.out'
      });
    });
    skillsBlock.addEventListener('touchend', () => {
      gsap.to(skillsBlock, {
        rotationX: 0,
        rotationY: 0,
        duration: 0.5,
        ease: 'power2.out'
      });
    });
  }


  profilePicture.addEventListener('mouseenter', () => {
    glitchOverlay.style.opacity = '1';
    setTimeout(() => {
      glitchOverlay.style.opacity = '0';
    }, 500);
  });


  profilePicture.addEventListener('click', () => {
    profileContainer.classList.remove('fast-orbit');
    profileContainer.classList.remove('orbit');
    void profileContainer.offsetWidth;
    profileContainer.classList.add('fast-orbit');
    setTimeout(() => {
      profileContainer.classList.remove('fast-orbit');
      void profileContainer.offsetWidth;
      profileContainer.classList.add('orbit');
    }, 500);
  });

  profilePicture.addEventListener('touchstart', (e) => {
    e.preventDefault();
    profileContainer.classList.remove('fast-orbit');
    profileContainer.classList.remove('orbit');
    void profileContainer.offsetWidth;
    profileContainer.classList.add('fast-orbit');
    setTimeout(() => {
      profileContainer.classList.remove('fast-orbit');
      void profileContainer.offsetWidth;
      profileContainer.classList.add('orbit');
    }, 500);
  });

 
  let isShowingSkills = false;
  if (resultsButton) {
    resultsButton.addEventListener('click', () => {
      if (!isShowingSkills) {
        gsap.to(profileBlock, {
          x: -100,
          opacity: 0,
          duration: 0.5,
          ease: 'power2.in',
          onComplete: () => {
            profileBlock.classList.add('hidden');
            skillsBlock.classList.remove('hidden');
            gsap.fromTo(skillsBlock,
              { x: 100, opacity: 0 },
              { x: 0, opacity: 1, duration: 0.5, ease: 'power2.out' }
            );
            gsap.to(pythonBar, { width: '87%', duration: 2, ease: 'power2.out' });
            gsap.to(cppBar, { width: '75%', duration: 2, ease: 'power2.out' });
            gsap.to(csharpBar, { width: '80%', duration: 2, ease: 'power2.out' });
          }
        });
        resultsHint.classList.remove('hidden');
        isShowingSkills = true;
      } else {
        gsap.to(skillsBlock, {
          x: 100,
          opacity: 0,
          duration: 0.5,
          ease: 'power2.in',
          onComplete: () => {
            skillsBlock.classList.add('hidden');
            profileBlock.classList.remove('hidden');
            gsap.fromTo(profileBlock,
              { x: -100, opacity: 0 },
              { x: 0, opacity: 1, duration: 0.5, ease: 'power2.out' }
            );
          }
        });
        resultsHint.classList.add('hidden');
        isShowingSkills = false;
      }
    });

    resultsButton.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (!isShowingSkills) {
        gsap.to(profileBlock, {
          x: -100,
          opacity: 0,
          duration: 0.5,
          ease: 'power2.in',
          onComplete: () => {
            profileBlock.classList.add('hidden');
            skillsBlock.classList.remove('hidden');
            gsap.fromTo(skillsBlock,
              { x: 100, opacity: 0 },
              { x: 0, opacity: 1, duration: 0.5, ease: 'power2.out' }
            );
            gsap.to(pythonBar, { width: '87%', duration: 2, ease: 'power2.out' });
            gsap.to(cppBar, { width: '75%', duration: 2, ease: 'power2.out' });
            gsap.to(csharpBar, { width: '80%', duration: 2, ease: 'power2.out' });
          }
        });
        resultsHint.classList.remove('hidden');
        isShowingSkills = true;
      } else {
        gsap.to(skillsBlock, {
          x: 100,
          opacity: 0,
          duration: 0.5,
          ease: 'power2.in',
          onComplete: () => {
            skillsBlock.classList.add('hidden');
            profileBlock.classList.remove('hidden');
            gsap.fromTo(profileBlock,
              { x: -100, opacity: 0 },
              { x: 0, opacity: 1, duration: 0.5, ease: 'power2.out' }
            );
          }
        });
        resultsHint.classList.add('hidden');
        isShowingSkills = false;
      }
    });
  }


  typeWriterStart();
});


document.addEventListener('DOMContentLoaded', () => {
  try {
    const discordContainer = document.querySelector('.discord-copy-button');
    if (discordContainer) {
      const globalHandle = document.getElementById('discord-handle-global');
      if (globalHandle) {
        const manualPosition = (globalHandle.dataset && globalHandle.dataset.manualPosition === '1') || globalHandle.classList.contains('manual-position');
        
        globalHandle.classList.add('show');
        
        
        function positionDiscordHandle() {
          try {
            const socialBlock = document.querySelector('.social-block');
            if (!socialBlock) return;
            
            if (globalHandle.classList && globalHandle.classList.contains('inline-presence')) return;
            if (manualPosition) return;
            const socialRect = socialBlock.getBoundingClientRect();
            const profileBlock = document.getElementById('profile-block');
            if (profileBlock) {
              const profileRect = profileBlock.getBoundingClientRect();
              const offsetInside = 12; 
              const leftPx = Math.round(profileRect.left - socialRect.left + offsetInside);
              globalHandle.style.left = leftPx + 'px';
              globalHandle.style.transform = 'translateX(0) translateY(0)';
              
              globalHandle.style.right = 'auto';
              globalHandle.style.width = 'auto';
              const available = Math.max(140, Math.round(socialRect.width - leftPx - 16));
              globalHandle.style.maxWidth = available + 'px';
              globalHandle.style.boxSizing = 'border-box';
            } else {
              
              const discordRect = discordContainer.getBoundingClientRect();
              const centerX = discordRect.left + discordRect.width / 2;
              const leftPx = Math.round(centerX - socialRect.left);
              globalHandle.style.left = leftPx + 'px';
              globalHandle.style.transform = 'translateX(-50%) translateY(0)';
            }
          } catch (e) { }
        }

        
        if (!manualPosition) {
          positionDiscordHandle();
          window.addEventListener('resize', positionDiscordHandle);
        }
      }
    }
  } catch (e) { }
});


document.addEventListener('DOMContentLoaded', () => {
  try { setHandleMusicState(false); } catch(e) {}
});





let _discordHasEverLoaded = false;


function ensureDiscordLoadingOverlay() {
  const container = document.getElementById('discord-handle-global') || document.querySelector('.discord-handle');
  if (!container) return null;
  let overlay = container.querySelector('.discord-loading-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'discord-loading-overlay hidden';
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-live', 'polite');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = '<span class="loading-text">Cargando...</span>';
    
    const cs = getComputedStyle(container);
    if (cs.position === 'static' || !cs.position) container.style.position = 'relative';
    container.appendChild(overlay);
  }
  return overlay;
}

function showDiscordLoading(force = false) {
  try {
    if (!force && _discordHasEverLoaded) return;
    const overlay = ensureDiscordLoadingOverlay();
    if (!overlay) return;
    
    try { document.body.classList.add('discord-loading-active'); } catch(e){}
    overlay.classList.remove('hidden');
    overlay.style.display = 'flex';
    overlay.style.opacity = '1';
    overlay.style.visibility = 'visible';
    
    try { hideHandleInnerInline(); } catch(e){}
  } catch (e) { }
}

function hideDiscordLoading() {
  try {
    const container = document.getElementById('discord-handle-global') || document.querySelector('.discord-handle');
    if (!container) return;
    const overlay = container.querySelector('.discord-loading-overlay');
    if (!overlay) return;
    overlay.classList.add('hidden');
    overlay.style.display = 'none';
    overlay.style.opacity = '0';
    overlay.style.visibility = 'hidden';
    try { document.body.classList.remove('discord-loading-active'); } catch(e){}
    
    try { restoreHandleInnerInline(); } catch(e){}
  } catch (e) { }
}


function hideHandleInnerInline() {
  try {
    const nodes = document.querySelectorAll('.handle-inner');
    nodes.forEach(n => {
      try {
        if (n.dataset.hidByLoading === '1') return; 
        n.dataset.hidByLoading = '1';
        n.dataset.prevStyle = n.getAttribute('style') || '';
        
        n.style.setProperty('display', 'none', 'important');
        n.style.setProperty('visibility', 'hidden', 'important');
        n.setAttribute('aria-hidden', 'true');
      } catch(e) {}
    });
  } catch (e) {}
}


function restoreHandleInnerInline() {
  try {
    const nodes = document.querySelectorAll('[data-hid-by-loading="1"]');
    nodes.forEach(n => {
      try {
        const prev = n.dataset.prevStyle || '';
        if (prev) n.setAttribute('style', prev);
        else n.removeAttribute('style');
        n.removeAttribute('aria-hidden');
        delete n.dataset.prevStyle;
        delete n.dataset.hidByLoading;
      } catch(e) {}
    });
  } catch (e) {}
}

document.addEventListener('DOMContentLoaded', () => {
  const nameButton = document.querySelector('.handle-name[data-copy-discord]');
  const notice = document.getElementById('discord-copy-status');
  if (!nameButton || !notice) return;

  let noticeTimeout;
  let copyAttempt = 0;
  let pulse;
  let activeButton;
  for (const button of document.querySelectorAll('button[data-copy-discord]')) {
    button.addEventListener('click', async () => {
      const attempt = ++copyAttempt;
      clearTimeout(noticeTimeout);
      activeButton?.removeAttribute('data-copy-result');
      notice.textContent = '';
      let copied = false;
      const username = nameButton.dataset.copyDiscord;

      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(username);
          copied = true;
        } else {
          const field = document.createElement('textarea');
          field.value = username;
          field.readOnly = true;
          field.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
          document.body.append(field);
          try {
            field.select();
            copied = document.execCommand('copy');
          } finally {
            field.remove();
            button.focus({ preventScroll: true });
          }
        }
      } catch {
        // The confirmation depends on the browser granting clipboard access.
      }

      if (attempt !== copyAttempt) return;
      if (copied && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        pulse?.cancel();
        pulse = button.animate(
          [{ scale: 1 }, { scale: .97, offset: .22 }, { scale: 1.04, offset: .55 }, { scale: 1 }],
          { duration: 380, easing: 'ease-out' }
        );
      }
      notice.textContent = copied ? 'Usuario copiado' : 'No se pudo copiar';
      button.dataset.copyResult = copied ? 'success' : 'failure';
      activeButton = button;
      noticeTimeout = setTimeout(() => button.removeAttribute('data-copy-result'), 800);
    });
  }
});

document.addEventListener('DOMContentLoaded', () => {
  const STATUS_API = 'https://apifracapi.koyeb.app/';
  const card = document.getElementById('discord-handle-global');
  if (!card) return;

  const avatar = card.querySelector('.handle-avatar');
  const name = card.querySelector('.handle-name-text');
  const activity = card.querySelector('.handle-activity');
  const status = card.querySelector('.handle-status');
  const album = card.querySelector('.handle-album-art');
  const cover = card.querySelector('.track-cover');
  const halo = cover.querySelector('.track-halo');
  const clearCover = followPointer(cover, (x, y) => {
    cover.style.setProperty('--tilt-x', (0.5 - y) * 13 + 'deg');
    cover.style.setProperty('--tilt-y', (x - 0.5) * 13 + 'deg');
    cover.style.setProperty('--shine-x', x * 100 + '%');
    cover.style.setProperty('--shine-y', y * 100 + '%');
  });
  const fallbackAlbum = 'assets/spotify.png';
  const refreshMs = 10000;
  let loading = false;

  const avatarWrap = avatar?.closest('.handle-avatar-wrap');
  // Discord's public presence payload supplies the actual profile decoration.
  const avatarDecoration = document.createElement('img');
  avatarDecoration.className = 'handle-avatar-decoration';
  avatarDecoration.alt = '';
  avatarDecoration.hidden = true;
  avatarDecoration.setAttribute('aria-hidden', 'true');
  avatarWrap?.append(avatarDecoration);
  const cardDecoration = document.createElement('img');
  cardDecoration.className = 'handle-card-decoration';
  cardDecoration.alt = '';
  cardDecoration.hidden = true;
  cardDecoration.setAttribute('aria-hidden', 'true');
  card.prepend(cardDecoration);

  function updateDecorationImage(image, url) {
    if (image.dataset.source === url) return;
    image.dataset.source = url;
    image.hidden = true;
    if (!url) { image.removeAttribute('src'); return; }
    image.onload = () => { if (image.dataset.source === url) image.hidden = false; };
    image.onerror = () => { if (image.dataset.source === url) image.hidden = true; };
    image.src = url;
  }
  function updateDiscordDecoration(data, user) {
    const preset = user.avatar_decoration_data?.asset;
    const candidate = data.discord_decoration || user.avatar_decoration_url ||
      (preset ? `https://cdn.discordapp.com/avatar-decoration-presets/${preset}.png` : '');
    let url = '';
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:' && parsed.hostname === 'cdn.discordapp.com' &&
          /^\/avatar-decoration-presets\/[a-zA-Z0-9_]+\.(?:png|webp|gif)$/.test(parsed.pathname)) url = parsed.href;
    } catch (e) {}
    updateDecorationImage(avatarDecoration, url);
  }
  function updateDiscordNameplate(user) {
    if (!Object.hasOwn(user, 'collectibles')) return;
    const asset = user.collectibles?.nameplate?.asset;
    const valid = typeof asset === 'string' && /^nameplates\/(?:[a-zA-Z0-9_-]+\/)+$/.test(asset);
    // Nameplates have a separate asset, and must never reuse the avatar decoration.
    updateDecorationImage(cardDecoration, valid
      ? `https://cdn.discordapp.com/assets/collectibles/${asset}static.png` : '');
  }
  let checkingNameplate = false;
  async function refreshNameplate(id) {
    if (checkingNameplate || !/^\d{17,20}$/.test(id || '')) return;
    checkingNameplate = true;
    try {
      const response = await fetch(`https://api.lanyard.rest/v1/users/${id}`, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
      if (!response.ok) return;
      const result = await response.json();
      const profile = result?.data?.discord_user;
      if (profile?.id === id) updateDiscordNameplate(profile);
    } catch (e) { /* Network failure leaves the last real plate, never a fake. */ }
    finally { checkingNameplate = false; }
  }
  function showRealAvatar(url) {
    if (!avatar || !url || avatar.dataset.source === url) return;
    avatarWrap?.classList.add('presence-avatar-pending');
    avatar.dataset.source = url;
    avatar.onload = () => avatarWrap?.classList.remove('presence-avatar-pending');
    avatar.onerror = () => {
      avatarWrap?.classList.add('presence-avatar-pending');
      avatar.removeAttribute('data-source');
      avatar.removeAttribute('src');
    };
    avatar.src = url;
  }
  // Reuse the displayed bitmap as the glow. No cross-origin canvas or colour API.
  album.onload = () => { halo.src = album.currentSrc; };

  function trackLink(spotify, rich) {
    for (const value of [spotify.track_id, spotify.track_url, spotify.url,
      spotify.external_urls?.spotify, rich?.spotify_track_url, rich?.sync_id, rich?.syncId]) {
      if (typeof value !== 'string') continue;
      const match = /^(?:spotify:track:|https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?track\/)?([a-zA-Z0-9]{22})(?:[?#].*)?$/.exec(value.trim());
      if (match) return 'https://open.spotify.com/track/' + match[1];
    }
    return '';
  }

  function activityRow(kind, text) {
    const row = document.createElement('span');
    row.className = 'presence-' + kind;
    row.title = text;
    row.textContent = text;
    return row;
  }

  let previousRows = '';
  let presenceWidthFrame = 0;
  const widthCanvas = document.createElement('canvas');
  const widthContext = widthCanvas.getContext('2d');

  function measuredTextWidth(element, text, includeGamepad = false) {
    if (!element || !text || !widthContext) return 0;
    const style = getComputedStyle(element);
    widthContext.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const content = widthContext.measureText(text).width;
    const letterSpacing = Number.parseFloat(style.letterSpacing) || 0;
    const glyphs = Array.from(text).length;
    let extra = Math.max(0, glyphs - 1) * letterSpacing;
    if (includeGamepad) {
      const icon = element.querySelector('.gamepad');
      if (icon) {
        const iconStyle = getComputedStyle(icon);
        extra += icon.getBoundingClientRect().width + (Number.parseFloat(iconStyle.marginRight) || 0);
      }
    }
    return content + extra;
  }

  function schedulePresenceCardWidth() {
    if (presenceWidthFrame) return;
    presenceWidthFrame = requestAnimationFrame(() => {
      presenceWidthFrame = 0;
      let widestLine = measuredTextWidth(name, name?.textContent?.trim() || '');
      for (const line of activity.querySelectorAll(':scope > span')) {
        const text = line.textContent.trim();
        widestLine = Math.max(widestLine, measuredTextWidth(line, text, line.classList.contains('presence-game')));
      }

      const cardStyle = getComputedStyle(card);
      const px = value => Number.parseFloat(value) || 0;
      const padding = px(cardStyle.paddingLeft) + px(cardStyle.paddingRight) +
        px(cardStyle.borderLeftWidth) + px(cardStyle.borderRightWidth);
      const avatarWidth = avatarWrap.offsetWidth + px(getComputedStyle(avatarWrap.parentElement).columnGap);
      // Use layout widths so the cover's scale animation cannot shift the target.
      const coverWidth = cover.offsetWidth ? cover.offsetWidth + px(cardStyle.columnGap) : 0;
      const width = Math.ceil(padding + avatarWidth + widestLine + coverWidth);
      if (Math.abs((Number.parseFloat(card.style.getPropertyValue('--presence-card-width')) || 0) - width) > .5) {
        card.style.setProperty('--presence-card-width', `${width}px`);
      }
    });
  }

  window.addEventListener('resize', schedulePresenceCardWidth, { passive: true });
  if (document.fonts) {
    document.fonts.ready.then(schedulePresenceCardWidth).catch(() => {});
    document.fonts.addEventListener?.('loadingdone', schedulePresenceCardWidth);
  }

  function setImage(image, url, fallback) {
    if (!image || !url || image.dataset.source === url) return;
    image.dataset.source = url;
    image.onerror = () => {
      image.onerror = null;
      image.src = fallback;
    };
    image.src = url;
  }

  function renderPresence(data) {
    const user = data.discord_user || {};
    const avatarUrl = user.avatar_url || (user.id && user.avatar
      ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${String(user.avatar).startsWith('a_') ? 'gif' : 'png'}?size=128`
      : '');
    const displayName = user.global_name || user.username;
    if (typeof displayName !== 'string' || !displayName.trim()) return;
    if (name && name.textContent !== displayName) name.textContent = displayName;
    if (avatarUrl) showRealAvatar(avatarUrl);
    updateDiscordDecoration(data, user);
    updateDiscordNameplate(user);
    if (!Object.hasOwn(user, 'collectibles')) refreshNameplate(user.id);

    const resolved = resolveStatusFromDesktop(data, data) || 'offline';
    if (status) {
      status.classList.remove('online', 'idle', 'dnd', 'offline');
      status.classList.add(resolved);
    }

    const activities = filterIgnoredActivities(data.activities);
    const isSpotify = item => String(item.name || '').trim().toLowerCase() === 'spotify';
    const game = activities.find(item => (item.type === 0 || item.type === '0') &&
      !isSpotify(item) && !isPlaceholderActivity(item.name));
    const rich = activities.find(isSpotify);
    const listening = isListeningToSpotify(data);
    const spotify = data.spotify || {};
    const title = String(spotify.song || rich?.details || '').trim();
    const song = listening && !isPlaceholderActivity(title) ? title : '';
    const artists = spotify.artist || spotify.artists || rich?.state || '';
    const artist = song && (Array.isArray(artists)
      ? artists.map(a => a?.name || a).filter(a => typeof a === 'string').join(', ')
      : String(artists).trim().replace(/\s*;\s*/g, ', '));
    const gameName = game ? String(game.name).trim() : '';
    const key = JSON.stringify([gameName, song, artist]);
    if (key !== previousRows) {
      previousRows = key;
      if (_offlineTickerId) stopOfflineTicker(activity);
      const rows = [];
      if (song) rows.push(activityRow('song', song));
      if (artist) rows.push(activityRow('artist', artist));
      if (gameName) {
        const row = activityRow('game', gameName);
        row.insertAdjacentHTML('afterbegin', `
          <svg class="gamepad" viewBox="0 0 24 18" role="img" aria-label="Jugando a" focusable="false"
               fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M7.2 2.7h9.6c3 0 4 2.1 4.7 5.2l1 5a2.3 2.3 0 0 1-3.9 2.1l-2.9-3H8.3l-2.9 3a2.3 2.3 0 0 1-3.9-2.1l1-5C3.2 4.8 4.2 2.7 7.2 2.7Z"/>
            <path d="M5.2 7.5h4.2M7.3 5.4v4.2"/>
            <circle cx="15.3" cy="8.6" r="1.15"/>
            <circle cx="18.1" cy="6.1" r="1.15"/>
          </svg>`.trim());
        rows.push(row);
      }
      activity.replaceChildren(...rows);
      if (rows.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        activity.getAnimations().forEach(animation => animation.cancel());
        activity.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 230, easing: 'ease-out' });
      }
      card.classList.toggle('is-idle', !rows.length);
    }

    const artUrl = song && (spotify.album_art_url || rich?.image_url);
    if (artUrl) {
      const href = trackLink(spotify, rich);
      const label = [song, artist].filter(Boolean).join(' · ');
      if (href) {
        cover.href = href;
        cover.setAttribute('aria-label', 'Abrir en Spotify' + (label ? ' · ' + label : ''));
      } else {
        cover.removeAttribute('href');
        cover.removeAttribute('aria-label');
      }
      album.alt = href ? '' : (label ? 'Portada de ' + label : 'Portada en Spotify');
      const artChanged = album.dataset.source !== artUrl;
      setImage(album, artUrl, fallbackAlbum);
      if (artChanged && !cover.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        cover.getAnimations().forEach(animation => animation.cancel());
        cover.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
      }
      album.style.display = '';
    } else {
      clearCover();
      cover.removeAttribute('href');
      cover.removeAttribute('aria-label');
      album.removeAttribute('data-source');
      album.removeAttribute('src');
      halo.removeAttribute('src');
    }
    cover.hidden = !artUrl;
    setHandleMusicState(Boolean(artUrl));
    card.classList.toggle('has-game', Boolean(gameName));
    card.classList.toggle('has-song', Boolean(song));
    schedulePresenceCardWidth();

    _discordHasEverLoaded = true;
    try { hideDiscordLoading(); } catch (e) {}
    if (card.classList.contains('presence-pending')) {
      card.classList.remove('presence-pending');
      card.classList.add('presence-revealed');
      card.removeAttribute('inert');
      card.setAttribute('aria-busy', 'false');
    }
  }

  async function refreshPresence() {
    if (loading || document.hidden) return;
    loading = true;
    try {
      const response = await fetch(STATUS_API, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Presence API: ${response.status}`);
      const json = await response.json();
      const data = normalizePresencePayload(json?.data || json);
      if (data) renderPresence(data);
    } catch (error) {
      console.warn('No se pudo actualizar Discord:', error);
    } finally {
      loading = false;
    }
  }

  refreshPresence();
  window.setInterval(refreshPresence, refreshMs);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshPresence();
  });
});
const VISITOR_COUNT_WINDOW_MS = 5 * 60 * 1000;
const VISITOR_COUNT_STORAGE_KEY = 'paginaLastVisitCountedAt';

function _readLastVisitTimestamp() {
  return 0;
}

async function cargarVisitasReales() {
  const contadorElemento = document.getElementById('visitor-count');
  if (!contadorElemento) return;

  try {
    const respuesta = await fetch('/api/contador');

    if (!respuesta.ok) {
      throw new Error(`Falló la petición del contador (HTTP ${respuesta.status})`);
    }

    const datos = await respuesta.json();
    const totalValue = datos.total == null ? NaN : Number(datos.total);

    if (!Number.isSafeInteger(totalValue) || totalValue < 0) {
      throw new Error('Total de visitas no válido');
    }
    contadorElemento.textContent = totalValue.toLocaleString('es-ES');
  } catch (error) {
    console.error('Error cargando visitas:', error);
    contadorElemento.textContent = 'Error';
  } finally {
    contadorElemento.parentElement.dataset.ready = 'true';
  }
}

window.addEventListener('load', cargarVisitasReales);

(function() {
    function restoreSimpleName() {
        const nameEl = document.getElementById('profile-name');
        if (nameEl) {
          nameEl.textContent = "Frac on top";
        }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        restoreSimpleName();
      });
    } else {
        restoreSimpleName();
    }
})();
