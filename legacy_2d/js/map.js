/**
 * RED STAR - Bucaramanga unificada, interiores, NPCs y puntos de interés
 * Expone window.MapManager / window.GameMap y window.RedStar.map.
 * Sin assets externos.
 */

(function () {
  'use strict';

  // ----------------------------------------------------------
  // Paleta base
  // ----------------------------------------------------------
  const CITY_THEME = {
    background: '#0a1220',
    floorA: '#121b2a',
    floorB: '#162032',
    road: '#2b3648',
    roadLine: 'rgba(190, 220, 240, 0.28)',
    accent: '#6fe7ff',
    building: '#1e2d42',
    buildingStroke: '#3d5d80',
    park: '#173326',
    parkStroke: '#34785b',
    plaza: '#2b2f36',
    label: 'rgba(215, 227, 242, 0.6)'
  };

  const INTERIOR_THEMES = {
    dib: { background: '#0b1320', floorA: '#131e30', floorB: '#17243a', accent: '#6fe7ff', building: '#22344e', buildingStroke: '#4b7098', park: '#152a30', parkStroke: '#2d6f7a', plaza: '#263445', road: '#263445', roadLine: 'rgba(111,231,255,0.2)', label: 'rgba(215,227,242,0.65)' },
    casa_andres: { background: '#100f16', floorA: '#1d1b26', floorB: '#23202d', accent: '#ff8b8b', building: '#332d3d', buildingStroke: '#594c65', park: '#1e3028', parkStroke: '#456b54', plaza: '#332d3d', road: '#332d3d', roadLine: 'rgba(255,180,180,0.15)', label: 'rgba(230,220,230,0.65)' },
    bar: { background: '#120e10', floorA: '#241a1c', floorB: '#2b1e21', accent: '#ffb87a', building: '#3d2a28', buildingStroke: '#755046', park: '#242b1e', parkStroke: '#5a6a44', plaza: '#3d2a28', road: '#3d2a28', roadLine: 'rgba(255,200,150,0.15)', label: 'rgba(245,225,210,0.65)' },
    estacion_tren: { background: '#0d1218', floorA: '#1a222b', floorB: '#202a34', accent: '#9ad0a8', building: '#2c3a46', buildingStroke: '#577283', park: '#1c3028', parkStroke: '#4d8262', plaza: '#2c3a46', road: '#2c3a46', roadLine: 'rgba(154,208,168,0.18)', label: 'rgba(220,235,228,0.65)' },
    aeropuerto: { background: '#0a1018', floorA: '#16212d', floorB: '#1c2836', accent: '#8fd3ff', building: '#25384b', buildingStroke: '#4f7596', park: '#1a2d33', parkStroke: '#3d7580', plaza: '#25384b', road: '#25384b', roadLine: 'rgba(143,211,255,0.2)', label: 'rgba(220,235,250,0.65)' },
    casa_sospechoso: { background: '#130f0e', floorA: '#251e19', floorB: '#2b231d', accent: '#ffd38a', building: '#3e3126', buildingStroke: '#755a43', park: '#262b1d', parkStroke: '#5f6b43', plaza: '#3e3126', road: '#3e3126', roadLine: 'rgba(255,211,138,0.15)', label: 'rgba(245,230,210,0.65)' },
    hospital: { background: '#0d151c', floorA: '#182730', floorB: '#1d2f39', accent: '#8fe7d0', building: '#2b3d48', buildingStroke: '#537b86', park: '#183b34', parkStroke: '#3c8b74', plaza: '#2b3d48', road: '#2b3d48', roadLine: 'rgba(143,231,208,0.2)', label: 'rgba(225,245,240,0.7)' }
  };

  const NPC_STYLES = {
    dib: { coat: '#153252', coatLight: '#285886', outline: '#6fe7ff', accent: '#6fe7ff' },
    civil: { coat: '#303d4e', coatLight: '#46586e', outline: '#9fb8cf', accent: '#b6d4ea' },
    policia: { coat: '#1b2c4b', coatLight: '#2e4b78', outline: '#7fbaff', accent: '#c8e4ff', hat: 'police', badge: true },
    vendedor: { coat: '#4b3826', coatLight: '#6d5236', outline: '#ffb87a', accent: '#ffd38a', hat: 'cap', bag: true, vest: true },
    sospechoso: { coat: '#3b2a2b', coatLight: '#5b3d3e', outline: '#d35a5a', accent: '#ff8b8b' },
    testigo: { coat: '#26423b', coatLight: '#3c6156', outline: '#9ad0a8', accent: '#c9f0d4', bag: true },
    informante: { coat: '#3a2f20', coatLight: '#5d4a31', outline: '#ffb87a', accent: '#ffd38a' }
  };

  // Paletas de ropa / accesorios para la vida urbana
  const CIVIL_COATS = [
    ['#303d4e', '#46586e'], ['#3c3346', '#5b4e69'], ['#243f3b', '#396158'],
    ['#4a3438', '#6b4c51'], ['#3a4230', '#566147'], ['#2c3a50', '#435875'],
    ['#4a3e2e', '#6a5943'], ['#33333c', '#4c4d59'], ['#264049', '#3d6470']
  ];
  const CIVIL_SKINS = ['#e0bfa2', '#cfa383', '#b98a68', '#f0d2b8', '#9c7254'];
  const CIVIL_HAIRS = ['#171920', '#2c211c', '#4a3426', '#6b5640', '#1d2430', '#8b7a68'];

  // ----------------------------------------------------------
  // BUCARAMANGA GEOGRÁFICA (12000 x 9600)
  // Ejes diferenciados (Cra 15, Cra 27/Ak 27, Cra 33, Cl 9,
  // Cl 32/34/35/36, Cl 45, Cl 56, Cl 70), centro histórico denso,
  // Cabecera/Sotomayor amplia, corredores verdes, Viaducto Provincial
  // al suroccidente y vía elevada a Morrorico/Pamplona al oriente.
  // ----------------------------------------------------------
  const CITY_WIDTH = 14000;
  const CITY_HEIGHT = 10800;

  // x / y = borde superior-izquierdo de la calzada; width = ancho real
  // Red vial de escala urbana: carreras 1–39, 42 y 45; ejes metropolitanos 48–60.
  // La separación varía ligeramente para evitar una cuadrícula artificial.
  const CAREER_NUMBERS = Array.from({ length: 39 }, (_, i) => i + 1).concat([42, 45, 48, 50, 52, 55, 60]);
  function interpolateRoad(number, anchors) {
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i], b = anchors[i + 1];
      if (number >= a[0] && number <= b[0]) {
        const t = (number - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * t;
      }
    }
    const last = anchors[anchors.length - 1];
    return last[1] + (number - last[0]) * 235;
  }
  const CAREER_ANCHORS = [[1, 360], [15, 2480], [21, 3560], [27, 4680], [33, 5960], [42, 7860], [45, 8500], [48, 9300], [60, 12120]];
  const VERTICAL_ROADS = CAREER_NUMBERS.map((n) => {
    const irregular = Math.round(Math.sin(n * 1.73) * 8 + Math.cos(n * 0.61) * 5);
    const x = Math.round(interpolateRoad(n, CAREER_ANCHORS) + irregular);
    const major = [15, 27, 33, 42, 45].includes(n);
    const width = n === 27 ? 126 : (n === 33 ? 116 : (n === 15 || n === 42 ? 100 : (major ? 90 : 64)));
    const aliases = { 15: ' · Avenida Carrera 15', 27: ' · Avenida González Valencia / AK 27', 33: ' · Avenida de las Américas', 50: ' · Avenida Pan de Azúcar' };
    return { name: 'Carrera ' + n + (aliases[n] || ''), number: n, x, width, center: x + width / 2, major };
  });

  const STREET_ANCHORS = [[1, 520], [9, 1420], [15, 2280], [26, 3120], [32, 3980], [34, 4260], [35, 4520], [36, 4780], [45, 5660], [56, 6760], [70, 8020], [72, 8340]];
  const HORIZONTAL_ROADS = Array.from({ length: 72 }, (_, i) => {
    const n = i + 1;
    const irregular = Math.round(Math.sin(n * 1.31) * 7 + Math.cos(n * 0.47) * 5);
    const y = Math.round(interpolateRoad(n, STREET_ANCHORS) + irregular);
    const major = [9, 15, 26, 32, 34, 35, 36, 45, 56, 70].includes(n);
    const width = [32, 45, 56, 70].includes(n) ? 112 : (major ? 94 : 58);
    const aliases = { 36: ' · Avenida Calle 36', 45: ' · Avenida Calle 45', 56: ' · Avenida Calle 56' };
    return { name: 'Calle ' + n + (aliases[n] || ''), number: n, y, width, center: y + width / 2, major };
  });

  // Corredores elevados (tráfico en ambos sentidos, no transitables a pie)
  const ELEVATED_SEGMENTS = [
    { id: 'viaducto_provincial', name: 'Viaducto Provincial', x1: 120, y1: 7780, x2: 4400, y2: 9480, width: 104 },
    { id: 'via_morrorico', name: 'Vía elevada a Morrorico / Pamplona', x1: 8800, y1: 960, x2: 11920, y2: 5600, width: 112 }
  ];

  const DIAGONAL_ROADS = [
    { id: 'avenida_la_rosita', name: 'Avenida La Rosita', x1: 820, y1: 2860, x2: 6120, y2: 3260, width: 76 },
    { id: 'transversal_oriental', name: 'Transversal Oriental', x1: 9620, y1: 2280, x2: 13280, y2: 8060, width: 88 },
    { id: 'autopista_floridablanca', name: 'Autopista Bucaramanga–Floridablanca', x1: 7460, y1: 7900, x2: 13600, y2: 9180, width: 96 }
  ];

  const CATEGORY_COLORS = {
    'Educación': '#8dffa8',
    'Salud': '#ff7b7b',
    'Parques': '#6fd39b',
    'Comercio': '#ffd966',
    'Nocturna': '#ff9ad5',
    'Miradores': '#c9a7ff',
    'Casos/DIB': '#6fe7ff',
    'Cultura': '#e8c79a'
  };

  function seeded(seed) {
    const v = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  }

  function xSpan(col) {
    const x0 = col === 0 ? 32 : VERTICAL_ROADS[col - 1].x + VERTICAL_ROADS[col - 1].width;
    const x1 = col === VERTICAL_ROADS.length ? CITY_WIDTH - 32 : VERTICAL_ROADS[col].x;
    return { x: x0, w: x1 - x0 };
  }
  function ySpan(row) {
    const y0 = row === 0 ? 32 : HORIZONTAL_ROADS[row - 1].y + HORIZONTAL_ROADS[row - 1].width;
    const y1 = row === HORIZONTAL_ROADS.length ? CITY_HEIGHT - 32 : HORIZONTAL_ROADS[row].y;
    return { y: y0, h: y1 - y0 };
  }
  function blockBounds(col, row) {
    const xs = xSpan(col);
    const ys = ySpan(row);
    return { x: xs.x, y: ys.y, w: xs.w, h: ys.h };
  }
  function blockIndexOf(x, y) {
    let col = 0, row = 0;
    for (let i = 0; i < VERTICAL_ROADS.length; i++) {
      if (x >= VERTICAL_ROADS[i].x + VERTICAL_ROADS[i].width) col = i + 1;
    }
    for (let j = 0; j < HORIZONTAL_ROADS.length; j++) {
      if (y >= HORIZONTAL_ROADS[j].y + HORIZONTAL_ROADS[j].width) row = j + 1;
    }
    return [col, row];
  }
  function sidewalkWidth(b) {
    // Centro Histórico: andenes angostos y manzanas compactas
    if (b.x > 2400 && b.x < 6100 && b.y > 3900 && b.y < 5700) return 6;
    // Cabecera / Sotomayor: andenes amplios y corredores verdes
    if (b.x > 6000 && b.y > 3200 && b.y < 8100) return 8;
    return 8;
  }

  // ----------------------------------------------------------
  // 45 lugares geográficos + 7 puntos del Caso 1 / DIB
  // Cada sitio define su manzana edificable y su marcador.
  // ----------------------------------------------------------
  const SITES = [
    // --- Caso 1 / infraestructura investigativa ---
    { name: 'Sede DIB', short: 'DIB', category: 'Casos/DIB', marker: [1430, 560],
      rect: [1200, 420, 460, 280], type: 'building', label: 'Sede DIB', color: '#2b4f76',
      door: 'door_dib', doorX: 1420, doorY: 704, doorSpawn: 'fromDIB' },
    { name: 'Casa de Andrés', short: 'Casa Andrés', category: 'Casos/DIB', marker: [1470, 1760],
      rect: [1300, 1640, 340, 240], type: 'building', label: 'Casa de Andrés', color: '#4b3e52',
      door: 'door_casa_andres', doorX: 1460, doorY: 1884, doorSpawn: 'fromCasaAndres' },
    { name: 'Estación de tren', short: 'Estación', category: 'Casos/DIB', marker: [360, 5200],
      rect: [140, 5080, 440, 250], type: 'building', label: 'Estación de tren', color: '#3f5464',
      door: 'door_estacion', interiorId: 'estacion_tren', doorX: 340, doorY: 5334, doorSpawn: 'fromEstacion' },
    { name: 'Aeropuerto', short: 'Aeropuerto', category: 'Casos/DIB', marker: [380, 6100],
      rect: [120, 5960, 520, 300], type: 'building', label: 'Aeropuerto', color: '#354c63',
      door: 'door_aeropuerto', doorX: 360, doorY: 6264, doorSpawn: 'fromAeropuerto' },
    { name: 'Bar El Ámbar', short: 'Bar El Ámbar', category: 'Casos/DIB', marker: [5450, 5100],
      rect: [5260, 4980, 380, 240], type: 'building', label: 'Bar El Ámbar', color: '#5a3a34',
      door: 'door_bar', doorX: 5440, doorY: 5224, doorSpawn: 'fromBar' },
    { name: 'Casa del sospechoso', short: 'Casa sospechoso', category: 'Casos/DIB', marker: [11340, 6160],
      rect: [11080, 6020, 520, 280], type: 'building', label: 'Casa del sospechoso', color: '#5a4636',
      door: 'door_casa_sospechoso', doorX: 11320, doorY: 6304, doorSpawn: 'fromCasaSospechoso' },
    { name: 'Concesionario', short: 'Concesionario', category: 'Casos/DIB', marker: [1810, 2650],
      rect: [1580, 2520, 460, 260], type: 'building', label: 'Concesionario', color: '#5b5038',
      shop: true },

    // --- Norte / Nororiente ---
    { name: 'UIS · Universidad Industrial de Santander', short: 'UIS · Ak 27 #Cl 9', category: 'Educación',
      marker: [5380, 700], rect: [4920, 160, 920, 1080], type: 'campus', label: 'UIS · CAMPUS PRINCIPAL', color: '#3f7d55' },
    { name: 'Estadio Américo Montanini', short: 'Estadio A. Montanini', category: 'Parques',
      marker: [4160, 1890], rect: [3740, 1560, 840, 660], type: 'stadium', label: 'ESTADIO AMÉRICO MONTANINI' },
    { name: 'SENA principal', short: 'SENA Principal', category: 'Educación',
      marker: [5380, 1890], rect: [4920, 1560, 920, 660], type: 'campus', label: 'SENA · FORMACIÓN PRINCIPAL', color: '#4d8a3a' },

    // --- Centro / García Rovira / Mejoras Públicas ---
    { name: 'Parque Principal García Rovira', short: 'Parque García Rovira', category: 'Parques',
      marker: [3070, 5260], rect: [2660, 4980, 820, 560], type: 'park', label: 'PARQUE GARCÍA ROVIRA' },
    { name: 'Catedral de la Sagrada Familia', short: 'Catedral Sagrada Familia', category: 'Cultura',
      marker: [1940, 5190], rect: [1700, 4980, 480, 420], type: 'church', label: 'CATEDRAL SAGRADA FAMILIA', color: '#6b647a' },
    { name: 'Parroquia San Laureano', short: 'Parroquia San Laureano', category: 'Cultura',
      marker: [3000, 4690], rect: [2680, 4620, 640, 140], type: 'church', label: 'PARROQUIA SAN LAUREANO', color: '#736477' },
    { name: 'Barrio Mejoras Públicas', short: 'Mejoras Públicas', category: 'Cultura',
      marker: [1680, 6260], rect: [1200, 6000, 960, 600], type: 'plaza', label: 'BARRIO MEJORAS PÚBLICAS' },
    { name: 'UAN · Cl 32 #27-63', short: 'UAN', category: 'Educación',
      marker: [5160, 3730], rect: [4900, 3540, 520, 380], type: 'building', label: 'UAN · Cl 32 #27-63', color: '#3e5f78' },
    { name: 'Los Comuneros · Ak 27 #30-15', short: 'Los Comuneros', category: 'Educación',
      marker: [4340, 3530], rect: [4100, 3320, 480, 420], type: 'building', label: 'LOS COMUNEROS · Ak 27', color: '#486377' },
    { name: 'Hospital Universitario de Santander', short: 'HUS · Cra 33', category: 'Salud',
      marker: [6460, 3540], rect: [6120, 3260, 680, 560], type: 'hospital', label: 'HOSPITAL UNIVERSITARIO', color: '#6a4652',
      door: 'door_hospital', doorX: 6460, doorY: 3824, doorSpawn: 'fromHospital' },
    { name: 'Megamall · Cra 33 #29-15', short: 'Megamall', category: 'Comercio',
      marker: [5680, 3490], rect: [5460, 3260, 440, 460], type: 'building', label: 'MEGAMALL', color: '#8a6e42' },
    { name: 'Discoteca Calison', short: 'Calison', category: 'Nocturna',
      marker: [1300, 4690], rect: [1020, 4620, 560, 140], type: 'building', label: 'DISCOTECA CALISON', color: '#69405a' },
    { name: 'El Manicomio', short: 'El Manicomio', category: 'Nocturna',
      marker: [4140, 5230], rect: [3800, 5000, 680, 460], type: 'building', label: 'EL MANICOMIO', color: '#6c3c4c' },

    // --- Cabecera / Sotomayor / Oriente ---
    { name: 'Parque San Pío', short: 'Parque San Pío', category: 'Parques',
      marker: [6740, 5250], rect: [6300, 4960, 880, 580], type: 'park', label: 'PARQUE SAN PÍO' },
    { name: 'Clínica de Urgencias Bucaramanga', short: 'Clínica Urgencias', category: 'Salud',
      marker: [6470, 6050], rect: [6160, 5840, 620, 420], type: 'hospital', label: 'CLÍNICA DE URGENCIAS', color: '#6b4a54' },
    { name: 'Clínica Chicamocha', short: 'Clínica Chicamocha', category: 'Salud',
      marker: [6480, 7170], rect: [6200, 6960, 560, 420], type: 'hospital', label: 'CLÍNICA CHICAMOCHA', color: '#5d4c60' },
    { name: 'Clínica San Luis', short: 'Clínica San Luis', category: 'Salud',
      marker: [7310, 7180], rect: [7000, 6960, 620, 440], type: 'hospital', label: 'CLÍNICA SAN LUIS', color: '#5c5568' },
    { name: 'La Quinta CC', short: 'La Quinta CC', category: 'Comercio',
      marker: [8560, 3570], rect: [8100, 3280, 920, 580], type: 'building', label: 'LA QUINTA CENTRO COMERCIAL', color: '#867146' },
    { name: 'CC Cabecera 4ta Etapa', short: 'CC Cabecera 4ta', category: 'Comercio',
      marker: [8640, 6160], rect: [8160, 5900, 960, 520], type: 'building', label: 'CC CABECERA 4TA ETAPA', color: '#7c6b48' },
    { name: 'Parque de los Leones', short: 'Parque de los Leones', category: 'Parques',
      marker: [8980, 5240], rect: [8740, 4960, 480, 560], type: 'park', label: 'PARQUE DE LOS LEONES' },
    { name: 'Parque Ecológico La Flora', short: 'Parque La Flora', category: 'Parques',
      marker: [5370, 2730], rect: [4900, 2420, 940, 620], type: 'park', label: 'PARQUE ECOLÓGICO LA FLORA' },
    { name: 'UNAB · Av 42 #48-11', short: 'UNAB · Av 42', category: 'Educación',
      marker: [8340, 5250], rect: [8020, 4940, 640, 620], type: 'campus', label: 'UNAB · AV 42 #48-11', color: '#3c6f61' },
    { name: 'Penelope', short: 'Penelope', category: 'Comercio',
      marker: [8550, 4430], rect: [8200, 4360, 700, 140], type: 'building', label: 'PENELOPE', color: '#846449' },
    { name: 'El Escondite Disco Bar', short: 'El Escondite', category: 'Nocturna',
      marker: [8390, 7240], rect: [8120, 7060, 540, 360], type: 'building', label: 'EL ESCONDITE DISCO BAR', color: '#6a3e57' },
    { name: 'Parque del Agua', short: 'Parque del Agua', category: 'Parques',
      marker: [7380, 6250], rect: [7000, 5880, 760, 740], type: 'park', label: 'PARQUE DEL AGUA' },

    // --- Sedes técnicas separadas de la UIS ---
    { name: 'UDI · Universitaria de Investigación y Desarrollo', short: 'UDI', category: 'Educación',
      marker: [4140, 480], rect: [3740, 220, 800, 520], type: 'building', label: 'UDI · INVESTIGACIÓN', color: '#7a4650' },
    { name: 'SENA CSET', short: 'SENA CSET', category: 'Educación',
      marker: [3070, 1890], rect: [2660, 1560, 820, 660], type: 'campus', label: 'SENA CSET', color: '#4d8a3a' },
    { name: 'SENA Belleza', short: 'SENA Belleza', category: 'Educación',
      marker: [3070, 2730], rect: [2660, 2420, 820, 620], type: 'campus', label: 'SENA BELLEZA', color: '#5d7f45' },

    // --- Sur / Metropolitano / Bordes ---
    { name: 'UDES · Cl 70 #55-210', short: 'UDES · Cl 70', category: 'Educación',
      marker: [9000, 7430], rect: [8760, 6900, 480, 1060], type: 'campus', label: 'UDES · Cl 70 #55-210', color: '#3d6c72' },
    { name: 'CC Cacique · Tv 93 #34-99', short: 'CC Cacique', category: 'Comercio',
      marker: [10080, 6230], rect: [9500, 5880, 1160, 700], type: 'building', label: 'CC CACIQUE', color: '#8a7048' },
    { name: 'Parque Las Cigarras', short: 'Parque Las Cigarras', category: 'Parques',
      marker: [4160, 7410], rect: [3740, 6980, 840, 860], type: 'park', label: 'PARQUE LAS CIGARRAS' },
    { name: 'La Chismosa · Puerta del Sol', short: 'La Chismosa', category: 'Comercio',
      marker: [10050, 7300], rect: [9600, 7020, 900, 560], type: 'building', label: 'LA CHISMOSA · PUERTA DEL SOL', color: '#7d5c4b' },
    { name: 'Barrio Chorreras de Don Juan', short: 'Chorreras de Don Juan', category: 'Cultura',
      marker: [410, 7430], rect: [80, 6980, 660, 900], type: 'plaza', label: 'CHORRERAS DE DON JUAN' },
    { name: 'Barrio Los Héroes', short: 'Barrio Los Héroes', category: 'Cultura',
      marker: [1650, 7430], rect: [1000, 7000, 1300, 860], type: 'plaza', label: 'BARRIO LOS HÉROES' },
    { name: 'Barrio Bucaramanga', short: 'Barrio Bucaramanga', category: 'Cultura',
      marker: [3070, 7430], rect: [2640, 7000, 860, 860], type: 'plaza', label: 'BARRIO BUCARAMANGA' },
    { name: 'Barrio Transición Sector 5 Norte', short: 'Transición Sector 5', category: 'Cultura',
      marker: [5380, 7430], rect: [4880, 7000, 1000, 860], type: 'plaza', label: 'TRANSICIÓN SECTOR 5 NORTE' },
    { name: 'CC UNICO Outlet · Cl 103', short: 'CC UNICO Outlet', category: 'Comercio',
      marker: [10150, 8600], rect: [9600, 8220, 1100, 760], type: 'building', label: 'CC UNICO OUTLET · Cl 103', color: '#7c6b54' },
    { name: 'UNAB Campus El Bosque', short: 'UNAB El Bosque', category: 'Educación',
      marker: [8640, 8610], rect: [8100, 8240, 1080, 740], type: 'campus', label: 'UNAB · CAMPUS EL BOSQUE', color: '#3c6f61' },
    { name: 'Cerro del Santísimo', short: 'Cerro del Santísimo', category: 'Miradores',
      marker: [10130, 9370], rect: [9500, 9200, 1260, 340], type: 'park', label: 'CERRO DEL SANTÍSIMO' },
    { name: 'Mirador Ciudad Bonita', short: 'Mirador Ciudad Bonita', category: 'Miradores',
      marker: [11450, 7440], rect: [11000, 7000, 900, 880], type: 'park', label: 'MIRADOR CIUDAD BONITA' },
    { name: 'Mirador Bucaramanga / Villa Joseia', short: 'Mirador Villa Joseia', category: 'Miradores',
      marker: [11450, 8620], rect: [11000, 8240, 900, 760], type: 'park', label: 'MIRADOR BUCARAMANGA · VILLA JOSEIA' },
    { name: 'Mirador Morrorico', short: 'Mirador Morrorico', category: 'Miradores',
      marker: [11440, 5270], rect: [11000, 4960, 880, 620], type: 'park', label: 'MIRADOR MORRORICO' },
    { name: 'Mirador Vía 66 Girón', short: 'Mirador Vía 66 Girón', category: 'Miradores',
      marker: [410, 8620], rect: [100, 8240, 620, 760], type: 'park', label: 'MIRADOR VÍA 66 GIRÓN' },
    { name: 'Parque Centenario', short: 'Parque Centenario', category: 'Parques', marker: [3040, 4320], rect: [2780, 4100, 520, 440], type: 'park', label: 'PARQUE CENTENARIO' },
    { name: 'Parque Santander', short: 'Parque Santander', category: 'Parques', marker: [1960, 4580], rect: [1740, 4380, 440, 400], type: 'park', label: 'PARQUE SANTANDER' },
    { name: 'Parque de los Niños', short: 'Parque de los Niños', category: 'Parques', marker: [5700, 2880], rect: [5460, 2660, 480, 440], type: 'park', label: 'PARQUE DE LOS NIÑOS' },
    { name: 'Parque Antonia Santos', short: 'Parque Antonia Santos', category: 'Parques', marker: [2400, 3900], rect: [2180, 3700, 440, 400], type: 'park', label: 'PARQUE ANTONIA SANTOS' },
    { name: 'Parque Las Palmas', short: 'Parque Las Palmas', category: 'Parques', marker: [9000, 4500], rect: [8740, 4280, 520, 440], type: 'park', label: 'PARQUE LAS PALMAS' },
    { name: 'Parque La Concordia', short: 'Parque La Concordia', category: 'Parques', marker: [1060, 3540], rect: [820, 3340, 480, 400], type: 'park', label: 'PARQUE LA CONCORDIA' }
  ];

  // Entradas públicas adicionales: interiores reutilizables y preparados para futuros casos.
  const PUBLIC_ENTRY_NAMES = {
    'UIS · Universidad Industrial de Santander': ['uis', 'UIS · Campus principal'],
    'SENA principal': ['sena_principal', 'SENA · Formación principal'],
    'SENA CSET': ['sena_cset', 'SENA CSET · Centro de servicios'],
    'Megamall · Cra 33 #29-15': ['megamall', 'Megamall · Centro comercial'],
    'La Quinta CC': ['la_quinta', 'La Quinta · Centro comercial'],
    'CC Cacique · Tv 93 #34-99': ['cacique', 'Centro Comercial Cacique'],
    'UNAB · Av 42 #48-11': ['unab', 'UNAB · Campus Cabecera'],
    'UDES · Cl 70 #55-210': ['udes', 'UDES · Campus Bucaramanga']
  };
  SITES.forEach((site) => {
    const entry = PUBLIC_ENTRY_NAMES[site.name];
    if (!entry) return;
    site.door = 'door_' + entry[0];
    site.doorX = site.rect[0] + site.rect[2] / 2;
    site.doorY = site.rect[1] + site.rect[3] + 8;
    site.doorSpawn = 'from_' + entry[0];
  });

  // Puntos sin edificio propio (accesos / corredores elevados)
  const EXTRA_LANDMARKS = [
    { name: 'Enlaces Norte · Cra 27', short: 'Enlaces Norte', category: 'Miradores',
      x: 4742, y: 220 },
    { name: 'Viaducto Provincial', short: 'Viaducto Provincial', category: 'Miradores',
      x: 2300, y: 8660 }
  ].map((l) => Object.assign({ color: CATEGORY_COLORS[l.category] }, l));

  const LANDMARKS = SITES.map((s) => ({
    name: s.name, short: s.short, category: s.category,
    x: s.marker[0], y: s.marker[1],
    color: CATEGORY_COLORS[s.category] || '#6fe7ff'
  })).concat(EXTRA_LANDMARKS);

  const SITE_BLOCKS = new Set(SITES.map((s) =>
    blockIndexOf(s.rect[0] + s.rect[2] / 2, s.rect[1] + s.rect[3] / 2).join(',')));
  const GREEN_BLOCKS = new Set(['0,0', '2,3', '5,2', '7,2', '8,0', '8,5', '0,11', '5,10', '3,10']);

  function addParkTrees(decorations, p, seedBase) {
    let i = 0;
    for (let x = p.x + 60; x < p.x + p.w - 40; x += 120) {
      for (let y = p.y + 60; y < p.y + p.h - 40; y += 120) {
        i++;
        const jx = (seeded(seedBase + i * 7) - 0.5) * 44;
        const jy = (seeded(seedBase + i * 13) - 0.5) * 44;
        if (seeded(seedBase + i + 31) > 0.28) {
          decorations.push({ type: 'tree', x: x + jx, y: y + jy, r: 20 + seeded(seedBase + i) * 10 });
        }
      }
    }
  }

  function buildCity() {
    const obstacles = [
      { x: 0, y: 0, w: CITY_WIDTH, h: 32, type: 'wall' },
      { x: 0, y: CITY_HEIGHT - 32, w: CITY_WIDTH, h: 32, type: 'wall' },
      { x: 0, y: 0, w: 32, h: CITY_HEIGHT, type: 'wall' },
      { x: CITY_WIDTH - 32, y: 0, w: 32, h: CITY_HEIGHT, type: 'wall' }
    ];
    const decorations = [];

    // Vías horizontales y verticales con anchos diferenciados
    HORIZONTAL_ROADS.forEach((r) => {
      decorations.push({ type: 'road', x: 0, y: r.y, w: CITY_WIDTH, h: r.width });
      decorations.push({ type: 'lane', axis: 'h', x: 40, y: r.center, len: CITY_WIDTH - 80 });
    });
    VERTICAL_ROADS.forEach((r) => {
      decorations.push({ type: 'road', x: r.x, y: 0, w: r.width, h: CITY_HEIGHT });
      decorations.push({ type: 'lane', axis: 'v', x: r.center, y: 40, len: CITY_HEIGHT - 80 });
    });

    // Rotulación vial legible: principales siempre, secundarias por intervalos.
    VERTICAL_ROADS.forEach((r) => {
      if (r.major || r.number % 3 === 0) {
        decorations.push({ type: 'label', x: r.center + 10, y: 2920 + (r.number % 2) * 160, text: r.name.toUpperCase(), large: r.major, roadLabel: true });
        decorations.push({ type: 'label', x: r.center + 10, y: 7440 + (r.number % 2) * 160, text: r.name.toUpperCase(), large: r.major, roadLabel: true });
      }
    });
    HORIZONTAL_ROADS.forEach((r) => {
      if (r.major || r.number % 4 === 0) {
        decorations.push({ type: 'label', x: 6180 + (r.number % 2) * 180, y: r.center, text: r.name.toUpperCase(), large: r.major, roadLabel: true });
        decorations.push({ type: 'label', x: 10100 + (r.number % 2) * 180, y: r.center, text: r.name.toUpperCase(), large: r.major, roadLabel: true });
      }
    });

    // Cebras y semáforos en cada intersección
    VERTICAL_ROADS.filter((v) => v.major || v.number % 3 === 0).forEach((v) => HORIZONTAL_ROADS.filter((h) => h.major || h.number % 4 === 0).forEach((h) => {
      decorations.push(
        { type: 'crosswalk', x: v.x + 8, y: h.y - 34, w: v.width - 16, h: 28, axis: 'v' },
        { type: 'crosswalk', x: v.x + 8, y: h.y + h.width + 6, w: v.width - 16, h: 28, axis: 'v' },
        { type: 'crosswalk', x: v.x - 34, y: h.y + 8, w: 28, h: h.width - 16, axis: 'h' },
        { type: 'crosswalk', x: v.x + v.width + 6, y: h.y + 8, w: 28, h: h.width - 16, axis: 'h' },
        { type: 'light', x: v.x - 14, y: h.y - 16, axis: 'h' },
        { type: 'light', x: v.x + v.width + 14, y: h.y + h.width + 16, axis: 'h' },
        { type: 'light', x: v.x + v.width + 14, y: h.y - 16, axis: 'v' }
      );
    }));

    // Manzanas: andenes de ancho variable + edificios irregulares / zonas verdes
    for (let col = 0; col <= VERTICAL_ROADS.length; col++) {
      for (let row = 0; row <= HORIZONTAL_ROADS.length; row++) {
        const b = blockBounds(col, row);
        const key = col + ',' + row;
        const sw = sidewalkWidth(b);
        if (GREEN_BLOCKS.has(key)) {
          const p = { x: b.x + sw, y: b.y + sw, w: b.w - sw * 2, h: b.h - sw * 2 };
          decorations.push({ type: 'park', x: p.x, y: p.y, w: p.w, h: p.h });
          addParkTrees(decorations, p, col * 401 + row * 97);
          continue;
        }
        decorations.push({ type: 'sidewalk', x: b.x, y: b.y, w: b.w, h: b.h, sw });
        if (SITE_BLOCKS.has(key)) continue;

        const innerX = b.x + sw + 10;
        const innerY = b.y + sw + 10;
        const innerW = b.w - (sw + 10) * 2;
        const innerH = b.h - (sw + 10) * 2;
        if (innerW > 70 && innerH > 10) {
          const seed = col * 131 + row * 47;
          const splitX = innerW > 720 ? 2 : 1;
          const splitY = innerH > 300 ? 2 : 1;
          const gap = 26;
          const cellW = (innerW - gap * (splitX - 1)) / splitX;
          const cellH = (innerH - gap * (splitY - 1)) / splitY;
          for (let sx = 0; sx < splitX; sx++) {
            for (let sy = 0; sy < splitY; sy++) {
              const s = seed + sx * 11 + sy * 5;
              if (seeded(s + 19) > 0.94) continue; // patios interiores poco frecuentes
              const padX = 5 + Math.floor(seeded(s + 3) * Math.min(22, cellW * 0.12));
              const padY = 1 + Math.floor(seeded(s + 7) * Math.min(6, cellH * 0.10));
              obstacles.push({
                x: Math.round(innerX + sx * (cellW + gap) + padX),
                y: Math.round(innerY + sy * (cellH + gap) + padY),
                w: Math.max(32, Math.round(cellW - padX * 2)),
                h: Math.max(18, Math.round(cellH - padY * 2)),
                type: 'building'
              });
            }
          }
        }
        // Arbolado en andenes
        if (seeded(col * 173 + row * 71 + 13) > 0.38) {
          decorations.push({ type: 'tree', x: b.x + sw + 28, y: b.y + Math.round(sw * 0.45), r: 13 });
          decorations.push({ type: 'tree', x: b.x + b.w - sw - 28, y: b.y + b.h - Math.round(sw * 0.45), r: 13 });
        }
        const furnitureSeed = col * 173 + row * 71;
        if (b.w > 130 && b.h > 95 && seeded(furnitureSeed + 41) > 0.24) {
          decorations.push({ type: 'streetlamp', x: b.x + sw * 0.48, y: b.y + sw * 0.48 });
          decorations.push({ type: 'bench', x: b.x + b.w - sw * 0.85, y: b.y + b.h - sw * 0.62, angle: 0 });
          if (seeded(furnitureSeed + 83) > 0.55) decorations.push({ type: 'planter', x: b.x + sw * 0.8, y: b.y + b.h - sw * 0.8, w: 34, h: 22 });
        }
      }
    }

    // Sitios emblemáticos
    SITES.forEach((s, idx) => {
      const [x, y, w, h] = s.rect;
      if (s.type === 'park' || s.type === 'campus' || s.type === 'plaza') {
        decorations.push({ type: s.type, x, y, w, h, label: s.label || s.name });
        if (s.type !== 'plaza') {
          decorations.push(
            { type: 'path', x: x + w / 2 - 18, y, w: 36, h },
            { type: 'path', x, y: y + h / 2 - 18, w, h: 36 }
          );
          addParkTrees(decorations, { x, y, w, h }, idx * 101 + 17);
        }
        if (s.type === 'campus') {
          obstacles.push({
            x: x + 36, y: y + 36, w: Math.round(w * 0.4), h: Math.round(h * 0.3),
            type: 'building', color: s.color || '#3f7d55', label: s.short
          });
        }
      } else if (s.type === 'stadium') {
        decorations.push({ type: 'stadium', x, y, w, h, label: s.label });
        obstacles.push(
          { x, y, w: 220, h: 24, type: 'wall' },
          { x: x + w - 220, y, w: 220, h: 24, type: 'wall' },
          { x, y: y + h - 24, w, h: 24, type: 'wall' },
          { x, y, w: 24, h, type: 'wall' },
          { x: x + w - 24, y, w: 24, h, type: 'wall' }
        );
      } else {
        obstacles.push({
          x, y, w, h, type: 'building', kind: s.type === 'hospital' ? 'hospital' : null,
          color: s.color || null, label: s.label || s.name
        });
      }
    });

    // Corredores elevados (Viaducto Provincial y vía a Morrorico/Pamplona)
    ELEVATED_SEGMENTS.forEach((seg) => {
      decorations.push(Object.assign({ type: 'elevated' }, seg));
    });
    DIAGONAL_ROADS.forEach((seg) => decorations.push(Object.assign({ type: 'diagonalRoad' }, seg)));

    // Etiquetas de distritos, barrios y accesos sobre el lienzo
    decorations.push(
      { type: 'label', x: 1180, y: 100, text: 'LA ROSITA · SEDE DIB', large: true },
      { type: 'label', x: 2600, y: 100, text: 'CABECERA NORTE · ENLACES CRA 27', large: true },
      { type: 'label', x: 4900, y: 100, text: 'UIS · NORORIENTE', large: true },
      { type: 'label', x: 120, y: 1550, text: 'ESTACIÓN DE TREN · OCCIDENTE', large: true },
      { type: 'label', x: 2660, y: 1570, text: 'SENA CSET · BELLEZA', large: true },
      { type: 'label', x: 1600, y: 2420, text: 'CONCESIONARIO · CRA 15', large: true },
      { type: 'label', x: 2660, y: 3300, text: 'CENTRO HISTÓRICO · GARCÍA ROVIRA', large: true },
      { type: 'label', x: 4900, y: 3300, text: 'UAN · LOS COMUNEROS · HUS · MEGAMALL', large: true },
      { type: 'label', x: 1200, y: 4900, text: 'CATEDRAL · SAN LAUREANO · CALISON', large: true },
      { type: 'label', x: 1200, y: 5880, text: 'MEJORAS PÚBLICAS', large: true },
      { type: 'label', x: 6080, y: 4900, text: 'CABECERA DEL LLANO · SAN PÍO', large: true },
      { type: 'label', x: 8000, y: 4900, text: 'UNAB · AV 42 · PARQUE DE LOS LEONES', large: true },
      { type: 'label', x: 6080, y: 6900, text: 'SOTOMAYOR · CLÍNICAS · PARQUE DEL AGUA', large: true },
      { type: 'label', x: 80, y: 6900, text: 'AEROPUERTO · VÍA 66 GIRÓN', large: true },
      { type: 'label', x: 1000, y: 6900, text: 'LOS HÉROES · CHORRERAS DE DON JUAN', large: true },
      { type: 'label', x: 3720, y: 6900, text: 'LAS CIGARRAS · TRANSICIÓN SECTOR 5', large: true },
      { type: 'label', x: 8000, y: 6900, text: 'UDES · CL 70 · CABECERA SUR', large: true },
      { type: 'label', x: 9400, y: 5880, text: 'ÁREA METROPOLITANA · CC CACIQUE · PUERTA DEL SOL', large: true },
      { type: 'label', x: 9400, y: 8140, text: 'UNICO OUTLET · CERRO DEL SANTÍSIMO', large: true },
      { type: 'label', x: 10940, y: 4900, text: 'MORRORICO · VÍA A PAMPLONA', large: true },
      { type: 'label', x: 120, y: 7700, text: 'VIADUCTO PROVINCIAL · SUROCCIDENTE', large: true }
    );

    return { obstacles, decorations };
  }

  function buildRoadRects() {
    const rects = [];
    HORIZONTAL_ROADS.forEach((r) => rects.push({ x: 0, y: r.y, w: CITY_WIDTH, h: r.width }));
    VERTICAL_ROADS.forEach((r) => rects.push({ x: r.x, y: 0, w: r.width, h: CITY_HEIGHT }));
    return rects;
  }
  function buildCrosswalkRects() {
    const rects = [];
    VERTICAL_ROADS.filter((v) => v.major || v.number % 3 === 0).forEach((v) => HORIZONTAL_ROADS.filter((h) => h.major || h.number % 4 === 0).forEach((h) => {
      rects.push({ x: v.x + 8, y: h.y - 34, w: v.width - 16, h: 28 });
      rects.push({ x: v.x + 8, y: h.y + h.width + 6, w: v.width - 16, h: 28 });
      rects.push({ x: v.x - 34, y: h.y + 8, w: 28, h: h.width - 16 });
      rects.push({ x: v.x + v.width + 6, y: h.y + 8, w: 28, h: h.width - 16 });
    }));
    return rects;
  }
  const CITY_ROAD_RECTS = buildRoadRects();
  const CITY_CROSSWALKS = buildCrosswalkRects();

  function pointInRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }
  function distToSegment(px, py, seg) {
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - seg.x1) * dx + (py - seg.y1) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (seg.x1 + t * dx), py - (seg.y1 + t * dy));
  }
  function isElevatedCarriage(x, y) {
    for (let i = 0; i < ELEVATED_SEGMENTS.length; i++) {
      if (distToSegment(x, y, ELEVATED_SEGMENTS[i]) <= ELEVATED_SEGMENTS[i].width / 2 + 4) return true;
    }
    return false;
  }
  function isRoadCarriage(x, y) {
    for (let i = 0; i < CITY_ROAD_RECTS.length; i++) {
      if (pointInRect(x, y, CITY_ROAD_RECTS[i])) return true;
    }
    if (isElevatedCarriage(x, y)) return true;
    for (let i = 0; i < DIAGONAL_ROADS.length; i++) {
      if (distToSegment(x, y, DIAGONAL_ROADS[i]) <= DIAGONAL_ROADS[i].width / 2 + 4) return true;
    }
    return false;
  }
  function isCrosswalk(x, y) {
    for (let i = 0; i < CITY_CROSSWALKS.length; i++) {
      if (pointInRect(x, y, CITY_CROSSWALKS[i])) return true;
    }
    return false;
  }
  function isInsideBuilding(x, y) {
    const obs = CITY_GEOMETRY.obstacles;
    for (let i = 0; i < obs.length; i++) {
      const b = obs[i];
      if (b.type !== 'building') continue;
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return true;
    }
    return false;
  }
  function isPedWalkable(x, y, allowCrosswalk) {
    if (x < 40 || y < 40 || x > CITY_WIDTH - 40 || y > CITY_HEIGHT - 40) return false;
    if (isInsideBuilding(x, y)) return false;
    if (isRoadCarriage(x, y)) return !!allowCrosswalk && isCrosswalk(x, y);
    return true; // andenes, parques, plazas y corredores peatonales
  }
  function clampToWalkable(x, y) {
    if (!isRoadCarriage(x, y) && isPedWalkable(x, y, false)) return { x, y };
    for (let r = 10; r <= 180; r += 10) {
      const pts = [[x + r, y], [x - r, y], [x, y + r], [x, y - r],
        [x + r, y + r], [x - r, y + r], [x + r, y - r], [x - r, y - r]];
      for (let i = 0; i < pts.length; i++) {
        if (isPedWalkable(pts[i][0], pts[i][1], false)) return { x: pts[i][0], y: pts[i][1] };
      }
    }
    return { x: 1440, y: 770 };
  }
  function randomSidewalkPoint(seed) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const s = seed + attempt * 97;
      const col = Math.floor(seeded(s + 1) * (VERTICAL_ROADS.length + 1));
      const row = Math.floor(seeded(s + 2) * (HORIZONTAL_ROADS.length + 1));
      const b = blockBounds(col, row);
      const sw = Math.max(12, sidewalkWidth(b) - 10);
      const side = Math.floor(seeded(s + 3) * 4);
      let x, y;
      if (seeded(s + 4) > 0.48) {
        x = b.x + sw + seeded(s + 5) * Math.max(20, b.w - sw * 2);
        y = b.y + sw + seeded(s + 6) * Math.max(20, b.h - sw * 2);
      } else if (side === 0) { x = b.x + 12 + seeded(s + 5) * Math.max(10, b.w - 24); y = b.y + 12; }
      else if (side === 1) { x = b.x + 12 + seeded(s + 5) * Math.max(10, b.w - 24); y = b.y + b.h - 12; }
      else if (side === 2) { x = b.x + 12; y = b.y + 12 + seeded(s + 6) * Math.max(10, b.h - 24); }
      else { x = b.x + b.w - 12; y = b.y + 12 + seeded(s + 6) * Math.max(10, b.h - 24); }
      x = Math.round(x); y = Math.round(y);
      if (isPedWalkable(x, y, false) && !isInsideBuilding(x, y)) return { x, y };
    }
    return { x: 1440, y: 770 };
  }

  const CITY_GEOMETRY = buildCity();

  // ----------------------------------------------------------
  // Distritos con rumores y referencias para los peatones
  // ----------------------------------------------------------
  const DISTRICTS = [
    { name: 'La Rosita · Sede DIB', x: 884, y: 32, w: 1600, h: 1388, hint: 'La Sede del DIB está junto a la Cra 15, al norte del Centro.', rumor: 'En el DIB llevan toda la noche revisando los archivos del caso.' },
    { name: 'Centro · García Rovira', x: 2480, y: 3980, w: 3500, h: 1700, hint: 'Parque García Rovira, la Catedral y los edificios de la Cl 32/36 quedan en el Centro.', rumor: 'Cerca de García Rovira vieron a un hombre con chaqueta oscura antes del crimen.' },
    { name: 'Mejoras Públicas', x: 884, y: 5660, w: 1600, h: 1200, hint: 'Mejoras Públicas queda al suroccidente del Centro Histórico.', rumor: 'En Mejoras Públicas nadie vio nada, pero todos oyeron un auto frenar.' },
    { name: 'Cabecera del Llano', x: 5960, y: 3980, w: 3340, h: 2780, hint: 'San Pío, La Quinta y la Av 42 forman el corazón de Cabecera.', rumor: 'En Cabecera comentan que una ambulancia pasó dos veces por la Cl 45.' },
    { name: 'Sotomayor · Clínicas', x: 5960, y: 6760, w: 3340, h: 1260, hint: 'Las clínicas de Sotomayor y el Parque del Agua siguen hacia la Cl 70.', rumor: 'En Sotomayor llegó un herido sin identificación anoche.' },
    { name: 'UIS · Nororiente', x: 4680, y: 32, w: 1300, h: 2280, hint: 'La UIS está en Ak 27 #Cl 9; el Estadio y el SENA principal siguen al sur.', rumor: 'Un estudiante de la UIS vio a Mateo cerca del estadio antes del crimen.' },
    { name: 'Estación · Occidente', x: 32, y: 3980, w: 768, h: 2780, hint: 'La Estación de tren y el Aeropuerto quedan al occidente, hacia Girón.', rumor: 'Un viajero de la estación dijo haber visto a Mateo salir con un maletín.' },
    { name: 'Bar El Ámbar', x: 4804, y: 4868, w: 1156, h: 792, hint: 'El Bar El Ámbar está en la zona de nocturna entre el Centro y Cabecera.', rumor: 'El Bar El Ámbar cerró temprano, pero el informante todavía estaba adentro.' },
    { name: 'Sur · Cl 70', x: 2480, y: 6864, w: 3500, h: 1200, hint: 'Las Cigarras, Los Héroes y la Transición Sector 5 bordean la Cl 70.', rumor: 'En el sur hay un auto estacionado que nadie reclama desde el martes.' },
    { name: 'Área Metropolitana', x: 9392, y: 5772, w: 2500, h: 3400, hint: 'CC Cacique, UNICO Outlet y el Cerro del Santísimo quedan al sureste.', rumor: 'En el Cerro del Santísimo dicen que se ve toda la ciudad desde arriba.' },
    { name: 'Morrorico · Oriente', x: 10904, y: 2280, w: 1064, h: 3500, hint: 'La vía elevada sube a Morrorico y Pamplona desde la Av 42.', rumor: 'Un taxista de Morrorico asegura haber llevado al sospechoso esa noche.' }
  ];

  function districtAt(x, y) {
    for (let i = 0; i < DISTRICTS.length; i++) {
      const d = DISTRICTS[i];
      if (x >= d.x && x <= d.x + d.w && y >= d.y && y <= d.y + d.h) return d;
    }
    return DISTRICTS[1];
  }

  function pedestrianStyle(seed, role) {
    const base = NPC_STYLES[role] || NPC_STYLES.civil;
    const coatPair = CIVIL_COATS[Math.floor(seeded(seed * 3 + 1) * CIVIL_COATS.length)];
    const skin = CIVIL_SKINS[Math.floor(seeded(seed * 5 + 2) * CIVIL_SKINS.length)];
    const hair = CIVIL_HAIRS[Math.floor(seeded(seed * 7 + 3) * CIVIL_HAIRS.length)];
    return {
      coat: coatPair[0],
      coatLight: coatPair[1],
      outline: base.outline,
      accent: base.accent,
      skin,
      hair,
      hat: base.hat || (seeded(seed * 11 + 4) > 0.78 ? 'cap' : null),
      bag: base.bag || seeded(seed * 13 + 5) > 0.62,
      glasses: seeded(seed * 17 + 6) > 0.72,
      badge: !!base.badge,
      vest: !!base.vest,
      scale: 0.92 + seeded(seed * 19 + 7) * 0.14
    };
  }

  /**
   * Peatones de ambiente sobre andenes, parques y plazas de toda la ciudad
   * (nunca sobre calzadas ni vías elevadas).
   */
  function buildPedestrians() {
    const list = [];
    let n = 0;
    function add(role, x, y, patrol, axis, forcedName) {
      const safe = isPedWalkable(x, y, false) ? { x: Math.round(x), y: Math.round(y) } : clampToWalkable(x, y);
      n++;
      const district = districtAt(safe.x, safe.y);
      const names = {
        civil: 'Peaton', policia: 'Policia', vendedor: 'Vendedor',
        sospechoso: 'Sospechoso', testigo: 'Testigo'
      };
      list.push({
        id: 'peaton_' + n,
        name: forcedName || (names[role] || 'Peaton'),
        role,
        district: district.name,
        rumor: district.rumor,
        hint: district.hint,
        x: safe.x, y: safe.y,
        originX: safe.x, originY: safe.y,
        angle: axis === 'y' ? (seeded(n * 23) > 0.5 ? Math.PI / 2 : -Math.PI / 2) : (seeded(n * 29) > 0.5 ? 0 : Math.PI),
        patrol,
        patrolAxis: axis || 'x',
        patrolPhase: seeded(n * 31) * Math.PI * 2,
        opts: pedestrianStyle(n, role),
        ambient: true,
        ambientIndex: n,
        storyNpc: false
      });
    }

    // Policías en ejes y puntos clave
    add('policia', 1440, 1020, 46, 'x');
    add('policia', 4742, 3900, 52, 'x');
    add('policia', 7920, 5700, 48, 'y');
    add('policia', 2530, 4100, 44, 'y');
    add('policia', 6016, 6750, 46, 'x');
    add('policia', 9346, 8130, 40, 'y');

    // Vendedores en andenes y zonas comerciales
    add('vendedor', 1420, 2520, 0, 'x');
    add('vendedor', 4742, 2300, 0, 'x');
    add('vendedor', 6016, 3900, 0, 'x');
    add('vendedor', 7920, 4860, 0, 'x');
    add('vendedor', 6016, 5700, 0, 'x');
    add('vendedor', 2530, 5700, 0, 'x');
    add('vendedor', 9346, 6200, 0, 'x');

    // Sospechosos y testigos sueltos
    add('sospechoso', 6600, 5560, 18, 'x');
    add('sospechoso', 5560, 5460, 16, 'x');
    add('sospechoso', 11200, 6540, 18, 'x');
    add('testigo', 3070, 5580, 18, 'x');
    add('testigo', 6740, 5560, 16, 'x');
    add('testigo', 6460, 3950, 18, 'x');

    // Civiles ambientales repartidos por toda la manzana (pool para densidad)
    const TOTAL_AMBIENT = 90;
    function safePatrol(x, y, axis, desired) {
      let neg = 0, pos = 0;
      for (let d = 4; d <= desired; d += 4) {
        const a = axis === 'x' ? x - d : y - d;
        const b = axis === 'x' ? x + d : y + d;
        if (neg === d - 4 && isPedWalkable(axis === 'x' ? a : x, axis === 'x' ? y : a, false)) neg = d;
        if (pos === d - 4 && isPedWalkable(axis === 'x' ? b : x, axis === 'x' ? y : b, false)) pos = d;
      }
      return Math.max(4, Math.min(neg, pos, desired));
    }
    for (let i = 0; i < TOTAL_AMBIENT; i++) {
      const p = randomSidewalkPoint(i * 53 + 7);
      const axis = seeded(i * 41 + 9) > 0.5 ? 'x' : 'y';
      const desired = 14 + Math.floor(seeded(i * 67 + 3) * 34);
      add('civil', p.x, p.y, safePatrol(p.x, p.y, axis, desired), axis);
    }
    return list;
  }

  const CITY_PEDESTRIANS = buildPedestrians();

  const CITY = {
    id: 'bucaramanga',
    name: 'Bucaramanga · Área Metropolitana',
    shortName: 'Bucaramanga',
    width: CITY_WIDTH,
    height: CITY_HEIGHT,
    theme: CITY_THEME,
    grid: {
      carreras: VERTICAL_ROADS,
      avenidas: HORIZONTAL_ROADS,
      vertical: VERTICAL_ROADS,
      horizontal: HORIZONTAL_ROADS,
      elevated: ELEVATED_SEGMENTS
    },
    categories: Object.keys(CATEGORY_COLORS),
    categoryColors: CATEGORY_COLORS,
    landmarks: LANDMARKS,
    districtLabels: CITY_GEOMETRY.decorations.filter((d) => d.type === 'label'),
    spawnPoints: {
      default: { x: 1440, y: 770, dirX: 0, dirY: 1 },
      fromDIB: { x: 1440, y: 760, dirX: 0, dirY: 1 },
      fromCasaAndres: { x: 1480, y: 1950, dirX: 0, dirY: 1 },
      fromBar: { x: 5460, y: 5290, dirX: 0, dirY: 1 },
      fromEstacion: { x: 360, y: 5400, dirX: 0, dirY: 1 },
      fromAeropuerto: { x: 380, y: 6330, dirX: 0, dirY: 1 },
      fromHospital: { x: 6480, y: 3890, dirX: 0, dirY: 1 },
      fromEstadio: { x: 4160, y: 2260, dirX: 0, dirY: -1 },
      fromCasaSospechoso: { x: 11340, y: 6370, dirX: 0, dirY: 1 },
      fromFloridablanca: { x: 11600, y: 6230, dirX: -1, dirY: 0 },
      fromCanaveral: { x: 11600, y: 8600, dirX: -1, dirY: 0 },
      fromGiron: { x: 420, y: 6520, dirX: 1, dirY: 0 },
      fromPiedecuesta: { x: 5380, y: 9300, dirX: 0, dirY: -1 },
      fromNorte: { x: 4400, y: 220, dirX: 1, dirY: 0 }
    },
    obstacles: CITY_GEOMETRY.obstacles,
    decorations: CITY_GEOMETRY.decorations,
    // Puertas de entrada a interiores (E) — IDs del Caso 1 preservados
    doorways: SITES.filter((s) => s.door).map((s) => ({
      id: s.door,
      name: s.name,
      x: s.doorX - 28,
      y: s.doorY,
      w: 56,
      h: 26,
      interiorId: s.interiorId || s.door.replace(/^door_/, ''),
      returnSpawn: s.doorSpawn,
      color: s.category === 'Casos/DIB' ? CATEGORY_COLORS['Casos/DIB'] : '#8fe7d0'
    })),
    portals: [
      { id: 'to_norte', name: 'Enlaces Norte · Cra 27', x: 4600, y: 40, w: 140, h: 34, targetZone: 'bucaramanga', targetSpawn: 'fromNorte', color: '#c9a7ff' },
      { id: 'to_floridablanca', name: 'Acceso Floridablanca · CC Cacique', x: 11920, y: 6100, w: 36, h: 140, targetZone: 'bucaramanga', targetSpawn: 'fromFloridablanca', color: '#8fe7ff' },
      { id: 'to_canaveral', name: 'Acceso Cañaveral · UNICO', x: 11920, y: 8500, w: 36, h: 140, targetZone: 'bucaramanga', targetSpawn: 'fromCanaveral', color: '#ffd38a' },
      { id: 'to_giron', name: 'Acceso Girón · Vía 66', x: 40, y: 8520, w: 36, h: 140, targetZone: 'bucaramanga', targetSpawn: 'fromGiron', color: '#ffd38a' },
      { id: 'to_piedecuesta', name: 'Acceso Piedecuesta · Cl 103', x: 5200, y: 9520, w: 140, h: 36, targetZone: 'bucaramanga', targetSpawn: 'fromPiedecuesta', color: '#9ad0a8' }
    ],
    interactives: [
      { id: 'bmga_santander', name: 'Banca de Parque García Rovira', x: 2960, y: 5160, w: 80, h: 60, color: '#6fe7ff', kind: 'poi' },
      { id: 'bmga_tablero_calle', name: 'Mural de la avenida', x: 4520, y: 4300, w: 90, h: 60, color: '#d35a5a', kind: 'clue' },
      { id: 'bmga_estacionamiento', name: 'Auto estacionado', x: 1700, y: 800, w: 120, h: 60, color: '#6fe7ff', kind: 'vehicle' },
      { id: 'bmga_concesionario', name: 'Concesionario', x: 1780, y: 2800, w: 120, h: 70, color: '#ffd38a', kind: 'shop' },
      { id: 'bmga_estadio', name: 'Acceso Estadio Américo Montanini', x: 4060, y: 2230, w: 160, h: 60, color: '#8fe7a8', kind: 'poi' }
    ],
    vehicle: { x: 1920, y: 2920, angle: 0 },
    shop: { id: 'concesionario', name: 'Concesionario · Sedán urbano', x: 1800, y: 2780, w: 110, h: 70, price: 28500000, currency: 'COP', vehicleName: 'Sedán urbano' },
    npcs: [
      { id: 'npc_dib_agente', name: 'Agente DIB', role: 'dib', x: 1440, y: 770, angle: 1.57, patrol: 30, opts: NPC_STYLES.dib },
      { id: 'npc_civil_1', name: 'Peatón', role: 'civil', x: 3070, y: 5460, angle: 0, patrol: 60, opts: NPC_STYLES.civil },
      { id: 'npc_civil_2', name: 'Vendedor de prensa', role: 'civil', x: 4560, y: 4300, angle: -1.57, patrol: 20, opts: NPC_STYLES.civil },
      { id: 'npc_civil_3', name: 'Peatón de Cabecera', role: 'civil', x: 8560, y: 3800, angle: 3.14, patrol: 55, opts: NPC_STYLES.civil },
      { id: 'npc_civil_4', name: 'Peatón de San Pío', role: 'civil', x: 6740, y: 5560, angle: 0, patrol: 40, opts: NPC_STYLES.civil },
      { id: 'npc_civil_5', name: 'Visitante del Hospital', role: 'civil', x: 6480, y: 3900, angle: 1.57, patrol: 30, patrolAxis: 'x', opts: NPC_STYLES.civil },
      { id: 'npc_sospechoso_calle', name: 'Sospechoso', role: 'sospechoso', x: 11340, y: 6370, angle: 3.14, patrol: 25, opts: NPC_STYLES.sospechoso },
      { id: 'npc_informante_bar', name: 'Informante', role: 'informante', x: 5460, y: 5290, angle: -1.57, patrol: 20, opts: NPC_STYLES.informante }
    ].concat(CITY_PEDESTRIANS),
    minimapMarkers: LANDMARKS.map((l) => ({
      x: l.x, y: l.y, type: l.category, label: l.short, color: l.color
    }))
  };

  // ----------------------------------------------------------
  // INTERIORES CON PLANO PROPIO (estilo GTA San Andreas)
  // Habitaciones separadas por muros con vanos, mobiliario,
  // salida señalizada y metadatos de habitaciones para el HUD.
  // ----------------------------------------------------------
  const WALL_T = 16;

  function wallH(x1, x2, y, gaps, thickness) {
    const t = thickness || WALL_T;
    const out = [];
    const sorted = (gaps || []).slice().sort((a, b) => a[0] - b[0]);
    let cursor = x1;
    for (let i = 0; i < sorted.length; i++) {
      const a = Math.max(x1, sorted[i][0]);
      const b = Math.min(x2, sorted[i][1]);
      if (a > cursor) out.push({ x: cursor, y: y - t / 2, w: a - cursor, h: t, type: 'wall' });
      cursor = Math.max(cursor, b);
    }
    if (x2 > cursor) out.push({ x: cursor, y: y - t / 2, w: x2 - cursor, h: t, type: 'wall' });
    return out;
  }

  function wallV(y1, y2, x, gaps, thickness) {
    const t = thickness || WALL_T;
    const out = [];
    const sorted = (gaps || []).slice().sort((a, b) => a[0] - b[0]);
    let cursor = y1;
    for (let i = 0; i < sorted.length; i++) {
      const a = Math.max(y1, sorted[i][0]);
      const b = Math.min(y2, sorted[i][1]);
      if (a > cursor) out.push({ x: x - t / 2, y: cursor, w: t, h: a - cursor, type: 'wall' });
      cursor = Math.max(cursor, b);
    }
    if (y2 > cursor) out.push({ x: x - t / 2, y: cursor, w: t, h: y2 - cursor, type: 'wall' });
    return out;
  }

  function perimeter(w, h) {
    return [
      { x: 0, y: 0, w, h: 28, type: 'wall' },
      { x: 0, y: h - 28, w, h: 28, type: 'wall' },
      { x: 0, y: 0, w: 28, h, type: 'wall' },
      { x: w - 28, y: 0, w: 28, h, type: 'wall' }
    ];
  }

  function roomDecor(rooms) {
    const out = [];
    rooms.forEach((r, i) => {
      out.push({ type: 'room', x: r.x, y: r.y, w: r.w, h: r.h, name: r.name, floor: r.floor || null });
      const lower = r.name.toLowerCase();
      const cx = r.x + r.w * 0.52, cy = r.y + r.h * 0.56;
      if (/dormitorio|descanso/.test(lower)) {
        out.push({ type: 'furniture', kind: 'bed', x: r.x + 42, y: r.y + 68, w: Math.min(150, r.w * 0.48), h: 86 });
        out.push({ type: 'furniture', kind: 'wardrobe', x: r.x + r.w - 100, y: r.y + 54, w: 64, h: 112 });
      } else if (/cocina|barra|taquilla|recepci/.test(lower)) {
        out.push({ type: 'furniture', kind: 'counter', x: r.x + 34, y: r.y + 58, w: Math.max(120, r.w - 68), h: 42 });
        out.push({ type: 'furniture', kind: 'shelf', x: r.x + 42, y: r.y + r.h - 88, w: Math.min(180, r.w - 84), h: 42 });
      } else if (/archivo|sala de casos|consultorio/.test(lower)) {
        out.push({ type: 'furniture', kind: 'shelf', x: r.x + 34, y: r.y + 58, w: Math.min(190, r.w - 68), h: 44 });
        out.push({ type: 'furniture', kind: 'desk', x: cx - 66, y: cy + 8, w: 132, h: 58 });
      } else if (/sala|sal[oó]n|comedor|espera|terraza|pasillo/.test(lower)) {
        out.push({ type: 'furniture', kind: 'sofa', x: r.x + 38, y: r.y + 64, w: Math.min(180, r.w - 76), h: 54 });
        out.push({ type: 'furniture', kind: 'table', x: cx - 42, y: cy + 28, w: 84, h: 48 });
        out.push({ type: 'furniture', kind: 'plant', x: r.x + r.w - 56, y: r.y + r.h - 70, w: 30, h: 30 });
      } else {
        out.push({ type: 'furniture', kind: 'desk', x: cx - 65, y: cy - 22, w: 130, h: 58 });
        out.push({ type: 'furniture', kind: 'chair', x: cx + 76, y: cy - 4, w: 34, h: 34 });
      }
    });
    return out;
  }

  const DIB_ROOMS = [
    { name: 'Oficina de Andrés', x: 28, y: 28, w: 300, h: 212, floor: '#16263b' },
    { name: 'Sala de casos', x: 328, y: 28, w: 544, h: 212, floor: '#152536' },
    { name: 'Recepción', x: 28, y: 240, w: 300, h: 382, floor: '#132033' },
    { name: 'Pasillo central', x: 328, y: 240, w: 292, h: 382, floor: '#18293d' },
    { name: 'Archivo', x: 620, y: 240, w: 252, h: 130, floor: '#12202f' },
    { name: 'Interrogatorios', x: 620, y: 370, w: 252, h: 252, floor: '#1b2234' }
  ];

  const CASA_ROOMS = [
    { name: 'Dormitorio', x: 28, y: 28, w: 272, h: 252, floor: '#241f2b' },
    { name: 'Pasillo', x: 300, y: 28, w: 160, h: 252, floor: '#201e28' },
    { name: 'Estudio · Red Star', x: 460, y: 28, w: 272, h: 252, floor: '#262231' },
    { name: 'Sala y comedor', x: 28, y: 280, w: 704, h: 252, floor: '#1f1d27' }
  ];

  const BAR_ROOMS = [
    { name: 'Barra y salón', x: 28, y: 28, w: 744, h: 282, floor: '#2b1e20' },
    { name: 'Sala privada', x: 28, y: 310, w: 272, h: 242, floor: '#24181b' },
    { name: 'Terraza · Escena', x: 300, y: 310, w: 472, h: 242, floor: '#2a2022' }
  ];

  const ESTACION_ROOMS = [
    { name: 'Hall y taquillas', x: 28, y: 28, w: 844, h: 252, floor: '#1b2630' },
    { name: 'Andén 1', x: 28, y: 280, w: 452, h: 232, floor: '#18222b' },
    { name: 'Andén 2 · Equipajes', x: 480, y: 280, w: 392, h: 232, floor: '#18222b' }
  ];

  const AERO_ROOMS = [
    { name: 'Sala de espera', x: 28, y: 28, w: 592, h: 312, floor: '#172530' },
    { name: 'Control de seguridad', x: 620, y: 28, w: 312, h: 312, floor: '#1a2b39' },
    { name: 'Hall de llegadas', x: 28, y: 340, w: 904, h: 232, floor: '#16222d' }
  ];

  const SOSPECHOSO_ROOMS = [
    { name: 'Salón', x: 28, y: 28, w: 392, h: 272, floor: '#2a211b' },
    { name: 'Estudio · Archivo', x: 420, y: 28, w: 312, h: 272, floor: '#251d18' },
    { name: 'Comedor y cocina', x: 28, y: 300, w: 704, h: 232, floor: '#2c241d' }
  ];

  const HOSPITAL_ROOMS = [
    { name: 'Recepción y Triaje', x: 28, y: 28, w: 392, h: 332, floor: '#1a2d36' },
    { name: 'Sala de espera', x: 420, y: 28, w: 552, h: 332, floor: '#1b3039' },
    { name: 'Consultorios y archivo', x: 28, y: 360, w: 392, h: 312, floor: '#182a33' },
    { name: 'Observación y Urgencias', x: 420, y: 360, w: 552, h: 312, floor: '#1b323a' }
  ];

  const INTERIORS = [
    {
      id: 'dib',
      name: 'Sede del DIB',
      shortName: 'DIB',
      width: 900,
      height: 650,
      theme: INTERIOR_THEMES.dib,
      rooms: DIB_ROOMS,
      spawnPoints: { default: { x: 450, y: 580, dirX: 0, dirY: -1 }, fromCity: { x: 450, y: 580, dirX: 0, dirY: -1 } },
      obstacles: [].concat(
        perimeter(900, 650),
        wallV(28, 240, 328, [[100, 180]]),
        wallH(28, 328, 240, [[160, 240]]),
        wallH(328, 872, 240, [[570, 650]]),
        wallV(240, 622, 328, [[380, 460]]),
        wallV(240, 622, 620, [[440, 520]]),
        wallH(620, 872, 370, []),
        // Mobiliario
        { x: 160, y: 160, w: 130, h: 70, type: 'furniture' },
        { x: 420, y: 90, w: 260, h: 30, type: 'furniture' },
        { x: 700, y: 420, w: 100, h: 50, type: 'furniture' },
        { x: 60, y: 380, w: 160, h: 60, type: 'furniture' },
        { x: 660, y: 270, w: 160, h: 40, type: 'furniture' }
      ),
      doorways: [
        { id: 'exit_dib', name: 'Salir a la calle', x: 420, y: 610, w: 60, h: 24, interiorExit: true, targetSpawn: 'fromDIB', color: '#6fe7ff' }
      ],
      decorations: roomDecor(DIB_ROOMS).concat([
        { type: 'exitsign', x: 450, y: 594, label: 'SALIDA' }
      ]),
      interactives: [
        { id: 'dib_escritorio_andres', name: 'Escritorio de Andrés', x: 180, y: 170, w: 100, h: 50, color: '#6fe7ff', kind: 'poi' },
        { id: 'dib_tablero_casos', name: 'Tablero de casos', x: 440, y: 125, w: 220, h: 90, color: '#d35a5a', kind: 'clue' },
        { id: 'dib_interrogatorio', name: 'Sala de interrogatorios', x: 660, y: 380, w: 130, h: 100, color: '#d35a5a', kind: 'poi' }
      ],
      npcs: [
        { id: 'npc_dib_compañero', name: 'Compañero DIB', role: 'dib', x: 340, y: 300, angle: 1.2, patrol: 0, opts: NPC_STYLES.dib },
        { id: 'npc_dib_sospechoso', name: 'Sospechoso en interrogatorio', role: 'sospechoso', x: 750, y: 480, angle: 3.14, patrol: 0, opts: NPC_STYLES.sospechoso }
      ]
    },
    {
      id: 'casa_andres',
      name: 'Casa de Andrés',
      shortName: 'Casa de Andrés',
      width: 760,
      height: 560,
      theme: INTERIOR_THEMES.casa_andres,
      rooms: CASA_ROOMS,
      spawnPoints: { default: { x: 380, y: 490, dirX: 0, dirY: -1 }, fromCity: { x: 380, y: 490, dirX: 0, dirY: -1 } },
      obstacles: [].concat(
        perimeter(760, 560),
        wallV(28, 280, 300, [[110, 190]]),
        wallV(28, 280, 460, [[110, 190]]),
        wallH(28, 300, 280, [[120, 200]]),
        wallH(460, 732, 280, [[560, 640]]),
        // Mobiliario
        { x: 60, y: 60, w: 180, h: 90, type: 'furniture' },
        { x: 240, y: 70, w: 40, h: 40, type: 'furniture' },
        { x: 320, y: 60, w: 120, h: 40, type: 'furniture' },
        { x: 500, y: 90, w: 160, h: 70, type: 'furniture' },
        { x: 120, y: 380, w: 180, h: 70, type: 'furniture' },
        { x: 460, y: 360, w: 160, h: 70, type: 'furniture' }
      ),
      doorways: [
        { id: 'exit_casa_andres', name: 'Salir a la calle', x: 350, y: 520, w: 60, h: 24, interiorExit: true, targetSpawn: 'fromCasaAndres', color: '#ff8b8b' }
      ],
      decorations: roomDecor(CASA_ROOMS).concat([
        { type: 'exitsign', x: 380, y: 504, label: 'SALIDA' }
      ]),
      interactives: [
        { id: 'casa_tablero_redstar', name: 'Tablero personal Red Star', x: 490, y: 190, w: 140, h: 80, color: '#d35a5a', kind: 'clue' },
        { id: 'casa_descanso', name: 'Descanso / Guardar', x: 130, y: 310, w: 140, h: 60, color: '#ff8b8b', kind: 'rest' }
      ],
      npcs: []
    },
    {
      id: 'bar',
      name: 'Bar El Ámbar',
      shortName: 'Bar',
      width: 800,
      height: 580,
      theme: INTERIOR_THEMES.bar,
      rooms: BAR_ROOMS,
      spawnPoints: { default: { x: 400, y: 510, dirX: 0, dirY: -1 }, fromCity: { x: 400, y: 510, dirX: 0, dirY: -1 } },
      obstacles: [].concat(
        perimeter(800, 580),
        wallH(28, 300, 310, [[120, 200]]),
        wallV(310, 552, 300, [[400, 480]]),
        // Mobiliario
        { x: 120, y: 90, w: 560, h: 50, type: 'furniture' },
        { x: 140, y: 220, w: 90, h: 60, type: 'furniture' },
        { x: 330, y: 220, w: 90, h: 60, type: 'furniture' },
        { x: 530, y: 220, w: 90, h: 60, type: 'furniture' },
        { x: 80, y: 390, w: 140, h: 60, type: 'furniture' },
        { x: 220, y: 440, w: 50, h: 40, type: 'furniture' }
      ),
      doorways: [
        { id: 'exit_bar', name: 'Salir a la calle', x: 370, y: 540, w: 60, h: 24, interiorExit: true, targetSpawn: 'fromBar', color: '#ffb87a' }
      ],
      decorations: roomDecor(BAR_ROOMS).concat([
        { type: 'crime', x: 390, y: 390, label: 'Escena del crimen · Elena Vargas' },
        { type: 'redstar', x: 428, y: 388, size: 18 },
        { type: 'exitsign', x: 400, y: 524, label: 'SALIDA' }
      ]),
      interactives: [
        { id: 'bar_barra', name: 'Barra', x: 180, y: 145, w: 420, h: 70, color: '#ffb87a', kind: 'poi' },
        { id: 'bar_mesas', name: 'Mesas', x: 150, y: 250, w: 460, h: 100, color: '#ffb87a', kind: 'poi' },
        { id: 'bar_informante', name: 'Informante', x: 540, y: 190, w: 100, h: 70, color: '#d35a5a', kind: 'clue' }
      ],
      npcs: [
        { id: 'npc_barman', name: 'Barman', role: 'civil', x: 380, y: 180, angle: 1.57, patrol: 0, opts: NPC_STYLES.civil },
        { id: 'npc_informante_interior', name: 'Informante', role: 'informante', x: 590, y: 220, angle: 3.14, patrol: 0, opts: NPC_STYLES.informante }
      ]
    },
    {
      id: 'estacion_tren',
      name: 'Estación de tren',
      shortName: 'Estación',
      width: 900,
      height: 540,
      theme: INTERIOR_THEMES.estacion_tren,
      rooms: ESTACION_ROOMS,
      spawnPoints: { default: { x: 450, y: 470, dirX: 0, dirY: -1 }, fromCity: { x: 450, y: 470, dirX: 0, dirY: -1 } },
      obstacles: [].concat(
        perimeter(900, 540),
        wallH(28, 872, 280, [[180, 260], [420, 500], [660, 740]]),
        wallV(360, 512, 480, []),
        // Mobiliario
        { x: 120, y: 140, w: 260, h: 50, type: 'furniture' },
        { x: 520, y: 140, w: 240, h: 50, type: 'furniture' },
        { x: 100, y: 380, w: 140, h: 40, type: 'furniture' },
        { x: 600, y: 380, w: 160, h: 40, type: 'furniture' },
        { x: 300, y: 330, w: 20, h: 20, type: 'furniture' },
        { x: 700, y: 330, w: 20, h: 20, type: 'furniture' }
      ),
      doorways: [
        { id: 'exit_estacion', name: 'Salir a la calle', x: 420, y: 500, w: 60, h: 24, interiorExit: true, targetSpawn: 'fromEstacion', color: '#9ad0a8' }
      ],
      decorations: roomDecor(ESTACION_ROOMS).concat([
        { type: 'exitsign', x: 450, y: 484, label: 'SALIDA' }
      ]),
      interactives: [
        { id: 'estacion_anden', name: 'Andén', x: 130, y: 200, w: 230, h: 80, color: '#9ad0a8', kind: 'poi' },
        { id: 'estacion_taquilla', name: 'Taquilla', x: 540, y: 195, w: 200, h: 80, color: '#9ad0a8', kind: 'poi' }
      ],
      npcs: [
        { id: 'npc_taquillero', name: 'Taquillero', role: 'civil', x: 620, y: 220, angle: 1.57, patrol: 0, opts: NPC_STYLES.civil },
        { id: 'npc_viajero', name: 'Viajero', role: 'civil', x: 220, y: 340, angle: 0, patrol: 20, opts: NPC_STYLES.civil }
      ]
    },
    {
      id: 'aeropuerto',
      name: 'Aeropuerto',
      shortName: 'Aeropuerto',
      width: 960,
      height: 600,
      theme: INTERIOR_THEMES.aeropuerto,
      rooms: AERO_ROOMS,
      spawnPoints: { default: { x: 480, y: 530, dirX: 0, dirY: -1 }, fromCity: { x: 480, y: 530, dirX: 0, dirY: -1 } },
      obstacles: [].concat(
        perimeter(960, 600),
        wallV(28, 340, 620, [[140, 220]]),
        wallH(28, 932, 340, [[200, 280], [460, 540], [720, 800]]),
        // Mobiliario
        { x: 120, y: 220, w: 140, h: 60, type: 'furniture' },
        { x: 320, y: 220, w: 140, h: 60, type: 'furniture' },
        { x: 440, y: 220, w: 140, h: 60, type: 'furniture' },
        { x: 740, y: 120, w: 140, h: 90, type: 'furniture' },
        { x: 80, y: 420, w: 180, h: 50, type: 'furniture' }
      ),
      doorways: [
        { id: 'exit_aeropuerto', name: 'Salir a la calle', x: 450, y: 560, w: 60, h: 24, interiorExit: true, targetSpawn: 'fromAeropuerto', color: '#8fd3ff' }
      ],
      decorations: roomDecor(AERO_ROOMS).concat([
        { type: 'exitsign', x: 480, y: 544, label: 'SALIDA' }
      ]),
      interactives: [
        { id: 'aero_sala_espera', name: 'Sala de espera', x: 130, y: 290, w: 520, h: 90, color: '#8fd3ff', kind: 'poi' },
        { id: 'aero_control', name: 'Control de seguridad', x: 740, y: 220, w: 140, h: 100, color: '#d35a5a', kind: 'clue' }
      ],
      npcs: [
        { id: 'npc_agente_aero', name: 'Agente DIB', role: 'dib', x: 810, y: 270, angle: 3.14, patrol: 0, opts: NPC_STYLES.dib },
        { id: 'npc_pasajero', name: 'Pasajero', role: 'civil', x: 380, y: 410, angle: 0, patrol: 30, opts: NPC_STYLES.civil }
      ]
    },
    {
      id: 'casa_sospechoso',
      name: 'Casa del sospechoso',
      shortName: 'Casa sospechoso',
      width: 760,
      height: 560,
      theme: INTERIOR_THEMES.casa_sospechoso,
      rooms: SOSPECHOSO_ROOMS,
      spawnPoints: { default: { x: 380, y: 490, dirX: 0, dirY: -1 }, fromCity: { x: 380, y: 490, dirX: 0, dirY: -1 } },
      obstacles: [].concat(
        perimeter(760, 560),
        wallV(28, 300, 420, [[100, 180]]),
        wallH(28, 732, 300, [[140, 220], [440, 520]]),
        // Mobiliario
        { x: 100, y: 100, w: 220, h: 70, type: 'furniture' },
        { x: 440, y: 120, w: 180, h: 60, type: 'furniture' },
        { x: 280, y: 320, w: 200, h: 70, type: 'furniture' },
        { x: 580, y: 340, w: 120, h: 60, type: 'furniture' }
      ),
      doorways: [
        { id: 'exit_casa_sospechoso', name: 'Salir a la calle', x: 350, y: 520, w: 60, h: 24, interiorExit: true, targetSpawn: 'fromCasaSospechoso', color: '#ffd38a' }
      ],
      decorations: roomDecor(SOSPECHOSO_ROOMS).concat([
        { type: 'exitsign', x: 380, y: 504, label: 'SALIDA' }
      ]),
      interactives: [
        { id: 'sospechoso_archivo', name: 'Archivo oculto', x: 460, y: 190, w: 140, h: 80, color: '#d35a5a', kind: 'clue' },
        { id: 'sospechoso_mesa', name: 'Mesa del comedor', x: 290, y: 330, w: 180, h: 60, color: '#ffd38a', kind: 'poi' }
      ],
      npcs: [
        { id: 'npc_sospechoso_casa', name: 'Sospechoso', role: 'sospechoso', x: 380, y: 270, angle: 1.57, patrol: 0, opts: NPC_STYLES.sospechoso },
        { id: 'npc_testigo', name: 'Testigo', role: 'civil', x: 180, y: 260, angle: 0, patrol: 0, opts: NPC_STYLES.civil }
      ]
    },
    {
      id: 'hospital',
      name: 'Hospital Universitario',
      shortName: 'Hospital',
      width: 1000,
      height: 700,
      theme: INTERIOR_THEMES.hospital,
      rooms: HOSPITAL_ROOMS,
      spawnPoints: { default: { x: 500, y: 610, dirX: 0, dirY: -1 }, fromCity: { x: 500, y: 610, dirX: 0, dirY: -1 } },
      obstacles: [].concat(
        perimeter(1000, 700),
        wallV(28, 360, 420, [[140, 220]]),
        wallV(360, 672, 420, [[460, 540]]),
        wallH(28, 972, 360, [[140, 220], [440, 520], [640, 720]]),
        // Mobiliario clínico
        { x: 80, y: 120, w: 240, h: 60, type: 'furniture' },
        { x: 480, y: 140, w: 90, h: 40, type: 'furniture' },
        { x: 600, y: 140, w: 90, h: 40, type: 'furniture' },
        { x: 860, y: 120, w: 80, h: 50, type: 'furniture' },
        { x: 80, y: 440, w: 180, h: 50, type: 'furniture' },
        { x: 520, y: 440, w: 140, h: 70, type: 'furniture' },
        { x: 760, y: 440, w: 140, h: 70, type: 'furniture' }
      ),
      doorways: [
        { id: 'exit_hospital', name: 'Salir al Hospital Universitario', x: 470, y: 660, w: 60, h: 24, interiorExit: true, targetSpawn: 'fromHospital', color: '#8fe7d0' }
      ],
      decorations: roomDecor(HOSPITAL_ROOMS).concat([
        { type: 'hospitalCross', x: 500, y: 150, size: 22 },
        { type: 'exitsign', x: 500, y: 644, label: 'SALIDA' }
      ]),
      interactives: [
        { id: 'hospital_recepcion', name: 'Recepción y triaje', x: 100, y: 190, w: 180, h: 70, color: '#8fe7d0', kind: 'poi' },
        { id: 'hospital_historial', name: 'Historial clínico', x: 80, y: 500, w: 180, h: 70, color: '#d35a5a', kind: 'clue' },
        { id: 'hospital_camas', name: 'Camas de observación', x: 520, y: 520, w: 380, h: 90, color: '#8fe7d0', kind: 'poi' }
      ],
      npcs: [
        { id: 'npc_medico', name: 'Médico de turno', role: 'civil', x: 300, y: 240, angle: 1.57, patrol: 0, opts: NPC_STYLES.testigo },
        { id: 'npc_enfermera', name: 'Enfermera', role: 'civil', x: 600, y: 580, angle: -1.57, patrol: 0, opts: NPC_STYLES.testigo },
        { id: 'npc_paciente', name: 'Paciente', role: 'civil', x: 720, y: 230, angle: 0, patrol: 20, opts: NPC_STYLES.civil }
      ]
    }
  ];

  function createPublicInterior(id, name, accent, kind) {
    const rooms = [
      { name: 'Recepción y acceso', x: 28, y: 28, w: 300, h: 250, floor: '#1b2838' },
      { name: 'Hall principal', x: 328, y: 28, w: 544, h: 250, floor: '#202e40' },
      { name: 'Administración', x: 28, y: 278, w: 300, h: 344, floor: '#182638' },
      { name: kind === 'comercio' ? 'Locales y cafetería' : 'Salas y servicios', x: 328, y: 278, w: 544, h: 344, floor: '#1c2a3b' }
    ];
    const theme = Object.assign({}, INTERIOR_THEMES.dib, { accent, label: 'rgba(225,238,248,.72)' });
    return {
      id, name, shortName: name, width: 900, height: 650, theme, rooms,
      spawnPoints: { default: { x: 450, y: 580, dirX: 0, dirY: -1 }, fromCity: { x: 450, y: 580, dirX: 0, dirY: -1 } },
      obstacles: [].concat(
        perimeter(900, 650),
        wallV(28, 278, 328, [[100, 180]]),
        wallH(28, 872, 278, [[140, 220], [480, 560]]),
        { x: 76, y: 88, w: 180, h: 54, type: 'furniture' },
        { x: 410, y: 94, w: 220, h: 48, type: 'furniture' },
        { x: 690, y: 94, w: 130, h: 48, type: 'furniture' },
        { x: 76, y: 370, w: 180, h: 48, type: 'furniture' },
        { x: 420, y: 390, w: 160, h: 56, type: 'furniture' },
        { x: 650, y: 490, w: 150, h: 56, type: 'furniture' }
      ),
      doorways: [{ id: 'exit_' + id, name: 'Salir a la calle', x: 420, y: 620, w: 60, h: 24, interiorExit: true, targetSpawn: 'from_' + id, color: accent }],
      decorations: roomDecor(rooms).concat([
        { type: 'exitsign', x: 450, y: 604, label: 'SALIDA' },
        { type: 'hospitalCross', x: 450, y: 82, size: 14 }
      ]),
      interactives: [
        { id: id + '_recepcion', name: 'Recepción · ' + name, x: 78, y: 168, w: 160, h: 54, color: accent, kind: 'poi' },
        { id: id + '_informacion', name: 'Información institucional', x: 420, y: 178, w: 180, h: 54, color: accent, kind: 'poi' }
      ],
      npcs: [
        { id: 'npc_' + id + '_recepcion', name: 'Recepcionista', role: 'civil', x: 220, y: 204, angle: 0, patrol: 0, opts: NPC_STYLES.civil },
        { id: 'npc_' + id + '_visitante', name: 'Visitante', role: 'civil', x: 560, y: 330, angle: 1.57, patrol: 34, opts: NPC_STYLES.testigo },
        { id: 'npc_' + id + '_vigilante', name: 'Vigilante', role: 'policia', x: 760, y: 560, angle: 3.14, patrol: 24, opts: NPC_STYLES.policia }
      ]
    };
  }

  const PUBLIC_INTERIORS = [
    createPublicInterior('uis', 'UIS · Campus principal', '#8dffa8', 'educacion'),
    createPublicInterior('sena_principal', 'SENA · Formación principal', '#8dffa8', 'educacion'),
    createPublicInterior('sena_cset', 'SENA CSET · Centro de servicios', '#8dffa8', 'educacion'),
    createPublicInterior('megamall', 'Megamall · Centro comercial', '#ffd966', 'comercio'),
    createPublicInterior('la_quinta', 'La Quinta · Centro comercial', '#ffd966', 'comercio'),
    createPublicInterior('cacique', 'Centro Comercial Cacique', '#ffd966', 'comercio'),
    createPublicInterior('unab', 'UNAB · Campus Cabecera', '#8dffa8', 'educacion'),
    createPublicInterior('udes', 'UDES · Campus Bucaramanga', '#8dffa8', 'educacion')
  ];

  const ZONES = [CITY].concat(INTERIORS, PUBLIC_INTERIORS);

  // ----------------------------------------------------------
  // MapManager
  // ----------------------------------------------------------
  const MapManager = {
    zones: ZONES,
    interiors: INTERIORS.concat(PUBLIC_INTERIORS),
    city: CITY,
    currentZoneId: null,
    fastTravelOpen: false,
    _lastPortalId: null,
    _lastPortalTime: 0,

    init() {
      this.ensureHudElements();
      this.renderFastTravelList();
      if (!this.currentZoneId) {
        this.loadZone('bucaramanga', 'default');
      }
    },

    getZones() { return this.zones; },
    getZone(id) { return this.zones.find((z) => z.id === id) || null; },
    getCurrentZone() { return this.getZone(this.currentZoneId); },
    isInterior() { return !!GameState.interiorActual; },
    isRoadCarriage(x, y) { return isRoadCarriage(x, y); },
    isCrosswalk(x, y) { return isCrosswalk(x, y); },
    isPedWalkable(x, y, allowCrosswalk) { return isPedWalkable(x, y, allowCrosswalk !== false); },
    clampToWalkable(x, y) { return clampToWalkable(x, y); },

    /** Habitación del plano interior que contiene al jugador (para el HUD). */
    roomAt(x, y) {
      const zone = this.getCurrentZone();
      const rooms = zone && zone.rooms;
      if (!rooms) return null;
      for (let i = 0; i < rooms.length; i++) {
        const r = rooms[i];
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
      }
      return null;
    },

    loadZone(zoneId, spawnPointId) {
      const zone = this.getZone(zoneId);
      if (!zone) {
        console.warn('[Red Star Map] Zona no encontrada:', zoneId);
        return false;
      }

      const isInterior = zone.id !== 'bucaramanga';
      this.currentZoneId = zone.id;
      GameState.currentZoneId = zone.id;
      GameState.mapData = zone;
      GameState.interiorActual = isInterior ? zone.id : null;
      GameState.map = { id: zone.id, name: zone.name, tileSize: CONFIG.TILE_SIZE };
      GameState.world.width = zone.width;
      GameState.world.height = zone.height;

      GameState.blocks = zone.obstacles.map((o) => ({ ...o }));
      GameState.zonasInteractivas = (zone.interactives || []).map((it) => ({
        id: it.id, name: it.name, x: it.x, y: it.y, w: it.w, h: it.h,
        color: it.color || zone.theme.accent,
        kind: it.kind || 'poi',
        discovered: !!it.discovered,
        active: false
      }));

      GameState.portals = (zone.portals || []).map((p) => ({ ...p, active: false }));
      GameState.doorways = (zone.doorways || []).map((d) => ({ ...d, active: false }));
      GameState.npcs = (zone.npcs || []).map((n) => ({
        ...n,
        x: n.x, y: n.y, angle: n.angle || 0,
        originX: n.x, originY: n.y,
        patrolAxis: n.patrolAxis || 'x',
        patrolPhase: n.ambient ? (n.patrolPhase || 0) : Math.random() * Math.PI * 2,
        storyNpc: !n.ambient,
        opts: { ...(n.opts || NPC_STYLES.civil) },
        moving: false,
        walkPhase: 0,
        active: false,
        culled: false
      }));

      // Punto de compra / vehículo solo en la ciudad
      GameState.vehicleSpot = !isInterior ? { ...(zone.vehicle || { x: 420, y: 360, angle: 0 }) } : null;
      GameState.shopSpot = !isInterior ? { ...(zone.shop || {}) } : null;

      const spawn = (zone.spawnPoints && (zone.spawnPoints[spawnPointId] || zone.spawnPoints.default))
        || { x: 200, y: 200, dirX: 1, dirY: 0 };
      GameState.player.x = spawn.x;
      GameState.player.y = spawn.y;
      // Los spawns exteriores se colocan en andén libre, no en una calzada ni dentro de fachadas.
      if (!isInterior && !isPedWalkable(GameState.player.x, GameState.player.y, false)) {
        const safeSpawn = clampToWalkable(GameState.player.x, GameState.player.y);
        GameState.player.x = safeSpawn.x;
        GameState.player.y = safeSpawn.y;
      }
      if (!isInterior && GameState.vehicleSpot) {
        const safeVehicle = clampToWalkable(GameState.vehicleSpot.x, GameState.vehicleSpot.y);
        GameState.vehicleSpot.x = safeVehicle.x;
        GameState.vehicleSpot.y = safeVehicle.y;
      }
      if (!isInterior && GameState.shopSpot) {
        const safeShop = clampToWalkable(GameState.shopSpot.x, GameState.shopSpot.y);
        GameState.shopSpot.x = safeShop.x;
        GameState.shopSpot.y = safeShop.y;
      }
      GameState.player.dirX = typeof spawn.dirX === 'number' ? spawn.dirX : 1;
      GameState.player.dirY = typeof spawn.dirY === 'number' ? spawn.dirY : 0;
      GameState.enVehiculo = false;
      // Al cambiar de zona retoma la iluminación automática (noche / interior)
      GameState.linternaOverride = null;
      GameState.linternaAuto = null;
      if (!isInterior) GameState.interiorReturnPos = null;

      this._snapCameraToPlayer();
      if (window.Engine && typeof window.Engine.updateFlashlight === 'function') {
        window.Engine.updateFlashlight();
      }
      this.updateHud();
      this.closeFastTravel();
      this._lastPortalId = null;

      return true;
    },

    /**
     * Entrar a un interior guardando la posición exterior.
     */
    enterInterior(doorway, player) {
      const interior = this.getZone(doorway.interiorId);
      if (!interior) return false;
      GameState.interiorReturnPos = {
        x: player.x,
        y: player.y,
        dirX: player.dirX,
        dirY: player.dirY,
        exteriorSpawn: doorway.returnSpawn || null
      };
      return this.loadZone(interior.id, 'fromCity');
    },

    /**
     * Salir de un interior a la posición exterior guardada.
     */
    exitInterior(doorway) {
      const ret = GameState.interiorReturnPos;
      const exteriorSpawn = doorway && doorway.targetSpawn ? doorway.targetSpawn : (ret && ret.exteriorSpawn);
      const ok = this.loadZone('bucaramanga', exteriorSpawn || 'default');
      if (ok && ret && ret.x != null && ret.y != null) {
        // Colocar al jugador justo frente a la puerta de entrada
        GameState.player.x = ret.x;
        GameState.player.y = ret.y + 36;
        GameState.player.dirX = 0;
        GameState.player.dirY = 1;
        this._snapCameraToPlayer();
      }
      GameState.interiorReturnPos = null;
      return ok;
    },

    _snapCameraToPlayer() {
      if (!window.Engine || typeof Engine.getViewport !== 'function') return;
      const view = Engine.getViewport();
      const zoom = GameState.cameraZoom || 1;
      GameState.camera.x = GameState.player.x - view.width / (2 * zoom);
      GameState.camera.y = GameState.player.y - view.height / (2 * zoom);
      if (typeof Engine.clampCamera === 'function') Engine.clampCamera();
    },

    checkPortals() {
      if (GameState.interiorActual) return;
      const portals = GameState.portals || [];
      if (!portals.length) return;
      const pBox = this._getPlayerAABB();
      const now = performance.now();

      for (let i = 0; i < portals.length; i++) {
        const portal = portals[i];
        const hit = this.aabbIntersects(pBox, portal);
        portal.active = hit;
        if (!hit) continue;
        if (this._lastPortalId === portal.id && (now - this._lastPortalTime) < 1200) return;
        this._lastPortalId = portal.id;
        this._lastPortalTime = now;
        if (window.AudioManager && typeof window.AudioManager.playInteract === 'function') {
          window.AudioManager.playInteract();
        }
        // Los accesos metropolitanos devuelven al jugador al borde de la ciudad
        this.loadZone('bucaramanga', portal.targetSpawn);
        return;
      }
    },

    aabbIntersects(a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    },

    _getPlayerAABB() {
      const p = GameState.player;
      return { x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 };
    },

    // --------------------------------------------------------
    // HUD / viaje rápido
    // --------------------------------------------------------
    ensureHudElements() {
      if (document.getElementById('hud-zone')) return;
      const status = document.querySelector('.hud-status');
      if (status) {
        const zone = document.createElement('div');
        zone.id = 'hud-zone';
        zone.className = 'hud-pill hud-zone';
        zone.textContent = 'Zona: Bucaramanga';
        status.insertBefore(zone, status.firstChild);
      }
    },

    renderFastTravelList() {
      const list = document.getElementById('fast-travel-list');
      if (!list) return;
      list.innerHTML = '';
      this.zones.forEach((zone) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fast-travel-item';
        btn.dataset.zoneId = zone.id;
        btn.innerHTML = `<span class="ft-name">${zone.shortName || zone.name}</span><span class="ft-desc">${zone.name}</span>`;
        btn.addEventListener('click', () => {
          if (window.AudioManager && typeof window.AudioManager.unlock === 'function') window.AudioManager.unlock();
          this.loadZone(zone.id, 'default');
          if (window.AudioManager && typeof window.AudioManager.playInteract === 'function') window.AudioManager.playInteract();
        });
        list.appendChild(btn);
      });
      this.syncFastTravelUI();
    },

    updateHud() {
      const zone = this.getCurrentZone();
      const el = document.getElementById('hud-zone');
      if (el) {
        el.textContent = GameState.interiorActual
          ? `Interior: ${zone ? (zone.shortName || zone.name) : '-'}`
          : 'Ciudad: Bucaramanga';
      }
      this.syncFastTravelUI();
      if (window.RedStar && typeof window.RedStar.ui !== 'undefined') {
        if (window.RedStar.ui && typeof window.RedStar.ui.syncHud === 'function') {
          window.RedStar.ui.syncHud();
        }
      }
    },

    syncFastTravelUI() {
      const list = document.getElementById('fast-travel-list');
      if (!list) return;
      list.querySelectorAll('.fast-travel-item').forEach((item) => {
        item.classList.toggle('active', item.dataset.zoneId === this.currentZoneId);
      });
    },

    toggleFastTravel() {
      if (this.fastTravelOpen) this.closeFastTravel();
      else this.openFastTravel();
    },

    openFastTravel() {
      this.ensureHudElements();
      this.renderFastTravelList();
      this.fastTravelOpen = true;
      const modal = document.getElementById('fast-travel');
      if (modal) {
        modal.classList.remove('hidden');
        modal.setAttribute('aria-hidden', 'false');
      }
      GameState.keys = {};
    },

    closeFastTravel() {
      this.fastTravelOpen = false;
      const modal = document.getElementById('fast-travel');
      if (modal) {
        modal.classList.add('hidden');
        modal.setAttribute('aria-hidden', 'true');
      }
    },

    // --------------------------------------------------------
    // Render
    // --------------------------------------------------------
    render(ctx, zone) {
      if (!ctx || !zone) return;
      this.drawDecorations(ctx, zone);
    },

    renderPortals(ctx, zone) {
      if (!ctx || !zone) return;
      this.drawPortals(ctx, zone);
      this.drawDoorways(ctx, zone);
    },

    drawDecorations(ctx, zone) {
      const decorations = zone.decorations || [];
      const isCity = zone.id === 'bucaramanga';
      const art = window.CityArt;
      const view = art.viewRect(60);
      const asphalt = art.pattern(ctx, 'asphalt');
      const sidewalk = art.pattern(ctx, 'sidewalk');
      const grass = art.pattern(ctx, 'grass');
      const campusGrass = art.pattern(ctx, 'campus');
      for (let i = 0; i < decorations.length; i++) {
        const d = decorations[i];
        if (isCity) {
          if (d.type === 'elevated' || d.type === 'diagonalRoad') {
            const bx = Math.min(d.x1, d.x2) - d.width;
            const by = Math.min(d.y1, d.y2) - d.width;
            const bw = Math.abs(d.x2 - d.x1) + d.width * 2;
            const bh = Math.abs(d.y2 - d.y1) + d.width * 2;
            if (!art.visible(view, bx, by, bw, bh)) continue;
          } else if (d.w != null) { if (!art.visible(view, d.x, d.y, d.w, d.h)) continue; }
          else if (d.type === 'lane') { if (!art.visible(view, d.x, d.y, d.axis === 'h' ? d.len : 2, d.axis === 'v' ? d.len : 2)) continue; }
          else if (d.type === 'tree' || d.type === 'light') { if (!art.visible(view, d.x - 32, d.y - 32, 64, 64)) continue; }
        }
        if (d.type === 'tree') {
          art.tree(ctx, d.x, d.y, d.r);
        } else if (d.type === 'light') {
          art.drawLight(ctx, d, window.Traffic.time);
        } else if (d.type === 'campus') {
          ctx.fillStyle = campusGrass;
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeStyle = 'rgba(180,240,220,0.45)';
          ctx.lineWidth = 3;
          ctx.strokeRect(d.x, d.y, d.w, d.h);
          art.tag(ctx, d.label, d.x + d.w / 2, d.y + d.h / 2, '#d9ffe9', 13);
        } else if (d.type === 'path') {
          ctx.fillStyle = sidewalk;
          ctx.fillRect(d.x, d.y, d.w, d.h);
        } else if (d.type === 'road') {
          ctx.fillStyle = asphalt;
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeStyle = 'rgba(0,0,0,0.25)';
          ctx.lineWidth = 1;
          ctx.strokeRect(d.x + 0.5, d.y + 0.5, d.w - 1, d.h - 1);
        } else if (d.type === 'sidewalk') {
          // Andén perimetral de la manzana (ancho variable, bajo los edificios)
          const sw = d.sw || 34;
          ctx.fillStyle = sidewalk;
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeStyle = 'rgba(200, 220, 240, 0.45)';
          ctx.lineWidth = 3;
          ctx.strokeRect(d.x + 1.5, d.y + 1.5, d.w - 3, d.h - 3);
          // Interior de la manzana: suelo más oscuro
          ctx.fillStyle = art.pattern(ctx, 'ground');
          ctx.fillRect(d.x + sw, d.y + sw, Math.max(0, d.w - sw * 2), Math.max(0, d.h - sw * 2));
        } else if (d.type === 'crosswalk') {
          ctx.save();
          ctx.fillStyle = 'rgba(235, 242, 250, 0.62)';
          if (d.axis === 'v') {
            for (let sx = d.x + 4; sx < d.x + d.w - 8; sx += 12) {
              ctx.fillRect(sx, d.y, 6, d.h);
            }
          } else {
            for (let sy = d.y + 4; sy < d.y + d.h - 8; sy += 12) {
              ctx.fillRect(d.x, sy, d.w, 6);
            }
          }
          ctx.restore();
        } else if (d.type === 'stadium') {
          this._drawStadium(ctx, d, zone);
        } else if (d.type === 'park') {
          ctx.fillStyle = grass;
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeStyle = zone.theme.parkStroke;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(d.x + 0.5, d.y + 0.5, d.w - 1, d.h - 1);
          ctx.fillStyle = sidewalk;
          ctx.fillRect(d.x + d.w / 2 - 18, d.y, 36, d.h);
          ctx.fillRect(d.x, d.y + d.h / 2 - 18, d.w, 36);
          if (d.label) art.tag(ctx, d.label, d.x + d.w / 2, d.y + d.h / 2, '#d9ffe9', 13);
        } else if (d.type === 'plaza') {
          ctx.fillStyle = zone.theme.plaza;
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeStyle = 'rgba(255,255,255,0.08)';
          ctx.strokeRect(d.x + 0.5, d.y + 0.5, d.w - 1, d.h - 1);
          if (d.label) this._drawMapLabel(ctx, d.label, d.x + 6, d.y - 6, zone);
        } else if (d.type === 'lane') {
          ctx.save();
          ctx.strokeStyle = zone.theme.roadLine;
          ctx.lineWidth = 2;
          ctx.setLineDash([14, 12]);
          ctx.beginPath();
          if (d.axis === 'h') { ctx.moveTo(d.x, d.y + 0.5); ctx.lineTo(d.x + d.len, d.y + 0.5); }
          else { ctx.moveTo(d.x + 0.5, d.y); ctx.lineTo(d.x + 0.5, d.y + d.len); }
          ctx.stroke();
          ctx.restore();
        } else if (d.type === 'crime') {
          // Contorno de tiza de la escena del crimen (Caso 1)
          ctx.save();
          ctx.strokeStyle = 'rgba(225, 235, 245, 0.34)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.ellipse(d.x, d.y, 20, 32, 0.25, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          if (d.label) this._drawMapLabel(ctx, d.label, d.x - 60, d.y + 52, zone, false);
        } else if (d.type === 'redstar') {
          // Estrella roja trazada a mano junto al cuerpo
          const size = d.size || 18;
          ctx.save();
          ctx.translate(d.x, d.y);
          ctx.shadowColor = '#ff4b4b';
          ctx.shadowBlur = GameState.modoObservacion ? 24 : 12;
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? size : size * 0.44;
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.strokeStyle = '#ff5f5f';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.fillStyle = 'rgba(211, 90, 90, 0.28)';
          ctx.fill();
          ctx.restore();
        } else if (d.type === 'diagonalRoad') {
          ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.38)'; ctx.lineWidth = d.width + 18; ctx.beginPath(); ctx.moveTo(d.x1 + 8, d.y1 + 10); ctx.lineTo(d.x2 + 8, d.y2 + 10); ctx.stroke(); ctx.strokeStyle = '#536176'; ctx.lineWidth = d.width + 10; ctx.beginPath(); ctx.moveTo(d.x1, d.y1); ctx.lineTo(d.x2, d.y2); ctx.stroke(); ctx.strokeStyle = asphalt; ctx.lineWidth = d.width; ctx.stroke(); ctx.strokeStyle = 'rgba(220,230,240,.42)'; ctx.lineWidth = 2; ctx.setLineDash([18, 16]); ctx.beginPath(); ctx.moveTo(d.x1, d.y1); ctx.lineTo(d.x2, d.y2); ctx.stroke(); ctx.restore();
          art.tag(ctx, d.name, (d.x1 + d.x2) / 2, (d.y1 + d.y2) / 2, '#d4e2f2', 11);
        } else if (d.type === 'elevated') {
          // Corredor elevado (Viaducto Provincial / vía a Morrorico-Pamplona)
          ctx.save();
          ctx.lineCap = 'butt';
          ctx.strokeStyle = 'rgba(0,0,0,0.45)';
          ctx.lineWidth = d.width + 18;
          ctx.beginPath();
          ctx.moveTo(d.x1 + 14, d.y1 + 18);
          ctx.lineTo(d.x2 + 14, d.y2 + 18);
          ctx.stroke();
          ctx.strokeStyle = '#566579';
          ctx.lineWidth = d.width + 14;
          ctx.beginPath();
          ctx.moveTo(d.x1, d.y1);
          ctx.lineTo(d.x2, d.y2);
          ctx.stroke();
          ctx.strokeStyle = asphalt;
          ctx.lineWidth = d.width;
          ctx.beginPath();
          ctx.moveTo(d.x1, d.y1);
          ctx.lineTo(d.x2, d.y2);
          ctx.stroke();
          ctx.strokeStyle = zone.theme.roadLine;
          ctx.lineWidth = 2;
          ctx.setLineDash([16, 14]);
          ctx.beginPath();
          ctx.moveTo(d.x1, d.y1);
          ctx.lineTo(d.x2, d.y2);
          ctx.stroke();
          ctx.restore();
          art.tag(ctx, d.name, (d.x1 + d.x2) / 2, (d.y1 + d.y2) / 2, '#cfe4f5', 11);
        } else if (d.type === 'label') {
          if (isCity) art.tagLeft(ctx, d.text, d.x, d.y, '#bcd6ee', 11);
          else this._drawMapLabel(ctx, d.text, d.x, d.y, zone, d.large !== false);
        } else if (d.type === 'room') {
          // Suelo propio de cada habitación (plano tipo GTA SA)
          ctx.fillStyle = d.floor || zone.theme.floorA;
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeStyle = 'rgba(150, 200, 225, 0.06)';
          ctx.lineWidth = 1;
          for (let tx = d.x + 32; tx < d.x + d.w; tx += 32) {
            ctx.beginPath(); ctx.moveTo(tx + 0.5, d.y); ctx.lineTo(tx + 0.5, d.y + d.h); ctx.stroke();
          }
          for (let ty = d.y + 32; ty < d.y + d.h; ty += 32) {
            ctx.beginPath(); ctx.moveTo(d.x, ty + 0.5); ctx.lineTo(d.x + d.w, ty + 0.5); ctx.stroke();
          }
          if (d.name) {
            this._drawMapLabel(ctx, d.name.toUpperCase(), d.x + 12, d.y + 22, zone, false);
          }
        } else if (d.type === 'exitsign') {
          ctx.save();
          ctx.font = 'bold 10px "Consolas", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = zone.theme.accent || '#6fe7ff';
          ctx.globalAlpha = 0.85;
          ctx.fillText('▼ ' + (d.label || 'SALIDA') + ' ▼', d.x, d.y);
          ctx.restore();
        } else if (d.type === 'hospitalCross') {
          const s = d.size || 20;
          ctx.save();
          ctx.fillStyle = 'rgba(255, 110, 110, 0.85)';
          ctx.fillRect(d.x - s * 0.25, d.y - s, s * 0.5, s * 2);
          ctx.fillRect(d.x - s, d.y - s * 0.25, s * 2, s * 0.5);
          ctx.restore();
        }
      }
    },

    _drawFurniture(ctx, f) {
      const palette = { bed: ['#4b526b', '#d6d9e3'], wardrobe: ['#5c463b', '#9a765c'], counter: ['#5a4035', '#b48a62'], shelf: ['#554638', '#a17d5b'], desk: ['#594333', '#b48a5f'], chair: ['#43566b', '#9bb2c7'], sofa: ['#485b70', '#91a6b9'], table: ['#72563d', '#c19a6c'], plant: ['#315f43', '#57956a'] };
      const colors = palette[f.kind] || palette.table;
      ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(f.x + 5, f.y + 6, f.w, f.h); ctx.fillStyle = colors[0]; ctx.fillRect(f.x, f.y, f.w, f.h); ctx.strokeStyle = 'rgba(220,235,245,.32)'; ctx.lineWidth = 2; ctx.strokeRect(f.x + 1, f.y + 1, f.w - 2, f.h - 2);
      if (f.kind === 'bed') { ctx.fillStyle = colors[1]; ctx.fillRect(f.x + 8, f.y + 8, f.w - 16, 26); ctx.fillStyle = '#b8c3d2'; ctx.fillRect(f.x + 12, f.y + 12, Math.min(42, f.w / 3), 18); }
      else if (f.kind === 'desk' || f.kind === 'counter') { ctx.fillStyle = colors[1]; ctx.fillRect(f.x + 8, f.y + 6, Math.max(12, f.w - 16), 5); }
      else if (f.kind === 'plant') { ctx.fillStyle = colors[1]; ctx.beginPath(); ctx.arc(f.x + f.w / 2, f.y + f.h / 2, Math.min(f.w, f.h) * .34, 0, Math.PI * 2); ctx.fill(); }
      else if (f.kind === 'shelf') { ctx.strokeStyle = colors[1]; for (let y = f.y + 12; y < f.y + f.h; y += 12) { ctx.beginPath(); ctx.moveTo(f.x + 5, y); ctx.lineTo(f.x + f.w - 5, y); ctx.stroke(); } }
      ctx.restore();
    },

    _drawMapLabel(ctx, text, x, y, zone, large) {
      ctx.save();
      ctx.font = large ? 'bold 13px "Segoe UI", Arial, sans-serif' : '10px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = zone.theme.label || 'rgba(215,227,242,0.55)';
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillText(text, x, y);
      ctx.restore();
    },

    _drawStadium(ctx, d, zone) {
      ctx.save();
      // Graderías en niveles concéntricos
      ctx.fillStyle = '#172538';
      ctx.fillRect(d.x, d.y, d.w, d.h);
      for (let i = 0; i < 7; i++) {
        const inset = 12 + i * 12;
        ctx.strokeStyle = i % 2 === 0 ? '#2f4766' : '#243852';
        ctx.lineWidth = 10;
        ctx.strokeRect(d.x + inset, d.y + inset, d.w - inset * 2, d.h - inset * 2);
      }
      // Cancha de fútbol visible
      const px = d.x + 118;
      const py = d.y + 122;
      const pw = d.w - 236;
      const ph = d.h - 244;
      ctx.fillStyle = '#1c5e3a';
      ctx.fillRect(px, py, pw, ph);
      // Franjas de césped
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      for (let i = 0; i < 8; i += 2) {
        ctx.fillRect(px + (pw / 8) * i, py, pw / 8, ph);
      }
      ctx.strokeStyle = 'rgba(235, 250, 240, 0.65)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 4, py + 4, pw - 8, ph - 8);
      ctx.beginPath();
      ctx.moveTo(px + pw / 2, py + 4);
      ctx.lineTo(px + pw / 2, py + ph - 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px + pw / 2, py + ph / 2, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeRect(px + 4, py + ph / 2 - 44, 38, 88);
      ctx.strokeRect(px + pw - 42, py + ph / 2 - 44, 38, 88);
      // Arcos
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.strokeRect(px - 8, py + ph / 2 - 16, 10, 32);
      ctx.strokeRect(px + pw - 2, py + ph / 2 - 16, 10, 32);
      if (d.label) {
        this._drawMapLabel(ctx, d.label, d.x + 14, d.y + d.h - 38, zone, false);
      }
      ctx.restore();
    },

    drawPortals(ctx, zone) {
      const portals = (GameState.portals && GameState.portals.length) ? GameState.portals : (zone.portals || []);
      for (let i = 0; i < portals.length; i++) {
        const p = portals[i];
        const color = p.color || zone.theme.accent;
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = p.active ? 18 : 8;
        ctx.fillStyle = this._hexToRgba(color, 0.16);
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);
        ctx.restore();
        if (p.active) {
          ctx.save();
          ctx.font = '11px "Consolas", monospace';
          ctx.fillStyle = '#eaf6ff';
          ctx.fillText(p.name, p.x + 4, p.y - 4);
          ctx.restore();
        }
      }
    },

    drawDoorways(ctx, zone) {
      const doorways = (GameState.doorways && GameState.doorways.length) ? GameState.doorways : (zone.doorways || []);
      for (let i = 0; i < doorways.length; i++) {
        const d = doorways[i];
        const color = d.color || zone.theme.accent;
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = GameState.modoObservacion ? 26 : (d.active ? 20 : 10);
        ctx.fillStyle = this._hexToRgba(color, GameState.modoObservacion ? 0.30 : 0.18);
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.strokeStyle = color;
        ctx.lineWidth = GameState.modoObservacion ? 2.5 : 1.8;
        ctx.strokeRect(d.x + 0.5, d.y + 0.5, d.w - 1, d.h - 1);
        ctx.restore();

        // Etiqueta en modo observación o cercanía
        if (GameState.modoObservacion || d.active) {
          ctx.save();
          ctx.font = '11px "Consolas", monospace';
          ctx.fillStyle = GameState.modoObservacion ? '#eaf6ff' : '#cfe8f7';
          ctx.textBaseline = 'bottom';
          ctx.fillText(`[E] ${d.name}`, d.x - 12, d.y - 6);
          ctx.restore();
        }
      }
    },

    _hexToRgba(hex, alpha) {
      if (!hex || hex[0] !== '#' || (hex.length !== 7 && hex.length !== 4)) {
        return `rgba(111,231,255,${alpha})`;
      }
      let r, g, b;
      if (hex.length === 4) {
        r = parseInt(hex[1] + hex[1], 16); g = parseInt(hex[2] + hex[2], 16); b = parseInt(hex[3] + hex[3], 16);
      } else {
        r = parseInt(hex.slice(1, 3), 16); g = parseInt(hex.slice(3, 5), 16); b = parseInt(hex.slice(5, 7), 16);
      }
      return `rgba(${r},${g},${b},${alpha})`;
    }
  };

  window.MapManager = MapManager;
  window.GameMap = MapManager;
})();
