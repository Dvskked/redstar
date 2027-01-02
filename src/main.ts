import { Engine } from './core/Engine';
import { ChunkManager } from './core/ChunkManager';
import { CityBuilder } from './world/CityBuilder';
import { TrafficSystem } from './world/TrafficSystem';
import { Minimap } from './world/Minimap';
import { createChameleonRig } from './entities/chameleonRig';
import { PlayerController } from './entities/PlayerController';
import { Pedestrians } from './entities/Pedestrians';
import { Hud } from './ui/Hud';
import { MapModal } from './ui/MapModal';
import { DibModal } from './ui/DibModal';
import { SettingsModal } from './ui/SettingsModal';
import { PhoneModal } from './ui/PhoneModal';
import { POIS } from './world/cityData';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const engine = new Engine(canvas);
const chunks = new ChunkManager(2);
const city = new CityBuilder(engine.scene, chunks);

const andresRig = createChameleonRig({ bodyColor: 0x3a7ca5, accentColor: 0x7ff3ff, headColor: 0x4a90b8, scale: 1, badge: true });
engine.scene.add(andresRig.group);
const player = new PlayerController(andresRig, engine.input, engine.camera, city.colliders);

const pedestrians = new Pedestrians(engine.scene, 90);
const traffic = new TrafficSystem(engine.scene);
const hud = new Hud();
const minimap = new Minimap(document.getElementById('minimap') as HTMLCanvasElement);
const mapModal = new MapModal();
const dibModal = new DibModal();
const settings = new SettingsModal();
const phone = new PhoneModal();

chunks.update(player.position.x, player.position.z);
city.syncVisibility(chunks);

let worldMinutes = 6 * 60; // 06:00
const MINUTES_PER_SECOND = 1;
let missionAccepted = false;
const inspectedPois = new Set<string>();
let nightMode = false;

function applySettings(): void {
  const s = settings.settings;
  engine.applyQuality(s.quality);
  player.sensitivity = s.sensitivity;
  chunks.setRadius(s.quality === 'low' ? 1 : s.quality === 'high' ? 3 : 2);
  chunks.update(player.position.x, player.position.z);
  city.syncVisibility(chunks);
  if (nightMode) {
    (engine.scene.background as any).setHex(0x050913);
    engine.fog.color.setHex(0x0a1022);
    engine.fog.density = Math.max(engine.fog.density, 0.004);
    engine.sun.intensity = 0.25;
  }
}
settings.onApply = applySettings;
settings.onResetPosition = () => { player.resetPosition(); };
applySettings();

function setNightMode(on: boolean): void {
  nightMode = on;
  if (on) {
    (engine.scene.background as any).setHex(0x050913);
    engine.fog.color.setHex(0x0a1022);
    engine.fog.density = Math.max(engine.fog.density, 0.004);
    engine.sun.intensity = 0.25;
  } else {
    (engine.scene.background as any).setHex(0x0b111e);
    engine.fog.color.setHex(0x1a1f4d);
    engine.sun.intensity = 1.0;
    applySettings();
  }
}

phone.onSelectPoi = (id: string) => {
  const poi = POIS.find(p => p.id === id);
  if (poi) player.state.objective = `GPS: dirígete a ${poi.name}.`;
};
phone.onQuick = (action: string) => {
  if (action === 'toggle-camera') player.mode = player.mode === 'follow' ? 'tactical' : 'follow';
  else if (action === 'daynight') setNightMode(!nightMode);
  else if (action === 'open-settings') { phone.hide(); settings.show(); }
  else if (action === 'reset-pos') player.resetPosition();
};

function onAcceptMission(): void {
  if (missionAccepted) return;
  missionAccepted = true;
  player.state.clues = 0;
  player.state.objective = 'Inspecciona el Estadio, Parque García Rovira y la Estación Metrolínea.';
  hud.setCase('RS-01 / Operación Horizonte (ACTIVO)');
}

function handleInteraction(): void {
  const poi = player.state.nearPoi;
  if (!poi) return;
  if (poi.id === 'dib') { dibModal.show(player.state, onAcceptMission); return; }
  if (missionAccepted && !inspectedPois.has(poi.id)) {
    const missionPois = ['estadio', 'garcia', 'metro'];
    if (missionPois.indexOf(poi.id) !== -1) {
      inspectedPois.add(poi.id);
      player.state.clues = inspectedPois.size;
      player.state.money += 50000;
      player.state.objective = player.state.clues >= 3
        ? 'Pistas completas. Regresa a la Sede DIB para el informe final.'
        : `Pista registrada en ${poi.name}. (${player.state.clues}/3)`;
      return;
    }
  }
  if (poi.id === 'casa') player.state.objective = 'Casa de Andrés. Punto seguro para reagrupar.';
  else if (poi.id === 'flora') player.state.objective = 'Parque La Flora: zona tranquila, sin actividad sospechosa.';
  else if (poi.id === 'cabecera') player.state.objective = 'CC Cabecera: flujo civil normal. Mantén perfil bajo.';
  else if (poi.id === 'mirador') player.state.objective = 'Mirador: buena visual para planear la ruta.';
  else player.state.objective = `Inspeccionando ${poi.name}...`;
}

let mapRefresh = 0;
let trafficHitCooldown = 0;
engine.onUpdate((dt) => {
  // Hotkeys
  if (engine.input.pressed('m')) {
    if (dibModal.open) dibModal.hide();
    settings.hide(); phone.hide();
    mapModal.toggle(player.position.x, player.position.z);
    if (mapModal.open) { mapModal.setPlayer(player.position.x, player.position.z); mapModal.render(); }
  }
  if (engine.input.pressed('t')) {
    if (mapModal.open) mapModal.hide();
    if (dibModal.open) dibModal.hide();
    settings.hide();
    phone.toggle();
  }
  if (engine.input.pressed('escape') || engine.input.pressed('o')) {
    if (mapModal.open) { mapModal.hide(); }
    else if (dibModal.open) { dibModal.hide(); }
    else if (phone.open) { phone.hide(); }
    else { settings.toggle(); }
  }
  if (engine.input.pressed('e') && !mapModal.open && !settings.open && !phone.open) {
    if (dibModal.open) dibModal.hide(); else handleInteraction();
  }

  const uiBlocking = mapModal.open || dibModal.open || settings.open; // phone does NOT block gameplay
  if (!uiBlocking) player.update(dt);
  else player.rig.update(dt, 0, true);

  chunks.update(player.position.x, player.position.z);
  traffic.update(dt, engine.time);
  pedestrians.update(dt);

  // Traffic hit damage
  if (trafficHitCooldown > 0) trafficHitCooldown -= dt;
  if (trafficHitCooldown <= 0) {
    const hitSpeed = traffic.hitTest(player.position.x, player.position.z, 0.9);
    if (hitSpeed > 2) { player.applyDamage(18 + hitSpeed * 1.2); trafficHitCooldown = 1.0; }
  }

  worldMinutes += dt * MINUTES_PER_SECOND;
  if (worldMinutes >= 24 * 60) worldMinutes -= 24 * 60;

  hud.update(player.state, worldMinutes);
  minimap.render(player.position.x, player.position.z, player.rig.rotationY);
  phone.setContext(player.state, missionAccepted);

  if (mapModal.open) {
    mapRefresh -= dt;
    if (mapRefresh <= 0) { mapRefresh = 0.2; mapModal.setPlayer(player.position.x, player.position.z); mapModal.render(); }
  } else { mapRefresh = 0; }
});

(window as unknown as { redstar: unknown }).redstar = { engine, player, chunks, settings };
engine.start();
console.log('RED STAR DIB — build pulido. WASD mover, E interactuar, M mapa, T teléfono, ESC/O ajustes, C cámara.');
