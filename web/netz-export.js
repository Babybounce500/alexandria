/* Alexandria Knowledge network: export (JSON, CSV zip, PNG, SVG, GraphML, GEXF, Cytoscape JSON). No network access, everything happens in the browser. */
(function () {
  'use strict';
  var LIC = 'Alexandria Knowledge network. Text and data: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Source: ';
  var TN = { m: 'mention', s: 'similarity', y: 'year/place', n: 'neighboring domain', d: 'same domain' };
  var BITS = [['m', 1], ['s', 2], ['d', 4], ['n', 8], ['y', 16]];
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function csvCell(v) { v = String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function types(mask, on) { var o = []; BITS.forEach(function (b) { if ((mask & b[1]) && on[b[0]]) o.push(b[0]); }); return o; }
  function scope(D, kind) {
    var set = {}, i;
    if (kind === 'path' && D.pathArr) D.pathArr.forEach(function (g) { set[g] = 1; });
    else if (kind === 'sel' && D.selId && D.G) {
      var c = D.nid.indexOf(D.selId); set[c] = 1;
      D.G.edges.forEach(function (e) { if (e[0] === c) set[e[1]] = 1; else if (e[1] === c) set[e[0]] = 1; });
    } else if (D.mode === 'ego' && D.ego) D.ego.idx.forEach(function (g) { set[g] = 1; });
    else for (i = 0; i < D.n; i++) if (D.domFilter < 0 || D.ndom[i] === D.domFilter) set[i] = 1;
    var nodes = Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
    var edges = [];
    D.G.edges.forEach(function (e) { if (set[e[0]] && set[e[1]]) { var t = types(e[2], D.etOn); if (t.length) edges.push([e[0], e[1], t, e[3]]); } });
    return { nodes: nodes, edges: edges };
  }
  function pack(D, sc, sep) {
    var meta = { license: 'CC BY-SA 4.0', note: LIC + location.origin + location.pathname, built: D.G.built };
    return {
      meta: meta,
      nodes: sc.nodes.map(function (g) { return { id: D.nid[g], title: D.ntitle[g], domain: D.doms[D.ndom[g]].n, degree: D.ndeg[g], url: 'article.html#' + D.nid[g] }; }),
      edges: sc.edges.map(function (e) { return { source: D.nid[e[0]], target: D.nid[e[1]], types: e[2].map(function (t) { return TN[t]; }), weight: e[3] }; })
    };
  }
  function save(name, blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }
  function textBlob(t, type) { return new Blob([t], { type: type + ';charset=utf-8' }); }
  // --- ZIP (stored, no compression) ---
  var CT; function crc(b) { if (!CT) { CT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CT[n] = c >>> 0; } } var c2 = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c2 = CT[(c2 ^ b[i]) & 255] ^ (c2 >>> 8); return (c2 ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], cen = [], off = 0;
    function u16(v) { return [v & 255, v >>> 8 & 255]; } function u32(v) { return [v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255]; }
    files.forEach(function (f) {
      var nm = enc.encode(f[0]), d = enc.encode(f[1]), cr = crc(d);
      var lh = new Uint8Array([0x50, 0x4b, 3, 4, 20, 0, 0, 8, 0, 0, 0, 0, 33, 0].concat(u32(cr), u32(d.length), u32(d.length), u16(nm.length), [0, 0]));
      parts.push(lh, nm, d);
      cen.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0, 20, 0, 0, 8, 0, 0, 0, 0, 33, 0].concat(u32(cr), u32(d.length), u32(d.length), u16(nm.length), [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], u32(off))), nm);
      off += lh.length + nm.length + d.length;
    });
    var cs = 0; cen.forEach(function (p) { cs += p.length; });
    var end = new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0].concat(u16(files.length), u16(files.length), u32(cs), u32(off), [0, 0]));
    return new Blob(parts.concat(cen, [end]), { type: 'application/zip' });
  }
  function graphml(P) {
    var s = '<?xml version="1.0" encoding="UTF-8"?>\n<!-- ' + esc(P.meta.note) + ' -->\n<graphml xmlns="http://graphml.graphdrawing.org/xmlns">\n<key id="t" for="node" attr.name="title" attr.type="string"/><key id="d" for="node" attr.name="domain" attr.type="string"/><key id="k" for="edge" attr.name="types" attr.type="string"/><key id="w" for="edge" attr.name="weight" attr.type="double"/>\n<graph id="alexandria" edgedefault="undirected">\n';
    P.nodes.forEach(function (n) { s += '<node id="' + esc(n.id) + '"><data key="t">' + esc(n.title) + '</data><data key="d">' + esc(n.domain) + '</data></node>\n'; });
    P.edges.forEach(function (e, i) { s += '<edge id="e' + i + '" source="' + esc(e.source) + '" target="' + esc(e.target) + '"><data key="k">' + esc(e.types.join(',')) + '</data><data key="w">' + e.weight + '</data></edge>\n'; });
    return s + '</graph>\n</graphml>\n';
  }
  function gexf(P) {
    var s = '<?xml version="1.0" encoding="UTF-8"?>\n<gexf xmlns="http://gexf.net/1.3" version="1.3"><meta><creator>Alexandria</creator><description>' + esc(P.meta.note) + '</description></meta><graph defaultedgetype="undirected"><attributes class="node"><attribute id="0" title="domain" type="string"/></attributes><nodes>\n';
    P.nodes.forEach(function (n) { s += '<node id="' + esc(n.id) + '" label="' + esc(n.title) + '"><attvalues><attvalue for="0" value="' + esc(n.domain) + '"/></attvalues></node>\n'; });
    s += '</nodes><edges>\n'; P.edges.forEach(function (e, i) { s += '<edge id="' + i + '" source="' + esc(e.source) + '" target="' + esc(e.target) + '" weight="' + e.weight + '" label="' + esc(e.types.join(',')) + '"/>\n'; });
    return s + '</edges></graph></gexf>\n';
  }
  function cyto(P) { return JSON.stringify({ meta: P.meta, elements: { nodes: P.nodes.map(function (n) { return { data: { id: n.id, label: n.title, domain: n.domain, degree: n.degree } }; }), edges: P.edges.map(function (e, i) { return { data: { id: 'e' + i, source: e.source, target: e.target, types: e.types.join(','), weight: e.weight } }; }) } }); }
  function svg(D, sc) {
    var NZ = window.__netz, r = D.cv.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height), pos = {};
    var ids = sc.nodes.map(function (g) { return D.nid[g]; });
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><title>Alexandria Knowledge network</title><desc>' + esc(LIC + location.origin + location.pathname) + '</desc><rect width="100%" height="100%" fill="' + esc(D.COL.bg) + '"/>';
    sc.nodes.forEach(function (g) { var p = NZ.screen(D.nid[g]); if (p) pos[g] = { x: p.x - r.left, y: p.y - r.top }; });
    s += '<g stroke="' + esc(D.COL.mut) + '" stroke-opacity=".35" stroke-width="1">';
    sc.edges.forEach(function (e) { var a = pos[e[0]], b = pos[e[1]]; if (a && b) s += '<line x1="' + a.x.toFixed(1) + '" y1="' + a.y.toFixed(1) + '" x2="' + b.x.toFixed(1) + '" y2="' + b.y.toFixed(1) + '"/>'; });
    s += '</g>';
    sc.nodes.forEach(function (g) { var p = pos[g]; if (p) s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (2 + Math.min(6, D.ndeg[g] / 3)).toFixed(1) + '" fill="' + esc(D.nodeColor(g)) + '"><title>' + esc(D.ntitle[g]) + '</title></circle>'; });
    return s + '</svg>\n';
  }
  function png(D) {
    var cv = D.cv, W = cv.width, H = cv.height, o = document.createElement('canvas'); o.width = W; o.height = H + 34;
    var c = o.getContext('2d'); c.fillStyle = D.COL.bg; c.fillRect(0, 0, o.width, o.height); c.drawImage(cv, 0, 0);
    c.fillStyle = D.COL.text; c.font = '14px sans-serif'; c.fillText('Alexandria Knowledge network, ' + (D.G.built || '') + ' - CC BY-SA 4.0 - ' + location.host + location.pathname, 10, H + 22);
    o.toBlob(function (b) { if (b) save('alexandria-network.png', b); });
  }
  function run() {
    var NZ = window.__netz; if (!NZ || !NZ.ready) return;
    var D = NZ.data(), fmt = $('nzx-fmt').value, kind = $('nzx-scope').value, sc = scope(D, kind), P = pack(D, sc), base = 'alexandria-network';
    $('nzx-info').textContent = sc.nodes.length + ' nodes, ' + sc.edges.length + ' connections';
    if (fmt === 'json') save(base + '.json', textBlob(JSON.stringify(P, null, 1), 'application/json'));
    else if (fmt === 'csv') {
      var nr = ['id,title,domain,degree,url'].concat(P.nodes.map(function (n) { return [n.id, n.title, n.domain, n.degree, n.url].map(csvCell).join(','); })).join('\r\n') + '\r\n';
      var er = ['source,target,types,weight'].concat(P.edges.map(function (e) { return [e.source, e.target, e.types.join('|'), e.weight].map(csvCell).join(','); })).join('\r\n') + '\r\n';
      save(base + '-csv.zip', zip([['nodes.csv', '\ufeff' + nr], ['edges.csv', '\ufeff' + er], ['LICENSE.txt', P.meta.note + '\r\n']]));
    }
    else if (fmt === 'graphml') save(base + '.graphml', textBlob(graphml(P), 'application/xml'));
    else if (fmt === 'gexf') save(base + '.gexf', textBlob(gexf(P), 'application/xml'));
    else if (fmt === 'cyto') save(base + '-cytoscape.json', textBlob(cyto(P), 'application/json'));
    else if (fmt === 'svg') save(base + '.svg', textBlob(svg(D, sc), 'image/svg+xml'));
    else if (fmt === 'png') png(D);
  }
  function init() {
    var b = $('nzx-go'); if (!b) return;
    b.addEventListener('click', run);
    $('nzx-link').addEventListener('click', function () { var u = window.__netz && window.__netz.share ? window.__netz.share() : location.href; try { navigator.clipboard.writeText(u).then(function () { $('nzx-info').textContent = 'Link copied'; }); } catch (e) { $('nzx-info').textContent = u; } });
    $('nzx-cite').addEventListener('click', function () { var t = 'Alexandria, Knowledge network (as of ' + (window.__netz ? window.__netz.data().G.built : '') + '). Text and data: CC BY-SA 4.0. ' + location.origin + location.pathname; try { navigator.clipboard.writeText(t).then(function () { $('nzx-info').textContent = 'Citation copied'; }); } catch (e) { $('nzx-info').textContent = t; } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
