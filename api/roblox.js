const USER_ID = '3040315936';
const CACHE_MS = 5 * 60 * 1000;
let cached = null;
let expiresAt = 0;
let pending = null;

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error(`Roblox API ${response.status}`);
  return response.json();
}

async function loadProfile() {
  const [user, friends, thumbnails] = await Promise.all([
    getJson(`https://users.roblox.com/v1/users/${USER_ID}`),
    getJson(`https://friends.roblox.com/v1/users/${USER_ID}/friends/count`),
    getJson(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${USER_ID}&size=150x150&format=Png&isCircular=false`)
  ]);
  return {
    username: user.name,
    displayName: user.displayName,
    bio: user.description || '',
    friends: friends.count,
    avatarUrl: thumbnails.data?.[0]?.imageUrl || null,
    link: `https://www.roblox.com/users/${USER_ID}/profile`
  };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  try {
    if (!cached || Date.now() >= expiresAt) {
      pending ||= loadProfile().then(data => {
        cached = data;
        expiresAt = Date.now() + CACHE_MS;
        return data;
      }).finally(() => { pending = null; });
      await pending;
    }
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    return res.status(200).json(cached);
  } catch (error) {
    if (cached) return res.status(200).json(cached);
    return res.status(502).json({ error: 'Roblox no está disponible' });
  }
};
