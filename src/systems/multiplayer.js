import * as THREE from 'three';
import { Peer } from 'peerjs';
import { createSignTexture } from '../engine/textures.js';

const ROOM_PREFIX = 'ojol2099-';

/**
 * Multiplayer Online P2P Real-Time (GRATIS, tanpa server berbayar, jalan di GitHub Pages!)
 * Menggunakan PeerJS (WebRTC DataChannel).
 * - Host membuat kode room 4 digit -> semua player lain gabung ke kode yang sama.
 * - Host me-relay posisi agar 2–6+ driver di PC/HP berbeda saling melihat di 3D & Mini-Map!
 */
export function createMultiplayerSystem(scene, state, onEvent) {
  let peer = null;
  let isHost = false;
  let roomCode = '';
  let myId = '';
  let sendTimer = 0;

  const hostConnections = new Map(); // peerId -> DataConnection (hanya di Host)
  let connToHost = null; // DataConnection (hanya di Guest)

  // Remote player state + 3D rigs
  const remotes = new Map(); // peerId -> { data, group, labelSprite, lastSeen }

  function makeRemoteRig(info) {
    const g = new THREE.Group();
    const bikeMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.7 });
    const jacketMat = new THREE.MeshStandardMaterial({ color: info.jacketColor || '#38bdf8', roughness: 0.6 });
    const boxMat = new THREE.MeshStandardMaterial({ color: info.boxColor || '#a855f7', roughness: 0.4 });
    const helmMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.15, metalness: 0.5 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 1.76), bikeMat);
    chassis.position.y = 0.5;
    g.add(chassis);

    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.36), bikeMat);
    shield.position.set(0, 0.84, 0.62);
    shield.rotation.x = -0.2;
    g.add(shield);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.32), jacketMat);
    torso.position.set(0, 1.24, -0.06);
    torso.rotation.x = 0.22;
    g.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), helmMat);
    head.position.set(0, 1.72, 0.06);
    g.add(head);

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.5, 0.46), boxMat);
    box.position.set(0, 1.2, -0.7);
    g.add(box);

    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.13, 10), new THREE.MeshBasicMaterial({ color: '#e0f2fe' }));
    hl.position.set(0, 1.02, 0.84);
    g.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.08), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
    tl.position.set(0, 0.82, -0.92);
    g.add(tl);

    // Floating driver nameplate
    const tex = createSignTexture(String(info.name || 'Driver').slice(0, 12), 'ONLINE', '#0f172a', '#00f0ff');
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sprite.position.set(0, 2.45, 0);
    sprite.scale.set(2.3, 0.72, 1);
    g.add(sprite);

    scene.add(g);
    return { g, jacketMat, boxMat };
  }

  function removeRemote(id) {
    const r = remotes.get(id);
    if (!r) return;
    scene.remove(r.group);
    remotes.delete(id);
    syncRemoteArray();
  }

  function syncRemoteArray() {
    state.remotePlayers = Array.from(remotes.values()).map((r) => ({
      id: r.id,
      name: r.data.name,
      x: r.data.x,
      z: r.data.z,
      heading: r.data.heading
    }));
    onEvent?.({ type: 'roster', count: remotes.size, roomCode, isHost, names: state.remotePlayers.map((p) => p.name) });
  }

  function applyRemotePacket(senderId, payload) {
    if (!senderId || senderId === myId || !payload) return;
    if (payload.type === 'horn') {
      onEvent?.({ type: 'horn', name: payload.name || 'Driver lain' });
      return;
    }
    if (payload.type !== 'state') return;

    let entry = remotes.get(senderId);
    if (!entry) {
      const rig = makeRemoteRig(payload);
      entry = {
        id: senderId,
        data: { ...payload },
        group: rig.g,
        jacketMat: rig.jacketMat,
        boxMat: rig.boxMat,
        lastSeen: performance.now()
      };
      entry.group.position.set(payload.x || 0, 0, payload.z || 0);
      entry.group.rotation.y = payload.heading || 0;
      remotes.set(senderId, entry);
      onEvent?.({ type: 'join', name: payload.name || 'Driver' });
      syncRemoteArray();
    } else {
      entry.data = { ...entry.data, ...payload };
      entry.lastSeen = performance.now();
      if (payload.jacketColor) entry.jacketMat.color.set(payload.jacketColor);
      if (payload.boxColor) entry.boxMat.color.set(payload.boxColor);
    }
  }

  function broadcastFromHost(senderId, packet) {
    for (const [pid, conn] of hostConnections.entries()) {
      if (pid === senderId || !conn.open) continue;
      try {
        conn.send({ senderId, packet });
      } catch {
        // Ignore broken channel
      }
    }
  }

  function getLocalPacket() {
    return {
      type: 'state',
      name: state.save.driverName || 'Raka',
      x: Math.round(state.player.x * 100) / 100,
      z: Math.round(state.player.z * 100) / 100,
      heading: Math.round(state.player.heading * 100) / 100,
      lean: Math.round((state.player.lean || 0) * 100) / 100,
      jacketColor: state.save.jacketColor || '#16a34a',
      boxColor: state.save.boxColor || '#22c55e'
    };
  }

  function sendPacket(packet) {
    if (isHost) {
      broadcastFromHost(myId, packet);
    } else if (connToHost && connToHost.open) {
      try {
        connToHost.send({ senderId: myId, packet });
      } catch {
        // Ignore transient disconnect
      }
    }
  }

  function leave() {
    hostConnections.forEach((c) => { try { c.close(); } catch {} });
    hostConnections.clear();
    if (connToHost) { try { connToHost.close(); } catch {} connToHost = null; }
    if (peer) { try { peer.destroy(); } catch {} peer = null; }
    Array.from(remotes.keys()).forEach((id) => removeRemote(id));
    isHost = false;
    roomCode = '';
    myId = '';
    onEvent?.({ type: 'status', text: 'Offline (Solo)', roomCode: '', isHost: false });
  }

  function createRoom() {
    leave();
    const code = String(1000 + Math.floor(Math.random() * 9000));
    roomCode = code;
    isHost = true;
    const hostPeerId = `${ROOM_PREFIX}${code}`;

    onEvent?.({ type: 'status', text: `Membuat room ${code}…`, roomCode: code, isHost: true });
    peer = new Peer(hostPeerId);

    peer.on('open', (id) => {
      myId = id;
      onEvent?.({ type: 'status', text: `Host Room #${code}`, roomCode: code, isHost: true });
      syncRemoteArray();
    });

    peer.on('connection', (conn) => {
      conn.on('open', () => {
        hostConnections.set(conn.peer, conn);
      });
      conn.on('data', (msg) => {
        if (!msg || !msg.packet) return;
        const sid = msg.senderId || conn.peer;
        applyRemotePacket(sid, msg.packet);
        broadcastFromHost(sid, msg.packet);
      });
      conn.on('close', () => {
        hostConnections.delete(conn.peer);
        removeRemote(conn.peer);
      });
    });

    peer.on('error', (err) => {
      onEvent?.({ type: 'error', text: `Gagal buat room: ${err.type || err.message}` });
    });
  }

  function joinRoom(inputCode) {
    const clean = String(inputCode || '').replace(/\D/g, '').slice(0, 6);
    if (!clean) {
      onEvent?.({ type: 'error', text: 'Masukkan kode room 4 digit!' });
      return;
    }
    leave();
    roomCode = clean;
    isHost = false;

    onEvent?.({ type: 'status', text: `Menghubungkan ke #${clean}…`, roomCode: clean, isHost: false });
    peer = new Peer();

    peer.on('open', (id) => {
      myId = id;
      connToHost = peer.connect(`${ROOM_PREFIX}${clean}`, { reliable: false });
      connToHost.on('open', () => {
        onEvent?.({ type: 'status', text: `Terhubung di Room #${clean}`, roomCode: clean, isHost: false });
        sendPacket(getLocalPacket());
      });
      connToHost.on('data', (msg) => {
        if (!msg || !msg.packet) return;
        applyRemotePacket(msg.senderId, msg.packet);
      });
      connToHost.on('close', () => {
        onEvent?.({ type: 'status', text: 'Terputus dari host', roomCode: '', isHost: false });
        Array.from(remotes.keys()).forEach((rid) => removeRemote(rid));
      });
    });

    peer.on('error', (err) => {
      onEvent?.({ type: 'error', text: `Gagal gabung #${clean}: ${err.type || err.message}` });
    });
  }

  function notifyHorn() {
    if (!roomCode) return;
    sendPacket({ type: 'horn', name: state.save.driverName || 'Raka' });
  }

  function update(dt) {
    if (!roomCode) return;
    sendTimer -= dt;
    if (sendTimer <= 0) {
      sendTimer = 0.085; // ~12 Hz lightweight sync
      sendPacket(getLocalPacket());
    }

    const now = performance.now();
    for (const [id, entry] of remotes.entries()) {
      if (now - entry.lastSeen > 12000) {
        removeRemote(id);
        continue;
      }
      entry.group.position.x = THREE.MathUtils.lerp(entry.group.position.x, entry.data.x, Math.min(1, dt * 10));
      entry.group.position.z = THREE.MathUtils.lerp(entry.group.position.z, entry.data.z, Math.min(1, dt * 10));
      // Smooth heading lerp
      let dh = entry.data.heading - entry.group.rotation.y;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      entry.group.rotation.y += dh * Math.min(1, dt * 10);
      entry.group.rotation.z = -(entry.data.lean || 0);
    }

    // Keep mini-map positions fresh
    state.remotePlayers = Array.from(remotes.values()).map((r) => ({
      id: r.id,
      name: r.data.name,
      x: r.group.position.x,
      z: r.group.position.z,
      heading: r.group.rotation.y
    }));
  }

  return { createRoom, joinRoom, leave, notifyHorn, update, isConnected: () => Boolean(roomCode) };
}
