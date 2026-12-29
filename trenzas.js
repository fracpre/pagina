(() => {
  const flower = document.getElementById('rapunzel-flower');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const hair = new Image();
  let loading;
  const corners = Array.from(document.querySelectorAll('canvas.rapunzel-hair'), canvas => ({
    canvas, ctx:canvas.getContext('2d'), upper:canvas.classList.contains('rapunzel-hair--upper'),
    clean:document.createElement('canvas'), decorated:document.createElement('canvas')
  }));
  const clamp = x => Math.max(0, Math.min(1, x));
  let active = false;
  let progress = 0;
  let frame = 0;
  let previous = 0;
  let available = false;

  function prepare(corner) {
    const {canvas, clean, decorated, upper} = corner;
    canvas.hidden = false;
    const density = Math.min(1.5, Math.max(1.15, devicePixelRatio));
    const width = Math.round(canvas.clientWidth*density);
    const height = Math.round(canvas.clientHeight*density);
    if (canvas.width !== width || canvas.height !== height || !corner.buds) {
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
    }
    corner.buds = window.flowers.scatter(width,height,upper);
    const finished = decorated.getContext('2d');
    finished.clearRect(0,0,width,height);
    finished.drawImage(clean,0,0);
    window.flowers.draw(finished,corner.buds,1.2);
  }

  // At rest only the two narrow edges are sampled. Displacement is zero at
  // the root and travels along the hair, with a different phase on each edge.
  function wave(t, clock, amplitude) {
    const strength = clamp((t-.21)*1.8);
    return amplitude * strength * strength *
      (Math.sin(t*10 - clock) + .36*Math.sin(t*19 + clock*.67));
  }

  function paintCorner(corner, clock) {
    const {canvas, ctx, upper, clean, decorated, buds} = corner;
    const {width:w, height:h} = canvas;
    const horizontalTime = upper ? clock*.91 + 2.4 : clock;
    const verticalTime = upper ? clock*1.17 : clock*.78 + 3.2;
    const amplitude = reduced.matches ? 0 : Math.min(w,h)*.014;
    const reach = 1.17*progress;
    const strip = Math.max(3, Math.round(Math.max(w,h)/125));
    const left = Math.ceil(w*.22);
    const bottom = Math.ceil(h*.22);
    ctx.clearRect(0,0,w,h);
    if (progress === 0) return;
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
    // The corner has no displacement so its two edges meet continuously.
    for (let x=0; x<w && x<w*reach; x+=strip) {
      const t = x/w;
      const dx = Math.min(strip,w-x);
      ctx.globalAlpha = 1 - edgeFade * (1 - clamp((reach-t)*8));
      const shift = wave(t,horizontalTime,amplitude);
      ctx.drawImage(texture,x,h-bottom-shift,dx,bottom,x,h-bottom,dx,bottom);
    }
    for (let y=bottom; y<h && y<h*reach; y+=strip) {
      const t = y/h;
      const dy = Math.min(strip,h-y);
      ctx.globalAlpha = 1 - edgeFade * (1 - clamp((reach-t)*8));
      const shift = wave(t,verticalTime,amplitude);
      ctx.drawImage(texture,-shift,h-y-dy,left,dy,0,h-y-dy,left,dy);
    }
    ctx.globalAlpha = 1;
  }

  function paint(now) {
    frame = 0;
    if (document.hidden) return;
    const elapsed = now - previous;
    const interval = active && progress === 1 ? 1000/30 : 1000/50;
    if (elapsed < interval - 1 && !reduced.matches) {
      frame = requestAnimationFrame(paint);
      return;
    }
    previous = now;
    progress = reduced.matches ? Number(active) :
      clamp(progress + Math.min(elapsed,80) / (active ? 2200 : -1250));
    for (const corner of corners) {
      paintCorner(corner, now*.0018);
      if (!progress) corner.canvas.hidden = true;
    }
    if (!reduced.matches && (active || progress > 0)) frame = requestAnimationFrame(paint);
  }

  function update() {
    if (!available) return;
    const show = !flower.disabled && (flower.matches(':focus-visible') || (mouse.matches && flower.matches(':hover')));
    if (show && !active && progress === 0) {
      for (const corner of corners) {
        if (!corner.prepared) prepare(corner);
        corner.canvas.hidden = false;
        corner.prepared = false;
      }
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
    if (event.pointerType === 'mouse' && !flower.disabled && Math.random() < 0.01) {
      flower.classList.add('bear-visit');
    }
  });
  flower.addEventListener('pointerleave', restoreFlower);
  flower.addEventListener('pointercancel', restoreFlower);
  window.addEventListener('blur', restoreFlower);
  new MutationObserver(() => {
    if (flower.disabled) restoreFlower();
    update();
  }).observe(flower, {attributes:true, attributeFilter:['disabled']});
  reduced.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  window.addEventListener('resize', () => {
    for (const corner of corners) corner.prepared = false;
    if (active || progress) {
      corners.forEach(prepare);
      update();
    }
  });
})();
