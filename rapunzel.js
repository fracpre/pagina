(() => {
  const flower = document.getElementById('rapunzel-flower');
  const petals = flower.querySelector('.flower-petals');
  const heart = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  heart.setAttribute('class', 'rp-heart');
  heart.setAttribute('cx', '500');
  heart.setAttribute('cy', '541');
  heart.setAttribute('r', '208');
  heart.setAttribute('fill', 'url(#petal-flash)');
  petals.append(heart);

  // Keep the exact pose reached, even if the click interrupts the opening.
  let pointer, heldPointer;
  function remember(event) {
    if (event.pointerType === 'mouse') pointer = { x: event.clientX, y: event.clientY };
  }
  function clearHold() {
    heldPointer = null;
    flower.removeAttribute('data-rapunzel-hold');
  }
  flower.addEventListener('pointerleave', clearHold);
  flower.addEventListener('blur', clearHold);
  flower.addEventListener('pointerenter', event => {
    // Removing inert can itself emit pointerenter under a stationary mouse.
    if (heldPointer && Math.hypot(event.clientX - heldPointer.x, event.clientY - heldPointer.y) < 2) return;
    clearHold();
  });
  function capture(event) {
    pointer = event.detail && event.pointerType !== 'touch' ? { x: event.clientX, y: event.clientY } : null;
    window.addEventListener('pointermove', remember, true);
    flower.style.setProperty('--rp-pose', getComputedStyle(petals).transform);
  }
  function release(restoreFocus) {
    window.removeEventListener('pointermove', remember, true);
    const box = flower.getBoundingClientRect();
    heldPointer = pointer && pointer.x >= box.left && pointer.x <= box.right &&
      pointer.y >= box.top && pointer.y <= box.bottom ? pointer : null;
    flower.toggleAttribute('data-rapunzel-hold', Boolean(heldPointer || restoreFocus));
    flower.style.removeProperty('--rp-pose');
  }

  // A clean outline adapted from Guille's supplied tattoo reference.
  const video = document.getElementById('rapunzel-background');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let tattoo;
  function showTattoo() {
    if (!tattoo) {
      tattoo = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      tattoo.setAttribute('class', 'rp-tattoo');
      tattoo.setAttribute('viewBox', '-57 -57 114 114');
      tattoo.setAttribute('aria-hidden', 'true');
      tattoo.setAttribute('focusable', 'false');
      const rays = Array.from({length:8}, (_,i) => `<g transform="rotate(${i*45})">
        <path d="M-5.7 -19.2 C-7.5 -27.8 1.6 -32.3 -1.6 -40.8 Q-4.1 -48 .6 -55 C.1 -46.1 8.7 -42.1 6.1 -33.8 C4.6 -28.8 1.5 -25.9 4.7 -19.4"/>
        <path d="M5.3 -19.2 C4.7 -25.9 13.8 -29.1 12.1 -37.6 C18.1 -29.2 9.4 -24.1 10.1 -17.1"/>
      </g>`).join('');
      tattoo.innerHTML = `<g class="rp-tattoo-outline" fill="none" stroke="#fff" stroke-width="1.16" stroke-linecap="round" stroke-linejoin="round"><circle r="19.7"/><circle r="16.45"/>${rays}</g>`;
      document.body.append(tattoo);
      tattoo.getBoundingClientRect();
    }
    if (!document.body.hasAttribute('data-rapunzel-tattoo')) document.body.setAttribute('data-rapunzel-tattoo','');
  }
  function hideTattoo() { document.body.removeAttribute('data-rapunzel-tattoo'); }
  function syncEnding() {
    const left = video.duration - video.currentTime;
    if (document.body.dataset.rapunzel === 'playing' && Number.isFinite(left) && left >= 0 && left <= 1.08 && !video.error) showTattoo();
    else hideTattoo();
  }
  video.addEventListener('timeupdate', syncEnding);
  video.addEventListener('seeked', syncEnding);
  video.addEventListener('error', hideTattoo);
  async function holdEnding() {
    if (!video.ended || video.error || document.hidden || !Number.isFinite(video.duration)) return;
    showTattoo();
    await new Promise(resolve => setTimeout(resolve, reduced.matches ? 600 : 900));
    if (!video.error && document.body.dataset.rapunzel === 'playing' && document.body.hasAttribute('data-rapunzel-tattoo')) {
      document.body.setAttribute('data-rapunzel-tattoo', 'leaving');
      await new Promise(resolve => setTimeout(resolve, reduced.matches ? 0 : 350));
    }
    hideTattoo();
  }
  new MutationObserver(() => { if (document.body.dataset.rapunzel !== 'playing') hideTattoo(); }).observe(document.body,{attributes:true,attributeFilter:['data-rapunzel']});
  window.rapunzelScene = Object.freeze({ capture, release, holdEnding });
})();
