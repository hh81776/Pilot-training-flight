/* 西斯納：高翼單引擎觀光機。機身工具沿用 plane.js，外加後掠垂尾、背鰭、天線與落地燈 */
PLANES.push({ id: 'cessna', ces: 1, brand: 'High wing, single engine', name: 'Cessna', sub: 'Made for sightseeing', desc: 'The high wing leaves a clear view from both sides. Slow and stable, with fixed gear you never need to touch.', st: [2, 4, 3], scale: 1.12, view: 1.12, ext: 0, tail: 0, blades: 2, fair: 1, reg: 'N172SF', vmax: 68, vs: 23, vr: 28, acc: 3.7, roll: 1.2 });
function buildCessna(D, paint) { return buildPlane(D, paint); }
