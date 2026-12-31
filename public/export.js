// Portable 2D scenes. The background is the clean plan, without UI labels.
(() => {
  const P = 18, centre = q => ({ x: q.x + .5, y: q.y + .5 });
  const runs = (map, match) => {
    const result = [];
    map.tiles.forEach((row, y) => {
      for (let x = 0; x < row.length;) {
        if (!match(row[x], x, y)) { x++; continue; }
        const start = x++;
        while (x < row.length && match(row[x], x, y)) x++;
        result.push({ x: start, y, w: x - start, h: 1 });
      }
    });
    return result;
  };
  function vtt(map, png) {
    const nav = indoors.navigation(map), look = looks.look(map.kind, map.era, map);
    const walls = test => runs(map, test).map(({ x, y, w }) => [
      { x, y }, { x: x + w, y }, { x: x + w, y: y + 1 }, { x, y: y + 1 }, { x, y }
    ]);
    const portals = nav.doors.map(d => {
      const { x, y } = centre(d), a = d.axis === 'x' ? .5 : 0, b = .5 - a;
      return { position: { x, y }, bounds: [{ x: x - a, y: y - b }, { x: x + a, y: y + b }],
        rotation: a ? 0 : Math.PI / 2, closed: true, freestanding: false };
    });
    const lights = map.props.filter(p => indoors.LIGHTS[p.piece]).map(p => {
      const [, intensity, range, colour = look.light] = indoors.LIGHTS[p.piece];
      return { position: { x: p.x + p.w / 2, y: p.y + p.h / 2 }, intensity, range, shadows: true, color: 'ff' + colour.slice(1) };
    });
    return { format: 0.2, resolution: { map_origin: { x: 0, y: 0 }, map_size: { x: map.width, y: map.height }, pixels_per_grid: P },
      image: png, line_of_sight: walls(v => v === T.WALL), objects_line_of_sight: walls(v => v === T.TREE), portals,
      environment: { baked_lighting: false, ambient_light: 'ffffffff' }, lights };
  }

  function scenes(map, png) {
    const nav = indoors.navigation(map), layers = [{ name: 'Plan', id: 1, type: 'imagelayer', image: 'plan.png', x: 0, y: 0, opacity: 1, visible: true }];
    const scene = ['[gd_scene load_steps=2 format=3]', '[ext_resource type="Texture2D" path="plan.png" id="1_plan"]',
      '[node name="Interior" type="Node2D"]', '[node name="Plan" type="Sprite2D" parent="."]\ntexture = ExtResource("1_plan")\ncentered = false',
      '[node name="Walls" type="StaticBody2D" parent="."]'];
    let serial = 1;
    const group = (name, list) => {
      const objects = list.map(q => {
        const id = serial++, x = q.x * P, y = q.y * P, width = (q.w || 1) * P, height = (q.h || 1) * P;
        const type = String(q.type || q.kind || q.piece || name).replace(/[^a-zA-Z0-9_ -]/g, '_');
        if (name === 'Collision') scene.push(`[node name="Block${id}" type="CollisionPolygon2D" parent="Walls"]
position = Vector2(${x}, ${y})
polygon = PackedVector2Array(0, 0, ${width}, 0, ${width}, ${height}, 0, ${height})`);
        else scene.push(`[node name="${name}_${id}" type="Marker2D" parent="."]
position = Vector2(${x + width / 2}, ${y + height / 2})
metadata/kind = "${type}"
metadata/cell = Vector2i(${q.x}, ${q.y})`);
        const properties = Object.entries(q).filter(([k, v]) => ['id', 'to', 'turn', 'axis', 'closed', 'used'].includes(k) && v !== undefined)
          .map(([name, value]) => ({ name, type: 'string', value: String(value) }));
        return { id, name: type, type, x, y, width, height, rotation: 0, properties, visible: true };
      });
      layers.push({ id: layers.length + 1, type: 'objectgroup', x: 0, y: 0, opacity: 1, visible: false, name, objects });
    };
    group('Collision', runs(map, (v, x, y) => !WALKABLE.has(v) || indoors.closed(map, x, y)));
    group('Rooms', nav.rooms);
    group('Doors', nav.doors);
    group('Exits', nav.exits);
    group('Spots', nav.spots.filter(s => !s.up));
    group('Players', map.players.map(([x, y]) => ({ x, y })));
    group('Events', map.events || []);
    const tiled = { type: 'map', version: '1.10', orientation: 'orthogonal', renderorder: 'right-down', infinite: false,
      width: map.width, height: map.height, tilewidth: P, tileheight: P, nextlayerid: layers.length + 1, nextobjectid: serial, tilesets: [], layers };
    return zip({ 'plan.png': Uint8Array.from(atob(png), c => c.charCodeAt(0)), 'interior.tmj': JSON.stringify(tiled),
      'interior.tscn': scene.join('\n\n') + '\n', 'floor.json': JSON.stringify({ ...map, navigation: nav, tileNames: Object.keys(T) }) });
  }

  // Stored ZIP entries. The PNG is already compressed. Names are fixed ASCII.
  function zip(files) {
    const parts = [], directory = [], encode = s => new TextEncoder().encode(s);
    const header = length => new DataView(new ArrayBuffer(length));
    let offset = 0, size = 0;
    for (const [name, content] of Object.entries(files)) {
      const file = encode(name), bytes = typeof content === 'string' ? encode(content) : content;
      let crc = -1;
      for (const byte of bytes) {
        crc ^= byte;
        for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
      }
      const local = header(30), entry = header(46);
      local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(12, 33, true);
      local.setUint32(14, ~crc, true); local.setUint32(18, bytes.length, true); local.setUint32(22, bytes.length, true);
      local.setUint16(26, file.length, true);
      entry.setUint32(0, 0x02014b50, true); entry.setUint16(4, 20, true);
      new Uint8Array(entry.buffer).set(new Uint8Array(local.buffer, 4), 6);
      entry.setUint32(42, offset, true);
      parts.push(local, file, bytes); directory.push(entry, file);
      offset += 30 + file.length + bytes.length; size += 46 + file.length;
    }
    const end = header(22);
    end.setUint32(0, 0x06054b50, true);
    for (const i of [8, 10]) end.setUint16(i, directory.length / 2, true);
    end.setUint32(12, size, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...directory, end], { type: 'application/zip' });
  }
  Object.assign(indoors, { vtt, scenes });
})();
