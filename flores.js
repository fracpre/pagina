(() => {
  // Bounding boxes in the transparent wildflower sheet, excluding adjacent blooms.
  const flowers = [
    [23,100,290,285], [317,98,311,290], [630,76,306,312], [938,102,304,285],
    [5,472,318,290], [329,464,299,304], [630,475,294,286], [926,470,326,300],
    [35,858,278,281], [327,852,288,290], [618,852,306,276], [937,841,305,293]
  ];
  const atlas = new Image();
  const tiles = [];
  let ready;
  function load() {
    if (ready) return ready;
    atlas.src = 'assets/flores-silvestres.png';
    ready = atlas.decode().then(() => {
      for (const [x,y,w,h] of flowers) {
        const tile = document.createElement('canvas');
        tile.width = 88;
        tile.height = Math.round(88*h/w);
        const ctx = tile.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(atlas,x,y,w,h,0,0,tile.width,tile.height);
        tiles.push(tile);
      }
    }).catch(error => { ready = null; throw error; });
    return ready;
  }
  const vary = spread => (Math.random() * 2 - 1) * spread;

  // Fractions along the two edges, distance from the edge, diameter and flower type.
  const stems = [
    [[.06,.08,43,0],[.12,.13,32,5],[.17,.064,41,4],[.23,.12,29,3],
     [.29,.08,32,2],[.39,.047,35,7],[.49,.065,31,6],[.56,.075,22,3],
     [.65,.038,23,1],[.73,.024,16,9]],
    [[.08,.14,29,7],[.14,.074,32,3],[.20,.096,36,6],[.28,.045,27,5],
     [.35,.05,30,1],[.44,.09,32,0],[.51,.045,26,4],[.57,.026,21,10],
     [.66,.031,19,3],[.75,.017,16,2]]
  ];

  function scatter(width, height, upper) {
    const buds = [];
    const unit = Math.min(width, height) / 510;
    for (let edge=0; edge<2; edge++) {
      const horizontal = upper ? edge === 1 : edge === 0;
      for (const [along, inset, diameter, kind] of stems[edge]) {
        const a = along + vary(.014);
        const b = inset + vary(.012);
        const x = width * (horizontal ? a : b);
        const y = height * (1 - (horizontal ? b : a));
        const radius = diameter * unit * (1 + vary(.12));
        const type = upper ? [5,2,7,0,6,3,1,4,10,8,9,11][kind] : kind;
        const angle = vary(Math.PI);
        const count = diameter > 26 ? 4 : 2;
        for (let i=0; i<count; i++) {
          const direction = angle + i * (1.3 + vary(.35));
          const distance = radius * (.53 + vary(.12));
          const accent = 8 + Math.floor(Math.random()*4);
          buds.push({
            x:x + Math.cos(direction)*distance, y:y + Math.sin(direction)*distance,
            size:radius * (.45 + vary(.14)), type:accent,
            turn:vary(1.3), delay:a + .105 + i*.019
          });
        }
        buds.push({x,y,size:radius,type,turn:vary(1.8),delay:a + .085});
      }
    }
    return buds;
  }

  function draw(ctx, buds, progression) {
    for (const bud of buds) {
      const t = Math.min(1, (progression - bud.delay) * 7);
      if (t <= 0) continue;
      const d = bud.size * t * t * (3 - 2*t);
      const tile = tiles[bud.type];
      const height = d * tile.height / tile.width;
      ctx.save();
      ctx.translate(bud.x,bud.y);
      ctx.rotate(bud.turn + (1-t)*.58);
      ctx.drawImage(tile,-d/2,-height/2,d,height);
      ctx.restore();
    }
  }

  window.flowers = {load,scatter,draw};
})();
