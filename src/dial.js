/* A two-ring cipher disk. Each outer letter is paired with its actual output
   on the inner ring. Vigenere displays the first position of the keyword. */
const cipherDial = (() => {
  const canvas = document.getElementById('dial');
  const ctx = canvas.getContext('2d');
  const circle = Math.PI * 2;
  const alphabet = CipherLab.alphabet;
  let mapping = alphabet;

  function paint() {
    if (!ctx) return;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    const compact = width < 190;
    const radius = Math.min(height * .74, width * (compact ? .81 : .49));
    const cx = width * (compact ? 1.01 : .61);
    const cy = height * (compact ? .47 : .535);
    const step = circle / alphabet.length;
    const start = -2.67;
    const gold = '#d8bc80';
    const antique = '#998b59';
    const fine = '#85917b';

    function line(x1, y1, x2, y2, color, weight = 1) {
      ctx.strokeStyle = color; ctx.lineWidth = weight;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    function ring(r, stroke, weight = 1, fill = null) {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, circle);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.lineWidth = weight; ctx.strokeStyle = stroke; ctx.stroke(); }
    }
    function spoke(angle, from, to, color, weight = 1) {
      line(Math.cos(angle) * from, Math.sin(angle) * from, Math.cos(angle) * to, Math.sin(angle) * to, color, weight);
    }
    function label(text, x, y, size, color, rotation = 0, bold = false) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rotation);
      ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      ctx.font = (bold ? '600 ' : '') + size + 'px Consolas, monospace';
      ctx.fillText(text, 0, 0); ctx.restore();
    }
    function sector(from, to, angle, tint) {
      ctx.beginPath(); ctx.arc(0, 0, to, angle - step / 2, angle + step / 2);
      ctx.arc(0, 0, from, angle + step / 2, angle - step / 2, true);
      ctx.closePath(); ctx.fillStyle = tint; ctx.fill();
    }

    ctx.translate(cx, cy);
    ctx.scale(radius / 150, radius / 150);
    // Scribed guidelines extend beyond the physical edge of the disk.
    ctx.setLineDash([3, 5]);
    ring(162, '#acb99878', .65);
    line(-258, 0, 240, 0, '#b0c4ac69', .7);
    line(0, -195, 0, 200, '#b0c4ac69', .7);
    ctx.setLineDash([]);
    [-1.1, .53, 2.22].forEach(angle => spoke(angle, 153, 178, '#b7bc8f90', .7));
    const metal = ctx.createLinearGradient(-113, -117, 122, 105);
    metal.addColorStop(0, '#f2d59b'); metal.addColorStop(.17, '#af955d');
    metal.addColorStop(.44, '#d3bd83'); metal.addColorStop(.66, '#85794e');
    metal.addColorStop(.93, '#c0a970'); metal.addColorStop(1, '#e2c995');
    ctx.shadowColor = '#081d1a88'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
    ring(150, null, 0, '#234438');
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ring(150, metal, 1.7); ring(147.3, antique, .8);
    const disk = ctx.createLinearGradient(-110, -85, 85, 128);
    disk.addColorStop(0, '#345245'); disk.addColorStop(.52, '#263f34'); disk.addColorStop(1, '#203b30');
    ring(139.6, metal, 1, disk);
    for (let i = 0; i < 145; i++) {
      const angle = start - step / 2 + circle * i / 145;
      spoke(angle, i % 5 === 0 ? 140.2 : 143.2, 146.8, i % 5 === 0 ? gold : '#b5ab7b', i % 5 === 0 ? 1 : .65);
    }
    ring(118.7, gold, 1); ring(116.5, antique, .7);
    const inner = ctx.createRadialGradient(-40, -30, 3, 0, 5, 130);
    inner.addColorStop(0, '#3c5544'); inner.addColorStop(.83, '#213f32'); inner.addColorStop(1, '#375142');
    ring(115, metal, 1.4, inner); ring(91.5, gold, 1.1);
    if (mapping) { sector(119.1, 139.1, start, '#d6bc85'); sector(92, 114.5, start, '#626b4c'); }
    for (let i = 0; i < alphabet.length; i++) {
      const angle = start + i * step;
      spoke(angle - step / 2, 119, 139.3, '#9f9e73', .7);
      spoke(angle - step / 2, 92, 114.4, '#91a083', .55);
      const outerInk = i === 0 && mapping ? '#234536' : '#ebd7aa';
      label(alphabet[i], 129 * Math.cos(angle), 129 * Math.sin(angle), 16, outerInk, angle + Math.PI / 2);
      if (mapping) label(mapping[i], 103 * Math.cos(angle), 103 * Math.sin(angle), 14, i === 0 ? '#ffde98' : '#dce0c7', angle + Math.PI / 2);
    }
    ring(87.5, antique, .7); ring(83.6, metal, 1.6); ring(80.8, '#93a082', .7);
    const core = ctx.createRadialGradient(-12, -20, 5, 0, 0, 82);
    core.addColorStop(0, '#455b43'); core.addColorStop(.7, '#344d3c'); core.addColorStop(1, '#294433');
    ring(78, '#d5c28a', .8, core);
    for (let i = 0; i < 72; i++) {
      spoke(circle * i / 72, i % 6 === 0 ? 71.5 : 75, 77, i % 6 === 0 ? gold : '#9aab8d', .65);
    }
    ring(65, '#98a583', .6); ring(48, '#aab49084', .6);
    for (let i = 0; i < 8; i++) {
      const angle = -Math.PI / 2 + i * Math.PI / 4 + .22;
      const length = i % 2 === 0 ? 61 : 41;
      const x = length * Math.cos(angle), y = length * Math.sin(angle);
      const dx = 8.8 * Math.cos(angle + Math.PI / 2), dy = 8.8 * Math.sin(angle + Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx, dy); ctx.lineTo(x, y); ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#d9c58d' : '#a4ad89'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-dx, -dy); ctx.lineTo(x, y); ctx.closePath();
      ctx.fillStyle = '#65775c'; ctx.fill(); ctx.strokeStyle = '#b9b98d'; ctx.lineWidth = .55; ctx.stroke();
    }
    ring(10.3, '#2b432f', 1.5, metal); ring(7.5, '#626c49', 1);
    line(-3.3, 2.2, 3.3, -2.2, '#5f6647', 1.5);
    for (const angle of [.64, .64 + Math.PI / 2, .64 + Math.PI, .64 + 1.5 * Math.PI]) {
      ctx.save(); ctx.translate(69 * Math.cos(angle), 69 * Math.sin(angle));
      ring(2.4, '#cdbe87', .6, '#718166'); line(-1.2, .6, 1.2, -.6, '#cabb8a', .6); ctx.restore();
    }
    if (!compact && width > 300) {
      const x = Math.cos(start) * 152, y = Math.sin(start) * 152;
      line(x, y, x - 15, y - 9, '#c4b984', .85);
      line(x - 15, y - 9, x - 61, y - 9, '#c4b984', .85);
      label(mapping ? 'A → ' + mapping[0] : 'A', x - 40, y - 18, 12, '#e7d1a0');
      ctx.save(); ctx.translate(x, y); ring(2, null, 0, '#dcc38b'); ctx.restore();
    }
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(paint).observe(canvas);
  else window.addEventListener('resize', paint);
  return { set(value) { mapping = value; paint(); } };
})();
