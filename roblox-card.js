document.addEventListener('DOMContentLoaded', () => {
  const card = document.getElementById('roblox-card');
  const trigger = card?.closest('.roblox-tooltip-anchor');
  if (!trigger) return;
  const avatar = card.querySelector('.roblox-avatar');
  const name = card.querySelector('.roblox-name');
  const stats = card.querySelector('.roblox-stats');
  const key = 'frac-roblox-profile-v1';
  const interval = 5 * 60 * 1000;
  let busy = false;
  let saved;

  function render(data) {
    if (!data) return;
    name.textContent = data.displayName || data.username || 'Roblox';
    stats.textContent = Number.isFinite(data.friends) ? `${data.friends} amigos` : 'Roblox';
    if (data.avatarUrl && avatar.dataset.source !== data.avatarUrl) {
      avatar.dataset.source = data.avatarUrl;
      avatar.onerror = () => { avatar.onerror = null; avatar.src = 'assets/roblox.png'; };
      avatar.src = data.avatarUrl;
    }
  }

  try { saved = JSON.parse(localStorage.getItem(key) || 'null'); } catch (_) {}
  render(saved?.data);

  async function refresh() {
    if (busy || document.hidden || (saved && Date.now() - saved.time < interval)) return;
    busy = true;
    try {
      const response = await fetch('/api/roblox');
      if (!response.ok) throw new Error(`Roblox ${response.status}`);
      const data = await response.json();
      render(data);
      saved = { time: Date.now(), data };
      try { localStorage.setItem(key, JSON.stringify(saved)); } catch (_) {}
    } catch (error) {
      if (!name.textContent) name.textContent = 'Roblox';
      if (!saved) stats.textContent = '';
      console.warn('Roblox no disponible:', error);
    } finally { busy = false; }
  }

  trigger.addEventListener('pointerenter', refresh);
  trigger.addEventListener('focusin', refresh);
});
