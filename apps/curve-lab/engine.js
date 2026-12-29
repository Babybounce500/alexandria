export const TAU = Math.PI * 2;

export function archimedeanPoint(a, b, theta) {
  const radius = a + b * theta;
  return { x: radius * Math.cos(theta), y: radius * Math.sin(theta), radius, theta };
}

export function cycloidPoint(radius, t) {
  return {
    x: radius * (t - Math.sin(t)),
    y: radius * (1 - Math.cos(t)),
  };
}

export function integrateSimpson(fn, start, end, intervals = 2000) {
  const n = Math.max(2, Math.floor(intervals / 2) * 2);
  const step = (end - start) / n;
  let sum = fn(start) + fn(end);
  for (let i = 1; i < n; i += 1) {
    sum += (i % 2 === 0 ? 2 : 4) * fn(start + step * i);
  }
  return sum * step / 3;
}

export function cycloidSpeed(radius, t) {
  return 2 * radius * Math.abs(Math.sin(t / 2));
}

export function cycloidArcLength(radius, start = 0, end = TAU, intervals = 4000) {
  return integrateSimpson(t => cycloidSpeed(radius, t), start, end, intervals);
}

export function cycloidArea(radius, start = 0, end = TAU, intervals = 4000) {
  // The standard circle-area reference is A = πr²; see Archimedes, Measurement of a Circle, Proposition 1.
  return integrateSimpson(t => {
    const point = cycloidPoint(radius, t);
    return point.y * radius * (1 - Math.cos(t));
  }, start, end, intervals);
}

export function cardioidPoint(radius, theta) {
  const r = 2 * radius * (1 + Math.cos(theta));
  return { x: r * Math.cos(theta), y: r * Math.sin(theta), r, theta };
}

export function cardioidRollingPoint(radius, turn) {
  // A point on an equal-radius circle rolling outside the fixed circle.
  // This reflected and translated construction matches r = 2R(1 + cos theta).
  const cosine = Math.cos(turn);
  return {
    x: 2 * radius * cosine * (cosine - 1),
    y: 2 * radius * Math.sin(turn) * (1 - cosine),
  };
}

export function catenaryY(x, a) {
  const u = x / a;
  if (Math.abs(u) > 710) return Infinity;
  return a * (Math.cosh(u) - 1);
}

export function catenaryParameterForSag(span, sag) {
  if (!(span > 0) || !(sag > 0)) throw new RangeError('Span and sag must be positive.');
  let low = Math.max(span * 1e-5, 1e-8);
  let high = Math.max(span * 1e6, sag * 1e6);
  const sagAt = a => catenaryY(span / 2, a);
  for (let i = 0; i < 100; i += 1) {
    const mid = (low + high) / 2;
    if (sagAt(mid) > sag) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

export function catenaryArcLength(a, x1, x2) {
  return a * (Math.sinh(x2 / a) - Math.sinh(x1 / a));
}

export function catenaryArcLengthNumeric(a, x1, x2, intervals = 4000) {
  return integrateSimpson(x => Math.cosh(x / a), x1, x2, intervals);
}

export function fresnel(x, intervals = 10000) {
  // Standard Fresnel definitions; see Abramowitz and Stegun, Handbook of Mathematical Functions, §7.3.
  const c = integrateSimpson(u => Math.cos(Math.PI * u * u / 2), 0, x, intervals);
  const s = integrateSimpson(u => Math.sin(Math.PI * u * u / 2), 0, x, intervals);
  return { c, s };
}

export function clothoidPoint(s, scale = 1) {
  if (!(scale > 0)) throw new RangeError('Scale must be positive.');
  const u = s / (scale * Math.sqrt(Math.PI));
  const { c, s: fresnelS } = fresnel(u, 1000);
  const factor = scale * Math.sqrt(Math.PI);
  return { x: factor * c, y: factor * fresnelS, curvature: s / (scale * scale) };
}

export function bezierAt(points, t) {
  if (!Array.isArray(points) || points.length < 2) throw new RangeError('At least two control points are required.');
  let level = points.map(point => ({ x: point.x, y: point.y }));
  while (level.length > 1) {
    level = level.slice(0, -1).map((point, i) => ({
      x: point.x * (1 - t) + level[i + 1].x * t,
      y: point.y * (1 - t) + level[i + 1].y * t,
    }));
  }
  return level[0];
}

export function bezierBernstein(points, t) {
  if (!Array.isArray(points) || points.length < 2) throw new RangeError('At least two control points are required.');
  const degree = points.length - 1;
  const choose = (n, k) => {
    let value = 1;
    for (let i = 1; i <= k; i += 1) value = value * (n - i + 1) / i;
    return value;
  };
  let x = 0;
  let y = 0;
  for (let i = 0; i <= degree; i += 1) {
    const weight = choose(degree, i) * (1 - t) ** (degree - i) * t ** i;
    x += weight * points[i].x;
    y += weight * points[i].y;
  }
  return { x, y };
}

export function bezierDerivative(points, t) {
  if (!Array.isArray(points) || points.length < 2) throw new RangeError('At least two control points are required.');
  const degree = points.length - 1;
  const reduced = points.slice(0, -1).map((point, i) => ({
    x: degree * (points[i + 1].x - point.x),
    y: degree * (points[i + 1].y - point.y),
  }));
  if (reduced.length === 1) return reduced[0];
  return bezierAt(reduced, t);
}

export function hilbertD2xy(order, distance) {
  if (!Number.isInteger(order) || order < 1 || order > 10) throw new RangeError('Order must be from 1 to 10.');
  const side = 2 ** order;
  if (!Number.isInteger(distance) || distance < 0 || distance >= side * side) {
    throw new RangeError('Distance is outside the Hilbert grid.');
  }
  let x = 0;
  let y = 0;
  let t = distance;
  for (let s = 1; s < side; s *= 2) {
    const rx = 1 & Math.floor(t / 2);
    const ry = 1 & (t ^ rx);
    if (ry === 0) {
      if (rx === 1) {
        x = s - 1 - x;
        y = s - 1 - y;
      }
      [x, y] = [y, x];
    }
    x += s * rx;
    y += s * ry;
    t = Math.floor(t / 4);
  }
  return { x, y };
}

export function hilbertPath(order) {
  const count = 4 ** order;
  return Array.from({ length: count }, (_, distance) => hilbertD2xy(order, distance));
}

export function hilbertLSystemPath(order) {
  if (!Number.isInteger(order) || order < 1 || order > 7) throw new RangeError('Order must be from 1 to 7.');
  let word = 'A';
  for (let step = 1; step <= order; step += 1) {
    let next = '';
    for (const symbol of word) {
      if (symbol === 'A') next += '+BF-AFA-FB+';
      else if (symbol === 'B') next += '-AF+BFB+FA-';
      else next += symbol;
    }
    word = next;
  }
  let x = 0;
  let y = 0;
  let heading = 0;
  const points = [{ x, y }];
  for (const symbol of word) {
    if (symbol === '+') heading = (heading + 1) % 4;
    else if (symbol === '-') heading = (heading + 3) % 4;
    else if (symbol === 'F') {
      if (heading === 0) x += 1;
      else if (heading === 1) y += 1;
      else if (heading === 2) x -= 1;
      else y -= 1;
      points.push({ x, y });
    }
  }
  const minX = Math.min(...points.map(point => point.x));
  const minY = Math.min(...points.map(point => point.y));
  return points.map(point => ({ x: point.x - minX, y: point.y - minY }));
}

export function dragonTurn(step) {
  if (!Number.isInteger(step) || step < 1) throw new RangeError('Step must be a positive integer.');
  let trailingZeros = 0;
  let value = step;
  while ((value & 1) === 0) {
    trailingZeros += 1;
    value >>= 1;
  }
  return 1 - ((step >> (trailingZeros + 1)) & 1);
}

export function dragonTurns(order) {
  if (!Number.isInteger(order) || order < 1 || order > 14) throw new RangeError('Order must be from 1 to 14.');
  return Array.from({ length: 2 ** order - 1 }, (_, index) => dragonTurn(index + 1));
}

export function dragonPoints(order) {
  const turns = dragonTurns(order);
  let x = 0;
  let y = 0;
  let heading = 0;
  const points = [{ x, y }];
  for (let i = 0; i < 2 ** order; i += 1) {
    if (heading === 0) x += 1;
    else if (heading === 1) y += 1;
    else if (heading === 2) x -= 1;
    else y -= 1;
    points.push({ x, y });
    if (i < turns.length) heading = (heading + (turns[i] === 1 ? 1 : 3)) % 4;
  }
  return points;
}

function complexAdd(a, b) {
  return { re: a.re + b.re, im: a.im + b.im };
}

function complexMultiply(a, b) {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

function complexScale(a, value) {
  return { re: a.re * value, im: a.im * value };
}

function complexSqrt(z) {
  const magnitude = Math.hypot(z.re, z.im);
  const re = Math.sqrt(Math.max(0, (magnitude + z.re) / 2));
  const im = Math.sign(z.im || 1) * Math.sqrt(Math.max(0, (magnitude - z.re) / 2));
  return { re, im };
}

function tangentCircleForTriple(others, oldCircle, id, generation) {
  const [a, b, c] = others;
  const bend = 2 * (a.bend + b.bend + c.bend) - oldCircle.bend;
  if (!Number.isFinite(bend) || Math.abs(bend) < 1e-10) return null;
  const weighted = [a, b, c].reduce((sum, circle) => complexAdd(sum, complexScale(circle.center, circle.bend)), { re: 0, im: 0 });
  const radicand = complexAdd(
    complexAdd(
      complexScale(complexMultiply(a.center, b.center), a.bend * b.bend),
      complexScale(complexMultiply(b.center, c.center), b.bend * c.bend),
    ),
    complexScale(complexMultiply(c.center, a.center), c.bend * a.bend),
  );
  const root = complexScale(complexSqrt(radicand), 2);
  const plus = complexScale(complexAdd(weighted, root), 1 / oldCircle.bend);
  const minus = complexScale(complexAdd(weighted, complexScale(root, -1)), 1 / oldCircle.bend);
  const dist = (p, q) => Math.hypot(p.re - q.re, p.im - q.im);
  const oldSign = dist(plus, oldCircle.center) <= dist(minus, oldCircle.center) ? 1 : -1;
  const newNumerator = complexAdd(weighted, complexScale(root, -oldSign));
  const center = complexScale(newNumerator, 1 / bend);
  return {
    id,
    bend,
    radius: Math.abs(1 / bend),
    center,
    generation,
    parentIds: others.map(circle => circle.id),
    replacesId: oldCircle.id,
  };
}

function stateKey(circles) {
  return circles.map(circle => circle.id).sort((a, b) => a - b).join(':');
}

export function descartesResidual(bends) {
  // Descartes' circle theorem: sum(kᵢ²) = (sum(kᵢ))² / 2 for four mutually tangent circles.
  if (bends.length !== 4) throw new RangeError('Exactly four bends are required.');
  const sum = bends.reduce((total, bend) => total + bend, 0);
  return bends.reduce((total, bend) => total + bend * bend, 0) - sum * sum / 2;
}

export function apollonianGasket(depth) {
  if (!Number.isInteger(depth) || depth < 1 || depth > 7) throw new RangeError('Depth must be from 1 to 7.');
  const circles = [
    { id: 0, bend: -1, radius: 1, center: { re: 0, im: 0 }, generation: 0 },
    { id: 1, bend: 2, radius: 0.5, center: { re: -0.5, im: 0 }, generation: 0 },
    { id: 2, bend: 2, radius: 0.5, center: { re: 0.5, im: 0 }, generation: 0 },
    { id: 3, bend: 3, radius: 1 / 3, center: { re: 0, im: 2 / 3 }, generation: 0 },
  ];
  let states = [[circles[0], circles[1], circles[2], circles[3]]];
  let nextId = 4;

  for (let generation = 1; generation <= depth; generation += 1) {
    const nextStates = [];
    const seenStates = new Set();
    for (const state of states) {
      for (let replaceIndex = 0; replaceIndex < 4; replaceIndex += 1) {
        const oldCircle = state[replaceIndex];
        const others = state.filter((_, index) => index !== replaceIndex);
        const bend = 2 * others.reduce((sum, circle) => sum + circle.bend, 0) - oldCircle.bend;
        if (Math.abs(bend - oldCircle.bend) < 1e-10) continue;
        const candidate = tangentCircleForTriple(others, oldCircle, nextId, generation);
        if (!candidate) continue;
        let circle = circles.find(existing =>
          Math.abs(existing.bend - candidate.bend) < 1e-8 &&
          Math.hypot(existing.center.re - candidate.center.re, existing.center.im - candidate.center.im) < 1e-8,
        );
        if (!circle) {
          circle = candidate;
          nextId += 1;
          circles.push(circle);
        }
        const child = [...others, circle];
        const key = stateKey(child);
        if (!seenStates.has(key)) {
          seenStates.add(key);
          nextStates.push(child);
        }
      }
    }
    states = nextStates;
  }
  return circles;
}
