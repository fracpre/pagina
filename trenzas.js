(() => {
  const flower = document.getElementById('rapunzel-flower');
  const film = document.getElementById('rapunzel-background');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const hair = new Image();
  let loading;
  const corners = Array.from(document.querySelectorAll('canvas.rapunzel-hair'), canvas => ({
    canvas, ctx:canvas.getContext('2d'), upper:canvas.classList.contains('rapunzel-hair--upper'),
    clean:document.createElement('canvas'), decorated:document.createElement('canvas')
  }));
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };
  let active = false;
  let framed = false;
  let progress = 0;
  let frame = 0;
  let previous = 0;
  let available = false;

  function prepare(corner, resize = false, compact = false) {
    const {canvas, clean, decorated, upper} = corner;
    canvas.hidden = false;
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    const extent = Math.min(255, Math.max(100, Math.min(innerWidth,innerHeight)*.34));
    const scale = Math.min(.63, extent/Math.max(cw,ch));
    canvas.style.setProperty('--frame-scale', scale.toFixed(3));
    // Keep fine edges at native resolution while folding. Once the fold has
    // settled, sample for its actual display size, with antialiasing headroom.
    const density = Math.min(hair.naturalWidth/Math.max(cw,ch),
      compact ? scale * Math.min(2.4, Math.max(1.8, devicePixelRatio)) :
                Math.min(2, Math.max(1.25, devicePixelRatio)));
    corner.compact = compact;
    const width = Math.round(cw*density);
    const height = Math.round(ch*density);
    if (resize && corner.buds) {
      // Keep this visit's random arrangement even when the phone turns.
      const budScale = Math.min(width,height) / Math.min(canvas.width,canvas.height);
      for (const bud of corner.buds) {
        bud.x *= width/canvas.width;
        bud.y *= height/canvas.height;
        bud.size *= budScale;
      }
    } else corner.buds = window.flowers.scatter(width,height,upper);
    if (canvas.width !== width || canvas.height !== height || !corner.initialized) {
      for (const layer of [canvas, clean, decorated]) {
        layer.width = width;
        layer.height = height;
      }
      const ctx = clean.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      // Exchange the long and short waves at the opposite corner.
      if (upper) ctx.setTransform(0,-height,-width,0,width,height);
      else ctx.setTransform(width,0,0,height,0,0);
      ctx.drawImage(hair,0,0,1,1);
      ctx.resetTransform();
      corner.initialized = true;
    }
    const finished = decorated.getContext('2d');
    finished.clearRect(0,0,width,height);
    finished.drawImage(clean,0,0);
    window.flowers.draw(finished,corner.buds,1.2);
  }

  // Keep the cut edges just outside the viewport throughout the wave. The
  // loose ends can still move independently around their resting positions.
  function wave(t, clock, amplitude) {
    const strength = clamp((t-.21)*1.8);
    const drift = Math.sin(t*10 - clock) + .36*Math.sin(t*19 + clock*.67);
    return amplitude * strength * strength * (.62 - .28*smooth((t-.76)/.24)) * (1.36 + drift);
  }

  // Tint only pixels already occupied by strands and flowers. The diagonal
  // moves outward along both edges, including when playback resumes mid-shot.
  function lightHair(ctx, w, h, upper, time) {
    const sweep = (time - (upper ? 3.27 : 3.02)) / 1.72;
    const amber = smooth((time-22.8)/2) * (1-smooth((time-33)/2.5));
    const end = smooth((time-43.35)/.48) * (1-smooth((time-44.1)/.78));
    if (!(sweep > 0 && sweep < 1) && !amber && !end) return;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    if (amber || end) {
      const shimmer = Math.sin(time*1.5 + (upper ? 1.8 : 0));
      ctx.globalAlpha = amber*(.16+.04*shimmer) + end*.21;
      ctx.fillStyle = '#ffae45';
      ctx.fillRect(0,0,w,h);
    }
    if (sweep > 0 && sweep < 1) {
      const start = w*(1.46*sweep - .46);
      const dx = .44*w/(1+(w/h)**2);
      const beam = ctx.createLinearGradient(start, h, start+dx, h-dx*w/h);
      beam.addColorStop(0, '#ffb33800');
      beam.addColorStop(.32, '#ffc24a66');
      beam.addColorStop(.58, '#fff1aaab');
      beam.addColorStop(1, '#ffcf6200');
      ctx.fillStyle = beam;
      ctx.fillRect(0,0,w,h);
    }
    ctx.restore();
  }

  function paintCorner(corner, clock, time) {
    const {canvas, ctx, upper, clean, decorated, buds} = corner;
    const {width:w, height:h} = canvas;
    const horizontalTime = upper ? clock*.91 + 2.4 : clock;
    const verticalTime = upper ? clock*1.17 : clock*.78 + 3.2;
    const motion = framed ? .74 - .66*smooth((time-35)/3) : 1;
    const amplitude = reduced.matches ? 0 : Math.min(w,h)*.014*motion;
    const local = upper ? clamp((progress-.035)/.965) : progress;
    const reach = 1.17*(.68*local + .32*smooth(local));
    const strip = Math.max(3, Math.round(Math.max(w,h)/(framed ? 48 : 72)));
    const left = Math.ceil(w*.22);
    const bottom = Math.ceil(h*.22);
    ctx.clearRect(0,0,w,h);
    if (!local) return;
    if (progress < 1) {
      const growing = corner.growing ??= document.createElement('canvas');
      if (growing.width !== w || growing.height !== h) {
        growing.width = w;
        growing.height = h;
      }
      const layer = growing.getContext('2d');
      layer.clearRect(0,0,w,h);
      layer.drawImage(clean,0,0);
      window.flowers.draw(layer,buds,reach);

      // Reveal both edges from the same soft, rounded front at the corner.
      if (reach < .55) {
        layer.save();
        layer.scale(w,h);
        const radius = reach + 1.5 * Math.max(0, reach - .42);
        const mask = layer.createRadialGradient(0,1,0,0,1,radius);
        mask.addColorStop(Math.max(0, 1 - .125/radius), '#000');
        mask.addColorStop(1, 'transparent');
        layer.globalCompositeOperation = 'destination-in';
        layer.fillStyle = mask;
        layer.fillRect(0,0,1,1);
        layer.restore();
      }
    }
    const texture = progress < 1 ? corner.growing : decorated;
    // Both strips share the radial mask until their join is fully opaque.
    const edgeFade = clamp((reach - .35) / .07);
    // Interpolate the displacement across each strip. A single translation
    // per strip leaves visible steps precisely where the strands get thin.
    let shift = 0;
    for (let x=0; x<w && x<w*reach; x+=strip) {
      const t = x/w;
      const dx = Math.min(strip,w-x);
      ctx.globalAlpha = 1 - edgeFade * (1 - clamp((reach-t)*8));
      const next = wave((x+dx)/w,horizontalTime,amplitude);
      ctx.setTransform(1,(next-shift)/dx,0,1,x,h-bottom+shift);
      ctx.drawImage(texture,x,h-bottom,dx,bottom,0,0,dx,bottom);
      shift = next;
    }
    shift = 0;
    for (let y=bottom; y<h && y<h*reach; y+=strip) {
      const t = y/h;
      const dy = Math.min(strip,h-y);
      ctx.globalAlpha = 1 - edgeFade * (1 - clamp((reach-t)*8));
      const next = wave((y+dy)/h,verticalTime,amplitude);
      ctx.setTransform(1,0,(next-shift)/dy,1,-next,h-y-dy);
      ctx.drawImage(texture,0,h-y-dy,left,dy,0,0,left,dy);
      shift = next;
    }
    ctx.resetTransform();
    ctx.globalAlpha = 1;
    if (framed && !reduced.matches) lightHair(ctx,w,h,upper,time);
  }

  function paint(now) {
    frame = 0;
    if (document.hidden) return;
    const elapsed = now - previous;
    const time = framed ? film.currentTime : 0;
    const resting = active && progress === 1;
    const fps = !resting ? 50 : !framed || (time >= 3 && time < 5) ? 30 : time > 38 ? 8 : 20;
    const interval = 1000/fps;
    if (elapsed < interval - 1 && !reduced.matches) {
      frame = requestAnimationFrame(paint);
      return;
    }
    previous = now;
    const duration = framed ? (active ? 660 : -520) : (active ? 2200 : -1250);
    progress = reduced.matches ? Number(active) : clamp(progress + Math.min(elapsed,80)/duration);
    for (const corner of corners) {
      paintCorner(corner, now*.0018, time);
      if (!progress) corner.canvas.hidden = true;
    }
    if (!reduced.matches && (active || progress > 0)) frame = requestAnimationFrame(paint);
  }

  function update() {
    const phase = document.body.dataset.rapunzel;
    if (!available) {
      if (phase && phase !== 'returning') loadArtwork();
      return;
    }
    const inFilm = phase === 'entering' || phase === 'playing';
    const hover = !flower.disabled && !flower.hasAttribute('data-rapunzel-hold') &&
      (flower.matches(':focus-visible') || (mouse.matches && flower.matches(':hover')));
    const show = phase ? inFilm || (phase === 'loading' && progress > 0) : hover;
    if (inFilm && !framed) {
      framed = true;
      for (const {canvas} of corners) canvas.setAttribute('data-framed','');
    } else if (framed && !phase) {
      framed = false;
      progress = 0;
      for (const {canvas} of corners) {
        canvas.hidden = true;
        canvas.removeAttribute('data-framed');
      }
    }
    if (show && !active && progress === 0) {
      corners.forEach(corner => prepare(corner));
    }
    active = show;
    if (!frame && !document.hidden && (active || progress > 0)) {
      previous = performance.now();
      frame = requestAnimationFrame(paint);
    }
  }

  for (const event of ['pointerenter','pointerleave','focus','blur']) flower.addEventListener(event, update);
  function loadArtwork() {
    if (loading) return loading;
    hair.src = 'assets/ondas-doradas.png';
    loading = Promise.all([hair.decode(), window.flowers.load()]).then(() => {
      available = true;
      update();
    }).catch(() => { loading = null; });
    return loading;
  }
  flower.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && mouse.matches && !flower.disabled) loadArtwork();
  });
  flower.addEventListener('focus', () => {
    if (!flower.disabled && flower.matches(':focus-visible')) loadArtwork();
  });
  const restoreFlower = () => flower.classList.remove('bear-visit');
  flower.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !flower.disabled && !document.body.dataset.rapunzel &&
        !flower.hasAttribute('data-rapunzel-hold') && Math.random() < 0.01) {
      flower.classList.add('bear-visit');
    }
  });
  flower.addEventListener('pointerleave', restoreFlower);
  flower.addEventListener('pointercancel', restoreFlower);
  window.addEventListener('blur', restoreFlower);
  new MutationObserver(() => {
    if (flower.disabled) restoreFlower();
    update();
  }).observe(flower, {attributes:true, attributeFilter:['disabled','data-rapunzel-hold']});
  new MutationObserver(update).observe(document.body, {attributeFilter:['data-rapunzel']});
  reduced.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  window.addEventListener('resize', () => {
    if (active || progress) {
      corners.forEach(corner => prepare(corner,true,corner.compact));
      update();
    }
  });
})();
