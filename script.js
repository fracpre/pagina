let hasUserInteracted = false;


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



function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\r?\n/g, ' ');
}

function _svgMusicNote() {
  return '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>';
}

function _svgController() {
  return '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<path fill="currentColor" d="M7 8h10a4 4 0 0 1 4 4v4a2 2 0 0 1-3.55 1.28L15.5 15h-7l-1.95 2.28A2 2 0 0 1 3 16v-4a4 4 0 0 1 4-4Zm1 4H6v2h2v2h2v-2h2v-2h-2v-2H8v2Zm10 0h-2v2h2v-2Zm-2 3h-2v2h2v-2Z"/>' +
    '</svg>';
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

function isPlaceholderActivity(text) {
  const t = String(text || '').trim().toLowerCase();
  if (!t) return true;
  return t === 'nada por ahora' || t === 'sin actividad' || t === 'none';
}

function cleanSpotifySongDisplay(text) {
  return String(text || '')
    .replace(/^escuchando\s*[:\-–—]?\s*/i, '')
    .replace(/^listening\s+to\s*[:\-–—]?\s*/i, '')
    .replace(/Spotify\s*[-–—:\s]*/ig, '')
    .trim();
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

function pickBestNonSpotifyActivity(activities) {
  const list = Array.isArray(activities) ? activities : [];
  const visible = filterIgnoredActivities(list).filter(a => a && a.type !== 4);
  const nonSpotify = visible.filter(a => String(a.name || '').toLowerCase() !== 'spotify');
  return (
    nonSpotify.find(a => a.type === 0 && a.name) ||
    nonSpotify.find(a => a.name) ||
    null
  );
}


function renderActivity(activityText, spotifySong, spotifyArtist) {
  const act = (activityText || '').toString().trim();
  const spotifyRaw = spotifySong ? spotifySong.toString() : '';
  const spotifyClean = spotifyRaw.replace(/Spotify\s*[-–—:\s]*/ig, '').trim();
  const hasSong = spotifyClean.length > 0;

  const artistRaw = (spotifyArtist || '').toString();
  const artistClean = artistRaw
    .replace(/Spotify\s*[-–—:\s]*/ig, '')
    .replace(/\s*;\s*/g, ', ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  const hasArtist = artistClean.length > 0;

  function truncateWithDots(str, maxChars) {
    const s = String(str || '');
    const n = Math.max(0, Number(maxChars) || 0);
    if (!n) return '';
    return s.length > n ? (s.slice(0, n) + '...') : s;
  }
  const activityShort = truncateWithDots(act, 16);
  const safeAct = activityShort.length > 0 ? escapeHtml(activityShort) : '';
  const activityLine = safeAct
    ? ('<span class="handle-activity-line">' +
        '<span class="activity-controller">' + _svgController() + '</span>' +
        '<span class="handle-activity-title">' + safeAct + '</span>' +
      '</span>')
    : '';

  if (hasSong) {
    const noteHtml = '<span class="global-name-note">' + _svgMusicNote() + '</span>';
    const songShort = truncateWithDots(spotifyClean, 18);
    const artistShort = truncateWithDots(artistClean, 9);
    const combinedText = hasArtist
      ? `${songShort} | ${artistShort}`
      : `${songShort}`;
    const right = '<span class="handle-spotify">' + noteHtml + '<span class="handle-spotify-title">' + escapeHtml(combinedText) + '</span></span>';

    
    if (activityLine) {
      return (
        '<div class="handle-activity-top is-spotify">' + right + '</div>' +
        '<div class="handle-activity-bottom is-activity">' + activityLine + '</div>'
      );
    }

    
    return '<div class="handle-activity-top only is-spotify">' + right + '</div>';
  }

  if (activityLine) return '<div class="handle-activity-top only is-activity">' + activityLine + '</div>';
  return '';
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
  const obj = (raw && typeof raw === 'object') ? raw : {};

  
  if (obj.discord_user || obj.activities || obj.spotify) {
    
    try {
      if (obj.discord_user && !obj.discord_user.avatar_url && obj.avatar_url) {
        obj.discord_user.avatar_url = obj.avatar_url;
      }
    } catch (e) {}
    
    if (!obj.last_seen_timestamp && obj.last_seen) {
      const ms = Date.parse(obj.last_seen);
      if (!Number.isNaN(ms)) obj.last_seen_timestamp = ms;
    }

    
    try {
      if (!obj.activities && Array.isArray(obj.discord_activities)) {
        obj.activities = obj.discord_activities;
      }
    } catch (e) {}

    return obj;
  }

  
  const discordId = obj.discord_id || obj.id || obj.user_id;
  const username = obj.username || obj.discord_username;
  const globalName = obj.discord_global_name || obj.global_name || obj.display_name;
  const avatarUrl = obj.avatar_url || obj.discord_avatar || obj.avatar;
  const decorationUrl = obj.discord_decoration || obj.avatar_decoration_url;
  const discordStatus = (obj.discord_status || obj.status || '').toString().toLowerCase();

  const activityText = obj.activity || obj.song || '';
  let activityClean = cleanActivityLabel(activityText);
  if (isPlaceholderActivity(activityClean)) activityClean = '';
  const artUrl = obj.song_art_url || obj.activity_art_url || obj.art_url || null;

  
  
  let listeningToSpotify = undefined;
  try {
    if (typeof obj.listening_to_spotify === 'boolean') listeningToSpotify = obj.listening_to_spotify;
    else if (typeof obj.listeningToSpotify === 'boolean') listeningToSpotify = obj.listeningToSpotify;
  } catch (e) {}
  if (typeof listeningToSpotify !== 'boolean') {
    const hasSongText = !!String(obj.song || obj.spotify_song || '').trim();
    const hasArt = !!String(artUrl || '').trim();
    listeningToSpotify = hasSongText || hasArt;
  }

  
  const activities = activityClean
    ? [{ type: 0, name: activityClean }]
    : [];

  
  const discordActivities = Array.isArray(obj.discord_activities) ? obj.discord_activities : null;

  
  const out = {
    discord_status: discordStatus,
    status: discordStatus,
    discord_user: {
      id: discordId,
      username: username,
      global_name: globalName,
      avatar_url: avatarUrl,
      avatar_decoration_url: decorationUrl
    },
    activities: discordActivities || activities,
    
    spotify: (listeningToSpotify && artUrl) ? { album_art_url: artUrl } : null,
    listening_to_spotify: !!listeningToSpotify
  };

  
  if (obj.last_seen) {
    const ms = Date.parse(obj.last_seen);
    if (!Number.isNaN(ms)) out.last_seen_timestamp = ms;
  }

  return out;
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
  
  
  if (backgroundElem.tagName === 'VIDEO') {
    if (!window.__bgSequenceManaged) {
      backgroundElem.muted = true;
      // don't forcibly pause here — startup sequencing may set up playback later
    }
    try { ensureBackgroundVideoUnpausable(backgroundElem); } catch (e) {}
  } else {
    
    backgroundElem.style.display = 'none';
  }
}

function ensureBackgroundVideoUnpausable(videoEl) {
  try {
    if (!videoEl || videoEl.tagName !== 'VIDEO') return;
    if (videoEl.dataset && videoEl.dataset.unpausableBound === '1') return;
    try { if (videoEl.dataset) videoEl.dataset.unpausableBound = '1'; } catch (e) {}

    
    try { videoEl.controls = false; } catch (e) {}
    try { videoEl.disablePictureInPicture = true; } catch (e) {}
    try { videoEl.setAttribute('controlsList', 'nodownload noplaybackrate noremoteplayback'); } catch (e) {}
    try { videoEl.setAttribute('playsinline', ''); } catch (e) {}
    try { videoEl.loop = true; } catch (e) {}
    try { videoEl.preload = 'auto'; } catch (e) {}

    const tryResume = () => {
      try {
        // if page hidden, or caller requested suspension, don't auto-resume
        try {
          if (document.hidden) return;
          if (videoEl.dataset && videoEl.dataset.suspendAutoResume === '1') return;
          if (typeof window !== 'undefined' && window.__suspendBgAutoResume === true) return;
        } catch (e) {}
        if (videoEl.paused && !videoEl.error && !videoEl.dataset.special) videoEl.play().catch(() => {});
      } catch (e) {}
    };

    
    videoEl.addEventListener('pause', tryResume, { passive: true });
    videoEl.addEventListener('ended', tryResume, { passive: true });
    videoEl.addEventListener('emptied', tryResume, { passive: true });

    
    document.addEventListener('visibilitychange', () => {
      try { if (!document.hidden) tryResume(); } catch (e) {}
    }, { passive: true });

    
    setTimeout(tryResume, 60);
    setTimeout(tryResume, 350);
  } catch (e) {}
}

document.addEventListener('DOMContentLoaded', () => {
  const startScreen = document.getElementById('start-screen');
  const startText = document.getElementById('start-text');
  
  const profileBio = document.getElementById('profile-bio');
  const visitorCount = document.getElementById('visitor-count');
  const backgroundMusic = document.getElementById('background-music');
  const homeButton = document.getElementById('home-theme');
  const bgCycleButton = document.getElementById('bg-cycle-button');
  const resultsButtonContainer = document.getElementById('results-button-container');
  const resultsButton = document.getElementById('results-theme');
  const transparencySlider = document.getElementById('transparency-slider');
  const backgroundVideo = document.getElementById('background');
  const flowerVideo = document.getElementById('rapunzel-background');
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

  // Background debug instrumentation (enable by setting window.__bgDebug = true before load)
  try {
    if (typeof window !== 'undefined') {
      try {
        window.enableBgDebug = function() { try { window.__bgDebug = true; console.log('[BGDBG] set __bgDebug=true; reload to activate'); } catch(e){} };
        window.disableBgDebug = function() { try { window.__bgDebug = false; console.log('[BGDBG] set __bgDebug=false'); } catch(e){} };
      } catch (e) {}
    }
    if (window.__bgDebug && backgroundVideo) {
      const dbg = (ev) => {
        try {
          console.log('[BGDBG]', ev.type, { time: new Date().toISOString(), src: backgroundVideo.currentSrc || backgroundVideo.src, currentTime: backgroundVideo.currentTime, paused: backgroundVideo.paused });
          if (ev.type === 'error') console.log('[BGDBG] videoError', backgroundVideo.error);
        } catch (e) {}
      };
      ['play','playing','pause','waiting','stalled','timeupdate','ended','error','loadeddata','canplay'].forEach(name => {
        try { backgroundVideo.addEventListener(name, dbg); } catch (e) {}
      });
      console.log('[BGDBG] instrumentation installed');
    }
  } catch (e) {}

  const BG_MIN = 1;
  const BG_MAX = 12;
  const BG_LAST_KEY = '__bgVideoLastIndex';
  const BG_BAG_KEY = '__bgVideoBag';

  function clampBackgroundIndex(n) {
    const value = parseInt(n, 10);
    if (!Number.isFinite(value)) return null;
    return Math.max(BG_MIN, Math.min(BG_MAX, value));
  }

  function buildBackgroundSrc(index) {
    return 'assets/background' + index + '.mp4';
  }

  function shuffleBackgroundBag(bag) {
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = bag[i];
      bag[i] = bag[j];
      bag[j] = tmp;
    }
    return bag;
  }

  function buildAllBackgroundIndices() {
    const indices = [];
    for (let i = BG_MIN; i <= BG_MAX; i++) indices.push(i);
    return indices;
  }

  function loadBackgroundBag() {
    try {
      const raw = sessionStorage.getItem(BG_BAG_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return null;
      const filtered = parsed
        .map(value => clampBackgroundIndex(value))
        .filter(value => typeof value === 'number');
      return filtered.length ? filtered : null;
    } catch (e) {
      return null;
    }
  }

  function saveBackgroundBag(bag) {
    try { sessionStorage.setItem(BG_BAG_KEY, JSON.stringify(bag || [])); } catch (e) {}
  }

  function getLastBackgroundIndex() {
    try { return clampBackgroundIndex(sessionStorage.getItem(BG_LAST_KEY)); } catch (e) { return null; }
  }

  function setLastBackgroundIndex(index) {
    try { sessionStorage.setItem(BG_LAST_KEY, String(index)); } catch (e) {}
  }

  function updateBgIndexDisplay() {
    try {
      const display = document.getElementById('bg-index-display');
      if (!display || !backgroundVideo) return;
      const bgIndex = backgroundVideo.dataset.bgIndex || getLastBackgroundIndex();
      if (bgIndex) display.textContent = String(bgIndex);
    } catch (e) {}
  }

  function refillBackgroundBagAvoidingRepeat(lastIndex) {
    const bag = shuffleBackgroundBag(buildAllBackgroundIndices());
    if (typeof lastIndex === 'number' && bag.length > 1 && bag[0] === lastIndex) {
      const swapIndex = 1 + Math.floor(Math.random() * (bag.length - 1));
      const tmp = bag[0];
      bag[0] = bag[swapIndex];
      bag[swapIndex] = tmp;
    }
    return bag;
  }

  function pickNextBackgroundSrc() {
    try {
      let bag = loadBackgroundBag();
      const lastIndex = getLastBackgroundIndex();
      if (!bag || !bag.length) {
        bag = refillBackgroundBagAvoidingRepeat(lastIndex);
      }

      let chosenIndex = null;
      while (bag.length) {
        const candidate = clampBackgroundIndex(bag.shift());
        if (typeof candidate === 'number' && candidate !== lastIndex) {
          chosenIndex = candidate;
          break;
        }
      }

      if (chosenIndex === null) {
        const remaining = buildAllBackgroundIndices().filter(index => index !== lastIndex);
        chosenIndex = remaining.length ? remaining[Math.floor(Math.random() * remaining.length)] : (lastIndex || BG_MIN);
      }

      saveBackgroundBag(bag);
      setLastBackgroundIndex(chosenIndex);
      return buildBackgroundSrc(chosenIndex);
    } catch (e) {
      const fallbackIndex = Math.floor(Math.random() * (BG_MAX - BG_MIN + 1)) + BG_MIN;
      try { setLastBackgroundIndex(fallbackIndex); } catch (err) {}
      return buildBackgroundSrc(fallbackIndex);
    }
  }

  const controlsBar = document.querySelector('.controls');

  
  const cursor = document.querySelector('.custom-cursor');
  const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;

  const profileName = document.getElementById('profile-name');
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = 16;
  sampleCanvas.height = 9;
  const sampleContext = sampleCanvas.getContext('2d', { willReadFrequently: true });
  const sceneHistory = [];
  let lastSample = -Infinity;
  let previousTint = null, sampledVideo = null;

  function updateSceneTint() {
    const video = flowerVideo.dataset.foreground === '1' ? flowerVideo : backgroundVideo;
    if (!sampleContext || document.hidden || video.paused || video.readyState < 2) return;
    if (sampledVideo !== video) { sampledVideo = video; sceneHistory.length = 0; }
    const now = performance.now();
    if (now - lastSample < 600) return;
    lastSample = now;

    let pixels;
    try {
      sampleContext.drawImage(video, 0, 0, 16, 9);
      pixels = sampleContext.getImageData(0, 0, 16, 9).data;
    } catch { return; }

    const sums = [0, 0, 0];
    let weight = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      const light = 0.213 * r + 0.715 * g + 0.072 * b;
      if (light < 18 || light > 237) continue;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      const w = 0.5 + 3 * (chroma / 100) ** 2;
      sums[0] += r * w;
      sums[1] += g * w;
      sums[2] += b * w;
      weight += w;
    }
    if (weight < 14) return;
    sceneHistory.push(sums.map(sum => sum / weight));
    if (sceneHistory.length < 3) return;
    if (sceneHistory.length > 3) sceneHistory.shift();
    const tint = sums.map((_, channel) => {
      const [a, b, c] = sceneHistory.map(sample => sample[channel]);
      const median = a + b + c - Math.max(a, b, c) - Math.min(a, b, c);
      return Math.round(115 + median * 0.55);
    });
    if (previousTint && tint.every((v, i) => Math.abs(v - previousTint[i]) < 5)) return;
    profileName.style.setProperty('--scene-tint', 'rgb(' + tint.join(' ') + ')');
    previousTint = tint;
  }
  backgroundVideo.addEventListener('timeupdate', updateSceneTint);
  flowerVideo.addEventListener('timeupdate', updateSceneTint);
  backgroundVideo.addEventListener('loadstart', () => { sceneHistory.length = 0; });


  
  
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

  
  try {
    const existingActivityEls = document.querySelectorAll('.handle-activity');
    existingActivityEls.forEach(el => {
      try {
        
        el.querySelectorAll('.handle-spotify-img').forEach(n=>n.remove());
      } catch(e){}
      try {
        
        const txt = (el.textContent || '').toString();
        const cleaned = txt.replace(/Spotify\s*[-–—:\s]*/ig, '').trim();
        if (cleaned !== txt) el.textContent = cleaned;
      } catch (e) {}
    });
  } catch (e) {}

  
  try {
    const sanitize = (el) => {
      if (!el) return;
      try { el.querySelectorAll('.handle-spotify-img').forEach(n=>n.remove()); } catch(e){}
      try {
        const txt = (el.textContent || '').toString();
        const cleaned = txt.replace(/Spotify\s*[-–—:\s]*/ig, '').trim();
        if (cleaned !== txt) el.textContent = cleaned;
      } catch(e){}
    };
    
    const pending = new Set();
    let pendingTimer = null;
    const scheduleProcess = () => {
      if (pendingTimer) return;
      pendingTimer = setTimeout(() => {
        try {
          pending.forEach(el => { try { sanitize(el); } catch(e){} });
        } catch(e) {}
        pending.clear();
        pendingTimer = null;
      }, 80);
    };

    const mo = new MutationObserver(muts => {
      try {
        
        if (!muts || muts.length > 200) {
          
          document.querySelectorAll && document.querySelectorAll('.handle-activity').forEach(el => pending.add(el));
          scheduleProcess();
          return;
        }

        for (const m of muts) {
          if (m.type === 'characterData') {
            const parent = m.target && m.target.parentElement;
            if (parent && parent.classList && parent.classList.contains('handle-activity')) pending.add(parent);
          }
          if (m.addedNodes && m.addedNodes.length) {
            m.addedNodes.forEach(n => {
              if (!n) return;
              if (n.nodeType === Node.ELEMENT_NODE) {
                if (n.classList && n.classList.contains('handle-activity')) pending.add(n);
                try {
                  n.querySelectorAll && n.querySelectorAll('.handle-activity').forEach(a=>pending.add(a));
                } catch(e){}
              }
            });
          }
        }
        if (pending.size) scheduleProcess();
      } catch(e) { }
    });

    
    const observeRoot = document.querySelector('.discord-handle') || document.querySelector('.social-icon-container[aria-label="Discord"]');
    if (observeRoot) mo.observe(observeRoot, { childList: true, subtree: true, characterData: true });
  } catch(e) {}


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




  let currentAudio = backgroundMusic;
  const notice = document.getElementById('media-notice');
  let noticeTimer;
  function showMediaNotice(message) {
    if (notice.classList.contains('visible') && notice.textContent === message) return;
    clearTimeout(noticeTimer);
    notice.textContent = message;
    notice.classList.add('visible');
    noticeTimer = setTimeout(() => notice.classList.remove('visible'), 3200);
  }

  function hasSoftwareRenderer() {
    let gl;
    try {
      gl = document.createElement('canvas').getContext('webgl', { antialias: false });
      const info = gl?.getExtension('WEBGL_debug_renderer_info');
      if (!info) return false;
      const renderer = gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
      return /swiftshader|llvmpipe|softpipe|swrast|microsoft basic render driver|software rasterizer/i.test(renderer);
    } catch {
      return false;
    } finally {
      try { gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
    }
  }
  if (hasSoftwareRenderer()) showMediaNotice('Renderizado por software');

  let fadeFrame = 0;
  let previousTime = 0;
  let reducedThisLoop = false;
  function stopVolumeFade() {
    cancelAnimationFrame(fadeFrame);
  }
  function fadeVolume(target, duration, announce = false) {
    stopVolumeFade();
    if (backgroundVideo.dataset.manualAudio || backgroundVideo.dataset.special) return;
    const start = backgroundVideo.volume;
    const started = performance.now();
    function step(now) {
      const t = Math.min(1, (now - started) / duration);
      backgroundVideo.volume = start + (target - start) * t * t * (3 - 2 * t);
      if (t < 1) fadeFrame = requestAnimationFrame(step);
      else if (announce && !backgroundVideo.muted && backgroundVideo.volume < start - 0.005) {
        showMediaNotice('Volumen reducido');
      }
    }
    fadeFrame = requestAnimationFrame(step);
  }
  document.addEventListener('profileopen', () => fadeVolume(0.22, 1800), { once: true });
  backgroundVideo.addEventListener('loadstart', () => {
    stopVolumeFade();
    previousTime = 0;
    reducedThisLoop = false;
  });
  backgroundVideo.addEventListener('timeupdate', () => {
    const time = backgroundVideo.currentTime;
    const wrapped = time < backgroundVideo.duration * 0.2 && previousTime > backgroundVideo.duration * 0.8;
    previousTime = time;
    if (!wrapped || reducedThisLoop || !backgroundVideo.loop || backgroundVideo.muted ||
        backgroundVideo.paused || backgroundVideo.volume <= 0.035) return;
    reducedThisLoop = true;
    fadeVolume(0.03, 1200, true);
  });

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


  
  
  
  (function setupProfileAuraFromBackground() {
    try {
      const profileBlockEl = document.getElementById('profile-block');
      if (!profileBlockEl) return;

      
      let auraEl = profileBlockEl.querySelector('.profile-aura');

      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 36;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      let lastPickedKey = null;
      let retryTimer = null;
      let retryCount = 0;
      let boundBg = null;
      let bgEventsBound = false;

      function clampByte(v) {
        return Math.max(0, Math.min(255, v | 0));
      }

      function rgbToHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h = 0, s = 0;
        const l = (max + min) / 2;
        const d = max - min;
        if (d !== 0) {
          s = d / (1 - Math.abs(2 * l - 1));
          switch (max) {
            case r: h = ((g - b) / d) % 6; break;
            case g: h = (b - r) / d + 2; break;
            default: h = (r - g) / d + 4; break;
          }
          h *= 60;
          if (h < 0) h += 360;
        }
        return { h, s, l };
      }

      function hslToRgb(h, s, l) {
        h = (h % 360 + 360) % 360;
        const c = (1 - Math.abs(2 * l - 1)) * s;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = l - c / 2;
        let rp = 0, gp = 0, bp = 0;
        if (h < 60)      { rp = c; gp = x; bp = 0; }
        else if (h < 120){ rp = x; gp = c; bp = 0; }
        else if (h < 180){ rp = 0; gp = c; bp = x; }
        else if (h < 240){ rp = 0; gp = x; bp = c; }
        else if (h < 300){ rp = x; gp = 0; bp = c; }
        else             { rp = c; gp = 0; bp = x; }
        return {
          r: (rp + m) * 255,
          g: (gp + m) * 255,
          b: (bp + m) * 255,
        };
      }

      function boostVibrance(rgb) {
        if (!rgb) return null;
        const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
        
        const s = Math.max(hsl.s, 0.35);
        const l = Math.min(0.78, Math.max(hsl.l, 0.28));
        return hslToRgb(hsl.h, s, l);
      }

      function applyAura(r, g, b) {
        profileBlockEl.style.setProperty('--aura-rgb', `${clampByte(r)}, ${clampByte(g)}, ${clampByte(b)}`);
      }

      function sampleElement(el) {
        if (!el) return null;
        const tag = el.tagName;
        if (tag === 'VIDEO') {
          if (el.readyState < 2) return null;
          
          if (!el.videoWidth || !el.videoHeight) return null;
        }
        if (tag === 'IMG') {
          if (!el.complete) return null;
          if (!el.naturalWidth || !el.naturalHeight) return null;
        }

        try {
          
          
          if (!auraEl) auraEl = profileBlockEl.querySelector('.profile-aura');

          const viewW = window.innerWidth || document.documentElement.clientWidth || 1;
          const viewH = window.innerHeight || document.documentElement.clientHeight || 1;

          let rect = null;
          try {
            rect = auraEl ? auraEl.getBoundingClientRect() : null;
          } catch (e) {
            rect = null;
          }

          const left = rect ? Math.max(0, rect.left) : 0;
          const top = rect ? Math.max(0, rect.top) : 0;
          const right = rect ? Math.min(viewW, rect.right) : viewW;
          const bottom = rect ? Math.min(viewH, rect.bottom) : Math.max(1, Math.floor(viewH * 0.35));

          if (tag === 'VIDEO') {
            const vw = el.videoWidth;
            const vh = el.videoHeight;

            const sx = Math.max(0, Math.floor((left / viewW) * vw));
            const sy = Math.max(0, Math.floor((top / viewH) * vh));
            const sw = Math.max(1, Math.floor(((right - left) / viewW) * vw));
            const sh = Math.max(1, Math.floor(((bottom - top) / viewH) * vh));

            ctx.drawImage(el, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
          } else {
            const iw = el.naturalWidth || canvas.width;
            const ih = el.naturalHeight || canvas.height;

            const sx = Math.max(0, Math.floor((left / viewW) * iw));
            const sy = Math.max(0, Math.floor((top / viewH) * ih));
            const sw = Math.max(1, Math.floor(((right - left) / viewW) * iw));
            const sh = Math.max(1, Math.floor(((bottom - top) / viewH) * ih));

            ctx.drawImage(el, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
          }
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = img.data;

          
          
          const pixelCount = (data.length / 4) | 0;
          const candidates = [];
          const maxTries = 80;
          const maxCandidates = 16;
          for (let t = 0; t < maxTries; t++) {
            const p = (Math.random() * pixelCount) | 0;
            const i = p * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const a = data[i + 3];
            if (a < 120) continue;

            const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            if (luma < 18 || luma > 245) continue;

            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const chroma = (max - min) / 255;
            if (chroma < 0.06) continue;

            candidates.push({ r, g, b });
            if (candidates.length >= maxCandidates) break;
          }

          if (candidates.length) {
            const pick = candidates[(Math.random() * candidates.length) | 0];
            return boostVibrance(pick);
          }

          
          let sumR = 0, sumG = 0, sumB = 0, sumW = 0;
          const step = 4 * 6;
          for (let i = 0; i < data.length; i += step) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const a = data[i + 3];
            if (a < 90) continue;
            const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const chroma = (max - min) / 255;
            const w = 0.35 + chroma * 2.2 + (luma / 255) * 0.55;
            sumR += r * w;
            sumG += g * w;
            sumB += b * w;
            sumW += w;
          }
          if (!sumW) return null;
          return boostVibrance({ r: sumR / sumW, g: sumG / sumW, b: sumB / sumW });
        } catch (e) {
          
          return null;
        }
      }

      function getBgKey(bgEl) {
        try {
          if (!bgEl) return '';
          return bgEl.currentSrc || bgEl.src || bgEl.getAttribute('src') || '';
        } catch (e) {
          return '';
        }
      }

      function stopRetry() {
        if (retryTimer) {
          try { clearTimeout(retryTimer); } catch (e) {}
          retryTimer = null;
        }
        retryCount = 0;
      }

      function scheduleRetrySoon() {
        
        if (retryTimer) return;
        retryTimer = setTimeout(() => {
          retryTimer = null;
          pickOnce();
        }, 180);
      }

      function pickOnce() {
        const bg = document.getElementById('background');
        if (!bg) return;

        
        const key = getBgKey(bg);
        
        if (lastPickedKey === '__picked__' && key) {
          lastPickedKey = key;
          stopRetry();
          return;
        }
        if (key && key === lastPickedKey) return;

        const picked = sampleElement(bg);
        if (!picked) {
          
          if (retryCount < 40) {
            retryCount++;
            scheduleRetrySoon();
          }
          return;
        }

        lastPickedKey = key || '__picked__';
        applyAura(picked.r, picked.g, picked.b);
        stopRetry();
      }

      

      
      function attachVideoOneShot(videoEl) {
        try {
          if (!videoEl || videoEl.tagName !== 'VIDEO') return;
          if (typeof videoEl.requestVideoFrameCallback !== 'function') return;
          try { videoEl.requestVideoFrameCallback(() => pickOnce()); } catch (e) {}
        } catch (e) {}
      }

      function bindToBackgroundElement(bgEl) {
        try {
          if (!bgEl || bgEl === boundBg) return;
          boundBg = bgEl;
          bgEventsBound = false;

          
          if (bgEl.tagName === 'VIDEO') {
            try { ensureBackgroundVideoUnpausable(bgEl); } catch (e) {}
            if (!bgEventsBound) {
              bgEventsBound = true;
              bgEl.addEventListener('loadeddata', pickOnce, { passive: true });
              bgEl.addEventListener('canplay', pickOnce, { passive: true });
              bgEl.addEventListener('play', pickOnce, { passive: true });
            }
            attachVideoOneShot(bgEl);
          } else {
            
            try { bgEl.addEventListener('load', pickOnce, { passive: true }); } catch (e) {}
          }

          
          setTimeout(pickOnce, 30);
          setTimeout(pickOnce, 220);
        } catch (e) {}
      }

      
      try {
        const bg = document.getElementById('background');
        if (bg) {
          const mo = new MutationObserver(() => {
            lastPickedKey = null;
            stopRetry();
            try { bindToBackgroundElement(document.getElementById('background')); } catch (e) {}
            setTimeout(pickOnce, 60);
          });
          mo.observe(bg, { attributes: true, attributeFilter: ['src'] });
          try { bindToBackgroundElement(bg); } catch (e) {}
        }
      } catch (e) {}

      
      try {
        const mo2 = new MutationObserver(() => {
          try { bindToBackgroundElement(document.getElementById('background')); } catch (e) {}
        });
        mo2.observe(document.body, { childList: true, subtree: true });
      } catch (e) {}

      
      applyAura(255, 102, 255);
      pickOnce();
    } catch (e) {}
  })();


    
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
  const backgroundOverlay = document.getElementById('bg-transition-overlay');
  let specialRun = null;
  let cycleAnimation;
  function getCurrentBackgroundSrc() {
    return backgroundVideo.src || buildBackgroundSrc(BG_MIN);
  }

  function cycleBackgroundVideo() {
    if (specialRun) return;
    const next = pickNextBackgroundSrc();
    backgroundVideo.dataset.bgIndex = String(getLastBackgroundIndex());
    updateBgIndexDisplay();
    backgroundVideo.src = next;
    if (!backgroundVideo.dataset.manualAudio) backgroundVideo.volume = 0.22;
    backgroundVideo.play().catch(() => {});
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cycleAnimation?.cancel();
      cycleAnimation = backgroundOverlay.animate(
        [{ opacity: 0.75 }, { opacity: 0 }], { duration: 580, easing: 'ease-out' }
      );
    }
  }

  function setVideoVolume(video, value) {
    try { video.volume = value; } catch {}
  }

  function playReady(video, run) {
    // Call play on the original tap, and wait for an advancing frame before fading.
    const play = video.play().catch(error => {
      if (run !== specialRun || error.name !== 'NotAllowedError' || video.muted) throw error;
      video.muted = true;
      if (video === backgroundVideo) run.backgroundMutedFallback = true;
      return video.play();
    });
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Video not ready')), 5000);
    });
    return Promise.race([play, timeout]).finally(() => clearTimeout(timer)).then(() => new Promise((resolve, reject) => {
      let frameCallback, deadline;
      const started = video.currentTime;
      const progress = () => !video.paused && video.readyState >= 2 && video.currentTime > started;
      const done = (ok) => {
        clearTimeout(deadline);
        if (frameCallback != null) video.cancelVideoFrameCallback?.(frameCallback);
        if (ok) resolve(); else reject(new Error('Video did not advance'));
      };
      deadline = setTimeout(() => done(progress()), 520);
      if (typeof video.requestVideoFrameCallback === 'function') {
        const onFrame = () => {
          if (progress()) done(true);
          else frameCallback = video.requestVideoFrameCallback(onFrame);
        };
        frameCallback = video.requestVideoFrameCallback(onFrame);
      } else {
        video.addEventListener('timeupdate', () => { if (progress()) done(true); }, { once: true });
      }
    }));
  }

  function positionFlowerMix(run, amount) {
    run.mix = amount;
    flowerVideo.style.opacity = String(amount);
    if (amount >= .5) flowerVideo.dataset.foreground = '1';
    else delete flowerVideo.dataset.foreground;
    if (run.canSetVolume) {
      setVideoVolume(backgroundVideo, run.volume * (1 - amount));
      setVideoVolume(flowerVideo, run.volume * amount);
    }
  }

  function blendFlower(run, target) {
    run.cancelBlend?.();
    const from = run.mix;
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 540;
    if (!duration || from === target) {
      positionFlowerMix(run, target);
      return Promise.resolve(true);
    }
    return new Promise(resolve => {
      const start = performance.now();
      let frame, deadline;
      const finish = completed => {
        cancelAnimationFrame(frame);
        clearTimeout(deadline);
        run.cancelBlend = null;
        if (completed) positionFlowerMix(run, target);
        resolve(completed);
      };
      const tick = now => {
        const t = Math.min(1, (now - start) / duration);
        const eased = t * t * (3 - 2 * t);
        positionFlowerMix(run, from + (target - from) * eased);
        if (t >= 1) finish(true);
        else frame = requestAnimationFrame(tick);
      };
      run.cancelBlend = () => finish(false);
      frame = requestAnimationFrame(tick);
      deadline = setTimeout(() => finish(true), duration + 80);
    });
  }

  function resetFlower(run) {
    if (specialRun !== run) return;
    specialRun = null;
    run.cancelBlend?.();
    positionFlowerMix(run, 0);
    flowerVideo.pause();
    flowerVideo.removeAttribute('src');
    flowerVideo.load();
    setVideoVolume(backgroundVideo, run.volume);
    backgroundVideo.muted = run.muted || run.backgroundMutedFallback;
    delete backgroundVideo.dataset.special;
    flower.disabled = bgCycleButton.disabled = false;
  }

  async function finishFlower(run) {
    if (!run || run !== specialRun || run.phase === 'returning') return;
    if (run.phase === 'loading') {
      resetFlower(run);
      return;
    }

    run.phase = 'returning';
    run.cancelBlend?.();
    // Resume the same element at its existing time while Rapunzel is still on top.
    if (!run.canSetVolume && !run.muted) backgroundVideo.muted = true;
    try {
      await playReady(backgroundVideo, run);
    } catch { /* Let the normal background retry if resuming failed. */ }
    if (!run.canSetVolume && !run.muted) {
      flowerVideo.muted = true;
      backgroundVideo.muted = false;
    }
    await blendFlower(run, 0);
    resetFlower(run);
    if (backgroundVideo.paused) backgroundVideo.play().catch(() => {});
  }

  flower.addEventListener('click', async () => {
    if (specialRun) return;
    const run = {
      phase: 'loading', mix: 0, volume: backgroundVideo.volume, muted: backgroundVideo.muted,
      backgroundMutedFallback: false
    };
    specialRun = run;
    flower.disabled = bgCycleButton.disabled = true;
    stopVolumeFade();
    cycleAnimation?.cancel();
    backgroundVideo.dataset.special = 'rapunzel';
    setVideoVolume(flowerVideo, 0);
    run.canSetVolume = flowerVideo.volume === 0;
    flowerVideo.muted = run.muted;
    flowerVideo.src = 'assets/rapunzel.mp4';
    try {
      await playReady(flowerVideo, run);
      if (specialRun !== run || run.phase !== 'loading') return;
      run.phase = 'entering';
      if (!run.canSetVolume && !flowerVideo.muted) backgroundVideo.muted = true;
      if (await blendFlower(run, 1) && run.phase === 'entering') {
        backgroundVideo.pause();
        run.phase = 'playing';
      }
    } catch {
      finishFlower(run);
    }
  });
  flowerVideo.addEventListener('timeupdate', () => {
    const run = specialRun;
    // Begin the return while the end of the clip is still moving.
    if (run?.phase === 'playing' &&
        (flowerVideo.duration - flowerVideo.currentTime) / flowerVideo.playbackRate < .78) finishFlower(run);
  });
  flowerVideo.addEventListener('ended', () => finishFlower(specialRun));
  flowerVideo.addEventListener('error', () => finishFlower(specialRun));


  function switchTheme(videoSrc, audio, themeClass, overlay = null, overlayOverProfile = false) {
    let primaryColor = '#00CED1';
    document.documentElement.style.setProperty('--primary-color', primaryColor);
    const hexToRgb = (hex) => {
      const cleanHex = hex.replace('#', '');
      const value = cleanHex.length === 3
        ? cleanHex.split('').map((char) => char + char).join('')
        : cleanHex;
      const number = parseInt(value, 16);
      return {
        r: (number >> 16) & 255,
        g: (number >> 8) & 255,
        b: number & 255,
      };
    };
    const accent = hexToRgb(primaryColor);
    try {
      document.body.style.setProperty('--accent-r', String(accent.r));
      document.body.style.setProperty('--accent-g', String(accent.g));
      document.body.style.setProperty('--accent-b', String(accent.b));
    } catch (e) {}

    gsap.to(backgroundVideo, {
      opacity: 0,
      duration: 0.5,
      ease: 'power2.in',
      onComplete: () => {
        backgroundVideo.src = videoSrc; 

        if (currentAudio) {
          currentAudio.pause();
          currentAudio.currentTime = 0;
        }
        currentAudio = audio;
        currentAudio.volume = backgroundVideo.volume;
        currentAudio.muted = backgroundVideo.muted;
        currentAudio.play().catch(err => console.error("Failed to play theme music:", err));

                            document.body.classList.add('home-theme');

        gsap.to(backgroundVideo, {
          opacity: 1,
          duration: 0.5,
          ease: 'power2.out',
          onComplete: () => {
            profileContainer.classList.remove('orbit');
            void profileContainer.offsetWidth;
            profileContainer.classList.add('orbit');
          }
        });
      }
    });
  }


  if (homeButton) {
    homeButton.addEventListener('click', () => {
      switchTheme(getCurrentBackgroundSrc(), backgroundMusic, 'home-theme');
    });
    homeButton.addEventListener('touchstart', (e) => {
      e.preventDefault();
      switchTheme(getCurrentBackgroundSrc(), backgroundMusic, 'home-theme');
    });
  }

  bgCycleButton.addEventListener('click', cycleBackgroundVideo);


 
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
  updateBgIndexDisplay();
});


document.addEventListener('DOMContentLoaded', () => {
  try {
    const discordContainer = document.querySelector('.social-icon-container[aria-label="Discord"]');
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
  const STATUS_API = 'https://apifracapi.koyeb.app/';
  const card = document.getElementById('discord-handle-global');
  if (!card) return;

  const avatar = card.querySelector('.handle-avatar');
  const name = card.querySelector('.handle-name');
  const activity = card.querySelector('.handle-activity');
  const status = card.querySelector('.handle-status');
  const album = card.querySelector('.handle-album-art');
  const fallbackAvatar = 'assets/profile.jpg';
  const fallbackAlbum = 'assets/spotify.png';
  const refreshMs = 10000;
  let loading = false;

  if (avatar) {
    avatar.src = fallbackAvatar;
    avatar.onerror = () => { avatar.onerror = null; avatar.src = fallbackAvatar; };
  }
  if (album) album.onerror = () => { album.onerror = null; album.src = fallbackAlbum; };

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
    if (avatarUrl) setImage(avatar, avatarUrl, fallbackAvatar);
    if (name && (user.global_name || user.username)) name.textContent = user.global_name || user.username;

    const resolved = resolveStatusFromDesktop(data, data) || 'offline';
    if (status) {
      status.classList.remove('online', 'idle', 'dnd', 'offline');
      status.classList.add(resolved);
    }

    const activities = filterIgnoredActivities(data.activities || []).filter(item => item && item.type !== 4);
    const game = activities.find(item => item.type === 0 && item.name);
    const spotifyActivity = activities.find(item => String(item.name || '').toLowerCase() === 'spotify');
    const listening = isListeningToSpotify(data);
    const song = listening && data.spotify?.song
      ? cleanSpotifySongDisplay(data.spotify.song)
      : (spotifyActivity?.details ? cleanSpotifySongDisplay(spotifyActivity.details) : '');
    const artist = listening && data.spotify?.artist
      ? String(data.spotify.artist).trim()
      : (spotifyActivity?.state ? String(spotifyActivity.state).trim() : '');
    const line = song
      ? (artist ? `${song} — ${artist}` : song)
      : (game ? (game.state ? `${game.name} — ${game.state}` : game.name) : '');
    if (activity) activity.textContent = line;
    card.classList.toggle('is-idle', !line.trim() && !(listening && data.spotify?.album_art_url));

    const artUrl = listening ? data.spotify?.album_art_url : '';
    if (artUrl) {
      setImage(album, artUrl, fallbackAlbum);
      if (album) album.style.display = '';
      setHandleMusicState(true);
    } else {
      if (album) { album.removeAttribute('data-source'); album.style.display = 'none'; }
      setHandleMusicState(false);
    }

    _discordHasEverLoaded = true;
    try { hideDiscordLoading(); } catch (e) {}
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
    const datos = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(datos?.error || 'Falló la petición del contador');
    }

    const totalValue = datos.total == null ? NaN : Number(datos.total);

    if (Number.isFinite(totalValue)) {
      contadorElemento.textContent = totalValue.toLocaleString('es-ES');
      contadorElemento.parentElement.dataset.ready = 'true';
    }
  } catch (error) {
    console.error('Error cargando visitas:', error);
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
