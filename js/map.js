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

  // Distritos con rumores y referencias para los peatones
  const DISTRICTS = [
    { name: 'Cabecera', x: 620, y: 32, w: 1800, h: 588, hint: 'La Sede del DIB queda al oriente, sobre la avenida que baja al Centro.', rumor: 'En Cabecera dicen que el DIB ha estado moviendo agentes toda la noche.' },
    { name: 'Centro · Parque Santander', x: 2420, y: 620, w: 900, h: 800, hint: 'Parque Santander está en pleno Centro; sigue la carrera hasta el DIB.', rumor: 'Cerca de Parque Santander vieron a un hombre con una chaqueta oscura antes del crimen.' },
    { name: 'San Pío', x: 4220, y: 1420, w: 900, h: 800, hint: 'San Pío está al sur del Centro; el Hospital Universitario sigue más abajo.', rumor: 'En San Pío comentan que una ambulancia pasó dos veces por la avenida.' },
    { name: 'La Flora', x: 2420, y: 2220, w: 900, h: 800, hint: 'La Flora queda junto al Estadio Américo Montanini, hacia el oriente.', rumor: 'En La Flora nadie dormía: la gente hablaba del estadio y de la estrella roja.' },
    { name: 'Estadio · Kennedy', x: 3320, y: 2220, w: 900, h: 1600, hint: 'El Estadio Américo Montanini tiene su acceso norte desde La Flora.', rumor: 'Los vendedores del estadio dicen que un tipo preguntó por Elena Vargas.' },
    { name: 'Hospital · El Polo', x: 4220, y: 2220, w: 1800, h: 800, hint: 'El Hospital Universitario está en la manzana grande; su entrada da al sur.', rumor: 'En el Hospital Universitario llegó un herido sin identificación anoche.' },
    { name: 'Cañaveral', x: 5120, y: 3020, w: 1280, h: 1000, hint: 'Cañaveral está al sureste; la casa del sospechoso tiene acceso por la avenida.', rumor: 'En Cañaveral hay un auto estacionado que nadie reclama desde el martes.' },
    { name: 'Estación · Belén', x: 32, y: 1420, w: 1488, h: 800, hint: 'La Estación de tren queda al occidente, cerca del barrio Belén.', rumor: 'Un viajero de la estación dijo haber visto a Mateo salir con un maletín.' },
    { name: 'La Rosita · DIB', x: 620, y: 32, w: 900, h: 588, hint: 'La Sede del DIB está al norte de la avenida principal.', rumor: 'Los agentes del DIB no han salido de reunión desde las diez.' },
    { name: 'Bar El Ámbar', x: 5120, y: 620, w: 900, h: 800, hint: 'El Bar El Ámbar está en la esquina de Cabecera; pregunta por el informante.', rumor: 'El Bar El Ámbar cerró temprano, pero el informante todavía estaba adentro.' },
    { name: 'Aeropuerto · Los Ángeles', x: 5120, y: 32, w: 1280, h: 588, hint: 'El Aeropuerto está al noreste, con control de seguridad en el interior.', rumor: 'En el aeropuerto revisaron un vuelo de salida antes de tiempo.' }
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
    const opts = {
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
    return opts;
  }

  /**
   * Peatones de ambiente: 50 individuos con roles y rutas cortas sobre vías,
   * andenes y parques (sin solaparse con edificios sólidos).
   */
  function buildPedestrians() {
    const list = [];
    let n = 0;
    function add(role, x, y, patrol, axis) {
      n++;
      const district = districtAt(x, y);
      const isStory = false;
      const names = {
        civil: 'Peatón', policia: 'Policía', vendedor: 'Vendedor',
        sospechoso: 'Sospechoso', testigo: 'Testigo'
      };
      list.push({
        id: 'peaton_' + n,
        name: names[role] || 'Peatón',
        role,
        district: district.name,
        rumor: district.rumor,
        hint: district.hint,
        x, y,
        angle: axis === 'y' ? (seeded(n * 23) > 0.5 ? Math.PI / 2 : -Math.PI / 2) : (seeded(n * 29) > 0.5 ? 0 : Math.PI),
        patrol,
        patrolAxis: axis || 'x',
        patrolPhase: seeded(n * 31) * Math.PI * 2,
        opts: pedestrianStyle(n, role),
        ambient: true,
        storyNpc: isStory
      });
    }

    // Policías en puntos clave (pocos, con patrullaje)
    add('policia', 670, 675, 70, 'x');
    add('policia', 2470, 1475, 80, 'x');
    add('policia', 4320, 2275, 60, 'y');
    add('policia', 3320, 2275, 70, 'x');
    add('policia', 5120, 3075, 65, 'y');

    // Vendedores en esquinas y puestos (estacionarios)
    add('vendedor', 602, 1470, 0, 'x');
    add('vendedor', 1502, 620, 0, 'x');
    add('vendedor', 2402, 1460, 0, 'x');
    add('vendedor', 3302, 2260, 0, 'x');
    add('vendedor', 3740, 2325, 0, 'x'); // acceso al Estadio
    add('vendedor', 4202, 3060, 0, 'x');
    add('vendedor', 5102, 1470, 0, 'x');

    // Sospechosos y testigos sueltos (conectados con la atmósfera del caso)
    add('sospechoso', 1940, 330, 25, 'x');
    add('sospechoso', 5520, 1270, 20, 'x');
    add('sospechoso', 4760, 2880, 25, 'x');
    add('testigo', 2920, 1040, 22, 'x');
    add('testigo', 4700, 2270, 20, 'x');
    add('testigo', 3650, 3050, 24, 'x');

    // Civiles sobre carreras, avenidas, andenes y parques (hasta 50)
    const roadSpots = [
      [670, 320, 'y'], [670, 900, 'y'], [670, 1700, 'y'], [670, 2600, 'y'], [670, 3500, 'y'], [670, 4300, 'y'],
      [1570, 320, 'y'], [1570, 980, 'y'], [1570, 1800, 'y'], [1570, 2700, 'y'], [1570, 3500, 'y'], [1570, 4300, 'y'],
      [2470, 320, 'y'], [2470, 1050, 'y'], [2470, 1850, 'y'], [2470, 2700, 'y'], [2470, 3500, 'y'], [2470, 4300, 'y'],
      [3370, 320, 'y'], [3370, 1050, 'y'], [3370, 1850, 'y'], [3370, 2700, 'y'], [3370, 3500, 'y'], [3370, 4300, 'y'],
      [4270, 320, 'y'], [4270, 1050, 'y'], [4270, 1850, 'y'], [4270, 2700, 'y'], [4270, 3500, 'y'], [4270, 4300, 'y'],
      [5170, 320, 'y'], [5170, 1050, 'y'], [5170, 1850, 'y'], [5170, 2700, 'y'], [5170, 3500, 'y'], [5170, 4300, 'y'],
      [6070, 900, 'y'], [6070, 2600, 'y'], [6070, 4300, 'y'],
      [1000, 675, 'x'], [1900, 675, 'x'], [2800, 675, 'x'], [4600, 675, 'x'], [5500, 675, 'x'],
      [1000, 1475, 'x'], [1900, 1475, 'x'], [3000, 1475, 'x'], [3900, 1475, 'x'], [4800, 1475, 'x'], [5600, 1475, 'x'],
      [1000, 2275, 'x'], [1900, 2275, 'x'], [3000, 2275, 'x'], [3900, 2275, 'x'], [4800, 2275, 'x'], [5600, 2275, 'x'],
      [1000, 3075, 'x'], [1900, 3075, 'x'], [3000, 3075, 'x'], [3900, 3075, 'x'], [4800, 3075, 'x'], [5600, 3075, 'x'],
      [1000, 3875, 'x'], [1900, 3875, 'x'], [3000, 3875, 'x'], [3900, 3875, 'x'], [4800, 3875, 'x'], [5600, 3875, 'x'],
      [1900, 320, 'x'], [2900, 1050, 'x'], [4700, 1710, 'x'], [5600, 2550, 'x'], [2900, 2650, 'x']
    ];
    // Ampliación oriental y sur: van primero para que la zona nueva tenga vida
    roadSpots.unshift(
      [6970, 320, 'y'], [6970, 1900, 'y'], [6970, 3400, 'y'], [6970, 5100, 'y'],
      [6500, 675, 'x'], [7400, 2275, 'x'], [6500, 3875, 'x'], [2900, 4675, 'x'], [6500, 4675, 'x'], [1000, 4675, 'x']
    );
    for (let i = 0; i < roadSpots.length && n < 66; i++) {
      const s = roadSpots[i];
      add('civil', s[0], s[1], 22 + Math.floor(seeded(i * 41 + 9) * 36), s[2]);
    }
    return list;
  }

  // ----------------------------------------------------------
  // CIUDAD UNIFICADA: BUCARAMANGA (6400 x 4800)
  // Carreras y avenidas anchas, manzanas reales con andenes y
  // distritos/landmarks etiquetados directamente en el canvas.
  // ----------------------------------------------------------
  const CITY_WIDTH = 8000;
  const CITY_HEIGHT = 5800;
  const CARRERAS_X = [620, 1520, 2420, 3320, 4220, 5120, 6020, 6920]; // ancho 100
  const AVENIDAS_Y = [620, 1420, 2220, 3020, 3820, 4620]; // ancho 110
  const ROAD_W = 100;
  const ROAD_H = 110;

  function blockBounds(col, row) {
    const x0 = col === 0 ? 32 : CARRERAS_X[col - 1] + ROAD_W;
    const x1 = col === CARRERAS_X.length ? CITY_WIDTH - 32 : CARRERAS_X[col];
    const y0 = row === 0 ? 32 : AVENIDAS_Y[row - 1] + ROAD_H;
    const y1 = row === AVENIDAS_Y.length ? CITY_HEIGHT - 32 : AVENIDAS_Y[row];
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  function seeded(seed) {
    const v = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  }

  // Edificios emblemáticos por manzana ("col,row")
  const LANDMARK_BUILDINGS = {
    '1,0': [
      { x: 820, y: 120, w: 340, h: 250, type: 'building', label: 'Sede DIB' },
      { x: 1240, y: 140, w: 210, h: 220, type: 'building' }
    ],
    '0,1': [
      { x: 140, y: 860, w: 300, h: 230, type: 'building', label: 'Casa de Andrés' }
    ],
    '0,2': [
      { x: 140, y: 1620, w: 340, h: 240, type: 'building', label: 'Estación de tren' },
      { x: 500, y: 1680, w: 80, h: 180, type: 'building' }
    ],
    '5,0': [
      { x: 4460, y: 180, w: 420, h: 220, type: 'building', label: 'Concesionario' }
    ],
    '6,0': [
      { x: 5320, y: 120, w: 520, h: 240, type: 'building', label: 'Aeropuerto' }
    ],
    '6,1': [
      { x: 5340, y: 860, w: 340, h: 230, type: 'building', label: 'Bar El Ámbar' }
    ],
    '5,2': [
      { x: 4360, y: 1610, w: 300, h: 180, type: 'building', label: 'Parroquia San Pío' },
      { x: 4740, y: 1610, w: 260, h: 180, type: 'building' }
    ],
    '6,2': [
      { x: 5340, y: 1620, w: 560, h: 220, type: 'building', label: 'Clínicas' }
    ],
    '5,3': [
      { x: 4420, y: 2410, w: 600, h: 400, type: 'building', kind: 'hospital', label: 'HOSPITAL UNIVERSITARIO' }
    ],
    '6,4': [
      { x: 5380, y: 3260, w: 360, h: 240, type: 'building', label: 'Casa del sospechoso' }
    ]
  };

  // Manzanas especiales sin edificios genéricos (parques, estadio, hospital)
  const SPECIAL_BLOCKS = new Set([
    '1,0', '0,1', '2,0', '3,1', '0,2', '5,0', '6,0', '6,1',
    '5,2', '6,2', '4,3', '5,3', '6,4',
    '3,0', '4,0', '4,1', '7,0', '7,4', '8,3', '7,5'
  ]);

  // Campus universitarios y puntos metropolitanos (bloques sólidos con color propio)
  const campusB = (x, y, w, h, color, label) => ({ x, y, w, h, color, label, type: 'building' });
  const CAMPUSES = [
    { block: '3,0', name: 'UIS · Universidad Industrial de Santander', buildings: [
      campusB(2580, 90, 290, 150, '#3f7d55', 'UIS · Biblioteca'), campusB(2950, 90, 300, 150, '#3f7d55', 'UIS'),
      campusB(2580, 360, 230, 180, '#4c6f5c'), campusB(3020, 360, 230, 180, '#4c6f5c', 'UIS · Ingenierías')] },
    { block: '4,0', name: 'UDI · Universitaria de Investigación y Desarrollo', buildings: [
      campusB(3490, 100, 300, 190, '#8a4650', 'UDI'), campusB(3870, 100, 280, 190, '#7a4a55'),
      campusB(3620, 380, 400, 150, '#8a4650', 'UDI · Laboratorios')] },
    { block: '4,1', name: 'SENA · Centro de formación', buildings: [
      campusB(3490, 800, 320, 200, '#4d8a3a', 'SENA'), campusB(3890, 800, 260, 200, '#4d8a3a'),
      campusB(3490, 1130, 660, 190, '#5d7f45', 'SENA · Talleres')] },
    { block: '7,0', name: 'UTS · Unidades Tecnológicas de Santander', buildings: [
      campusB(6190, 100, 310, 200, '#356a9a', 'UTS'), campusB(6580, 100, 270, 200, '#356a9a'),
      campusB(6300, 390, 440, 140, '#47668a', 'UTS · Aulas')] },
    { block: '7,4', name: 'Cañaveral · Centro comercial', buildings: [
      campusB(6200, 3220, 640, 330, '#8a7440', 'CENTRO COMERCIAL CAÑAVERAL')] },
    { block: '8,3', name: 'Terminal Metropolitana', buildings: [
      campusB(7100, 2430, 700, 260, '#6a5c86', 'TERMINAL METROPOLITANA')] }
  ];

  const LANDMARKS = [
    ['Sede DIB', 'DIB', 990, 250, '#6fe7ff'], ['Casa de Andrés', 'Casa de Andrés', 290, 975, '#ff8b8b'],
    ['Bar El Ámbar', 'Bar El Ámbar', 5510, 975, '#ffb87a'], ['Estación de tren', 'Estación', 310, 1740, '#9ad0a8'],
    ['Aeropuerto', 'Aeropuerto', 5580, 240, '#8fd3ff'], ['Casa del sospechoso', 'Casa sospechoso', 5560, 3380, '#ffd38a'],
    ['Parque Santander', 'Parque Santander', 2920, 1060, '#6fd39b'], ['Parque de las Palmas', 'Cabecera', 2020, 330, '#6fd39b'],
    ['Estadio Américo Montanini', 'Estadio A. Montanini', 3820, 2660, '#8fe7a8'],
    ['Hospital Universitario', 'Hospital Univ.', 4720, 2610, '#ff7b7b'],
    ['UIS', 'UIS', 2920, 300, '#8dffa8'], ['UDI', 'UDI', 3820, 320, '#ff9ca8'], ['SENA', 'SENA', 3820, 1065, '#b7f27a'],
    ['UTS', 'UTS', 6520, 320, '#8fc4ff'], ['Cañaveral', 'Cañaveral', 6520, 3385, '#ffd966'],
    ['Acceso metropolitano', 'Acceso metropolitano', 7820, 3075, '#c9a7ff'], ['Concesionario', 'Concesionario', 4670, 455, '#ffd38a']
  ].map((l) => ({ name: l[0], short: l[1], x: l[2], y: l[3], color: l[4] }));

  function buildCity() {
    const obstacles = [
      { x: 0, y: 0, w: CITY_WIDTH, h: 32, type: 'wall' },
      { x: 0, y: CITY_HEIGHT - 32, w: CITY_WIDTH, h: 32, type: 'wall' },
      { x: 0, y: 0, w: 32, h: CITY_HEIGHT, type: 'wall' },
      { x: CITY_WIDTH - 32, y: 0, w: 32, h: CITY_HEIGHT, type: 'wall' }
    ];
    const decorations = [];

    // Vías principales: avenidas horizontales y carreras verticales
    AVENIDAS_Y.forEach((y) => {
      decorations.push({ type: 'road', x: 0, y, w: CITY_WIDTH, h: ROAD_H });
      decorations.push({ type: 'lane', axis: 'h', x: 40, y: y + ROAD_H / 2, len: CITY_WIDTH - 80 });
    });
    CARRERAS_X.forEach((x) => {
      decorations.push({ type: 'road', x, y: 0, w: ROAD_W, h: CITY_HEIGHT });
      decorations.push({ type: 'lane', axis: 'v', x: x + ROAD_W / 2, y: 40, len: CITY_HEIGHT - 80 });
    });
    // Cebras en los cuatro costados de cada intersección
    AVENIDAS_Y.forEach((y) => CARRERAS_X.forEach((x) => {
      [y - 36, y + ROAD_H + 6].forEach((cy) => decorations.push({ type: 'crosswalk', x: x + 6, y: cy, axis: 'v', w: ROAD_W - 12, h: 30 }));
      [x - 36, x + ROAD_W + 6].forEach((cx) => decorations.push({ type: 'crosswalk', x: cx, y: y + 6, axis: 'h', w: 30, h: ROAD_H - 12 }));
    }));

    // Manzanas: andenes perimetrales + edificios
    for (let col = 0; col <= CARRERAS_X.length; col++) {
      for (let row = 0; row <= AVENIDAS_Y.length; row++) {
        const b = blockBounds(col, row);
        decorations.push({ type: 'sidewalk', x: b.x, y: b.y, w: b.w, h: b.h });
        const key = col + ',' + row;
        if (LANDMARK_BUILDINGS[key]) {
          obstacles.push(...LANDMARK_BUILDINGS[key]);
        } else if (!SPECIAL_BLOCKS.has(key)) {
          // Manzana residencial/comercial con 2-4 edificios separados por andenes
          const inset = 28;
          const gap = 24;
          const innerW = b.w - inset * 2;
          const innerH = b.h - inset * 2;
          const splitX = innerW > 420 ? 2 : 1;
          const splitY = innerH > 420 ? 2 : 1;
          const cellW = (innerW - gap * (splitX - 1)) / splitX;
          const cellH = (innerH - gap * (splitY - 1)) / splitY;
          for (let sx = 0; sx < splitX; sx++) {
            for (let sy = 0; sy < splitY; sy++) {
              const seed = col * 31 + row * 17 + sx * 7 + sy * 3;
              const pad = 8 + Math.floor(seeded(seed) * 14);
              obstacles.push({
                x: Math.round(b.x + inset + sx * (cellW + gap) + pad),
                y: Math.round(b.y + inset + sy * (cellH + gap) + pad),
                w: Math.round(cellW - pad * 2),
                h: Math.round(cellH - pad * 2),
                type: 'building'
              });
            }
          }
        }
      }
    }

    // Campus y centros metropolitanos
    CAMPUSES.forEach((c) => {
      const [col, row] = c.block.split(',').map(Number);
      const b = blockBounds(col, row);
      decorations.push({ type: 'campus', x: b.x + 24, y: b.y + 24, w: b.w - 48, h: b.h - 48, label: c.name });
      decorations.push({ type: 'path', x: b.x + b.w / 2 - 26, y: b.y + 24, w: 52, h: b.h - 48 });
      decorations.push({ type: 'path', x: b.x + 24, y: b.y + b.h / 2 - 22, w: b.w - 48, h: 44 });
      obstacles.push(...c.buildings);
    });

    // Parques de la ampliación
    decorations.push(
      { type: 'park', x: 6150, y: 4000, w: 740, h: 560, label: 'Parque Cañaveral' },
      { type: 'park', x: 7060, y: 1520, w: 860, h: 620, label: 'Parque Lagos del Cacique' }
    );

    // Arbolado: bordes de manzana y zonas verdes
    for (let col = 0; col <= CARRERAS_X.length; col++) {
      for (let row = 0; row <= AVENIDAS_Y.length; row++) {
        const b = blockBounds(col, row);
        for (let x = b.x + 60; x < b.x + b.w - 40; x += 150) {
          decorations.push({ type: 'tree', x, y: b.y + 17, r: 17 }, { type: 'tree', x: x + 60, y: b.y + b.h - 17, r: 17 });
        }
        for (let y = b.y + 110; y < b.y + b.h - 80; y += 170) {
          decorations.push({ type: 'tree', x: b.x + 17, y, r: 16 }, { type: 'tree', x: b.x + b.w - 17, y: y + 50, r: 16 });
        }
      }
    }
    decorations.filter((d) => d.type === 'park').forEach((p, k) => {
      let i = 0;
      for (let x = p.x + 45; x < p.x + p.w - 30; x += 96) {
        for (let y = p.y + 45; y < p.y + p.h - 30; y += 96) {
          i++;
          const jx = (seeded(i * 7 + k) - 0.5) * 44;
          const jy = (seeded(i * 13 + k) - 0.5) * 44;
          if (seeded(i + k * 31) > 0.3) decorations.push({ type: 'tree', x: x + jx, y: y + jy, r: 22 + seeded(i) * 10 });
        }
      }
    });

    // Semáforos en las esquinas
    AVENIDAS_Y.forEach((y) => CARRERAS_X.forEach((x) => {
      decorations.push(
        { type: 'light', x: x - 14, y: y - 16, axis: 'h' },
        { type: 'light', x: x + ROAD_W + 14, y: y + ROAD_H + 16, axis: 'h' },
        { type: 'light', x: x + ROAD_W + 14, y: y - 16, axis: 'v' }
      );
    }));

    // Estadio Américo Montanini (graderías + cancha visibles, con acceso norte)
    decorations.push({
      type: 'stadium', x: 3500, y: 2390, w: 640, h: 540,
      label: 'ESTADIO AMÉRICO MONTANINI'
    });
    obstacles.push(
      { x: 3500, y: 2390, w: 240, h: 24, type: 'wall' },
      { x: 3900, y: 2390, w: 240, h: 24, type: 'wall' },
      { x: 3500, y: 2906, w: 640, h: 24, type: 'wall' },
      { x: 3500, y: 2390, w: 24, h: 540, type: 'wall' },
      { x: 4116, y: 2390, w: 24, h: 540, type: 'wall' }
    );

    // Parques, plazas y puntos emblemáticos
    decorations.push(
      { type: 'park', x: 1700, y: 120, w: 640, h: 420, label: 'Parque de las Palmas' },
      { type: 'park', x: 2600, y: 820, w: 640, h: 480, label: 'Parque Santander' },
      { type: 'plaza', x: 760, y: 480, w: 500, h: 110, label: 'Estacionamiento DIB' },
      { type: 'plaza', x: 4360, y: 1510, w: 640, h: 80, label: 'Plaza San Pío' },
      { type: 'plaza', x: 2760, y: 2500, w: 480, h: 90, label: 'Plaza La Flora' },
      { type: 'plaza', x: 5460, y: 3560, w: 400, h: 100, label: 'Acceso Cañaveral' },

      // Distritos y barrios etiquetados en el canvas
      { type: 'label', x: 120, y: 90, text: 'BARRIO LA ROSITA', large: true },
      { type: 'label', x: 760, y: 90, text: 'SEDE DIB', large: true },
      { type: 'label', x: 1680, y: 90, text: 'CABECERA · PARQUE DE LAS PALMAS', large: true },
      { type: 'label', x: 2540, y: 780, text: 'CENTRO · PARQUE SANTANDER', large: true },
      { type: 'label', x: 4380, y: 150, text: 'CONCESIONARIO', large: true },
      { type: 'label', x: 5320, y: 90, text: 'AEROPUERTO', large: true },
      { type: 'label', x: 5340, y: 830, text: 'BAR EL ÁMBAR', large: true },
      { type: 'label', x: 120, y: 1580, text: 'ESTACIÓN DE TREN', large: true },
      { type: 'label', x: 1660, y: 1560, text: 'MORRO CECHÍN', large: true },
      { type: 'label', x: 4360, y: 1480, text: 'SAN PÍO', large: true },
      { type: 'label', x: 2560, y: 2300, text: 'LA FLORA', large: true },
      { type: 'label', x: 120, y: 2300, text: 'BARRIO BELÉN', large: true },
      { type: 'label', x: 760, y: 3100, text: 'LOS ÁNGELES', large: true },
      { type: 'label', x: 1660, y: 2300, text: 'SAGRADA FAMILIA', large: true },
      { type: 'label', x: 5260, y: 2300, text: 'EL POLO · CLÍNICAS', large: true },
      { type: 'label', x: 4420, y: 2380, text: 'HOSPITAL UNIVERSITARIO', large: true },
      { type: 'label', x: 3460, y: 3900, text: 'KENNEDY', large: true },
      { type: 'label', x: 5340, y: 3220, text: 'CAÑAVERAL · CASA DEL SOSPECHOSO', large: true },
      { type: 'label', x: 5640, y: 4000, text: 'CAÑAVERAL · ACCESO', large: true },
      { type: 'label', x: 7560, y: 3000, text: 'ACCESO METROPOLITANO', large: true },
      { type: 'label', x: 6180, y: 790, text: 'PROVENZA', large: true },
      { type: 'label', x: 7100, y: 790, text: 'FLORIDABLANCA', large: true },
      { type: 'label', x: 6180, y: 4780, text: 'CAÑAVERAL SUR', large: true },
      { type: 'label', x: 120, y: 4780, text: 'ACCESO GIRÓN', large: true }
    );

    return { obstacles, decorations };
  }

  const CITY_GEOMETRY = buildCity();
  const CITY_PEDESTRIANS = buildPedestrians();

  const CITY = {
    id: 'bucaramanga',
    name: 'Bucaramanga · Área Metropolitana',
    shortName: 'Bucaramanga',
    width: CITY_WIDTH,
    height: CITY_HEIGHT,
    theme: CITY_THEME,
    grid: { carreras: CARRERAS_X, avenidas: AVENIDAS_Y },
    landmarks: LANDMARKS,
    districtLabels: CITY_GEOMETRY.decorations.filter((d) => d.type === 'label' && d.large !== false),
    spawnPoints: {
      default: { x: 1000, y: 480, dirX: 1, dirY: 0 },
      fromDIB: { x: 998, y: 430, dirX: 0, dirY: 1 },
      fromCasaAndres: { x: 288, y: 1160, dirX: 1, dirY: 0 },
      fromBar: { x: 5488, y: 1160, dirX: 0, dirY: -1 },
      fromEstacion: { x: 298, y: 1930, dirX: 1, dirY: 0 },
      fromAeropuerto: { x: 5578, y: 430, dirX: 0, dirY: 1 },
      fromHospital: { x: 4728, y: 2870, dirX: 0, dirY: -1 },
      fromEstadio: { x: 3820, y: 2325, dirX: 0, dirY: 1 },
      fromCasaSospechoso: { x: 5548, y: 3570, dirX: 0, dirY: -1 },
      fromFloridablanca: { x: CITY_WIDTH - 150, y: 1475, dirX: -1, dirY: 0 },
      fromCanaveral: { x: CITY_WIDTH - 150, y: 3075, dirX: -1, dirY: 0 },
      fromGiron: { x: 670, y: CITY_HEIGHT - 160, dirX: 0, dirY: -1 },
      fromPiedecuesta: { x: 5170, y: CITY_HEIGHT - 160, dirX: 0, dirY: -1 }
    },
    obstacles: CITY_GEOMETRY.obstacles,
    decorations: CITY_GEOMETRY.decorations,
    // Puertas de entrada a interiores (E)
    doorways: [
      { id: 'door_dib', name: 'Sede del DIB', x: 970, y: 372, w: 56, h: 26, interiorId: 'dib', color: '#6fe7ff' },
      { id: 'door_casa_andres', name: 'Casa de Andrés', x: 260, y: 1092, w: 56, h: 26, interiorId: 'casa_andres', color: '#ff8b8b' },
      { id: 'door_bar', name: 'Bar El Ámbar', x: 5460, y: 1092, w: 56, h: 26, interiorId: 'bar', color: '#ffb87a' },
      { id: 'door_estacion', name: 'Estación de tren', x: 270, y: 1862, w: 56, h: 26, interiorId: 'estacion_tren', color: '#9ad0a8' },
      { id: 'door_aeropuerto', name: 'Aeropuerto', x: 5550, y: 362, w: 56, h: 26, interiorId: 'aeropuerto', color: '#8fd3ff' },
      { id: 'door_hospital', name: 'Hospital Universitario', x: 4700, y: 2818, w: 56, h: 26, interiorId: 'hospital', returnSpawn: 'fromHospital', color: '#8fe7d0' },
      { id: 'door_casa_sospechoso', name: 'Casa del sospechoso', x: 5520, y: 3502, w: 56, h: 26, interiorId: 'casa_sospechoso', color: '#ffd38a' }
    ],
    portals: [
      { id: 'to_floridablanca', name: 'Acceso Floridablanca / Cañaveral', x: CITY_WIDTH - 68, y: 1430, w: 36, h: 100, targetZone: 'bucaramanga', targetSpawn: 'fromFloridablanca', color: '#8fe7ff' },
      { id: 'to_canaveral', name: 'Acceso Cañaveral', x: CITY_WIDTH - 68, y: 3030, w: 36, h: 100, targetZone: 'bucaramanga', targetSpawn: 'fromCanaveral', color: '#ffd38a' },
      { id: 'to_giron', name: 'Acceso Girón', x: 640, y: CITY_HEIGHT - 68, w: 60, h: 36, targetZone: 'bucaramanga', targetSpawn: 'fromGiron', color: '#ffd38a' },
      { id: 'to_piedecuesta', name: 'Acceso Piedecuesta', x: 5140, y: CITY_HEIGHT - 68, w: 60, h: 36, targetZone: 'bucaramanga', targetSpawn: 'fromPiedecuesta', color: '#9ad0a8' }
    ],
    interactives: [
      { id: 'bmga_santander', name: 'Banca de Parque Santander', x: 2780, y: 900, w: 80, h: 60, color: '#6fe7ff', kind: 'poi' },
      { id: 'bmga_tablero_calle', name: 'Mural de la avenida', x: 2540, y: 960, w: 90, h: 60, color: '#d35a5a', kind: 'clue' },
      { id: 'bmga_estacionamiento', name: 'Auto estacionado', x: 800, y: 500, w: 120, h: 60, color: '#6fe7ff', kind: 'vehicle' },
      { id: 'bmga_concesionario', name: 'Concesionario', x: 4580, y: 410, w: 120, h: 70, color: '#ffd38a', kind: 'shop' },
      { id: 'bmga_estadio', name: 'Acceso Estadio Américo Montanini', x: 3740, y: 2310, w: 160, h: 60, color: '#8fe7a8', kind: 'poi' }
    ],
    vehicle: { x: 900, y: 540, angle: 0 },
    shop: { id: 'concesionario', name: 'Concesionario · Auto básico', x: 4600, y: 420, w: 110, h: 70, price: 1000 },
    npcs: [
      { id: 'npc_dib_agente', name: 'Agente DIB', role: 'dib', x: 1000, y: 440, angle: 1.57, patrol: 30, opts: NPC_STYLES.dib },
      { id: 'npc_civil_1', name: 'Peatón', role: 'civil', x: 2880, y: 950, angle: 0, patrol: 60, opts: NPC_STYLES.civil },
      { id: 'npc_civil_2', name: 'Vendedor de prensa', role: 'civil', x: 2540, y: 1360, angle: -1.57, patrol: 20, opts: NPC_STYLES.civil },
      { id: 'npc_civil_3', name: 'Peatón de Cabecera', role: 'civil', x: 1900, y: 320, angle: 3.14, patrol: 55, opts: NPC_STYLES.civil },
      { id: 'npc_civil_4', name: 'Peatón de San Pío', role: 'civil', x: 4560, y: 1550, angle: 0, patrol: 40, opts: NPC_STYLES.civil },
      { id: 'npc_civil_5', name: 'Visitante del Hospital', role: 'civil', x: 4720, y: 2260, angle: 1.57, patrol: 30, opts: NPC_STYLES.civil },
      { id: 'npc_sospechoso_calle', name: 'Sospechoso', role: 'sospechoso', x: 5520, y: 3580, angle: 3.14, patrol: 25, opts: NPC_STYLES.sospechoso },
      { id: 'npc_informante_bar', name: 'Informante', role: 'informante', x: 5520, y: 1160, angle: -1.57, patrol: 20, opts: NPC_STYLES.informante }
    ].concat(CITY_PEDESTRIANS),
    // Marcadores para el minimapa
    minimapMarkers: [
      { x: 998, y: 385, type: 'interior', label: 'DIB', color: '#6fe7ff' },
      { x: 288, y: 1105, type: 'interior', label: 'Casa Andrés', color: '#ff8b8b' },
      { x: 5488, y: 1105, type: 'interior', label: 'Bar El Ámbar', color: '#ffb87a' },
      { x: 298, y: 1875, type: 'interior', label: 'Estación', color: '#9ad0a8' },
      { x: 5578, y: 375, type: 'interior', label: 'Aeropuerto', color: '#8fd3ff' },
      { x: 5548, y: 3515, type: 'interior', label: 'Casa sospechoso', color: '#ffd38a' },
      { x: 4728, y: 2831, type: 'interior', label: 'Hospital Universitario', color: '#8fe7d0' },
      { x: 3820, y: 2340, type: 'stadium', label: 'Acceso Estadio', color: '#8fe7a8' },
      { x: 2020, y: 330, type: 'park', label: 'Parque Palmas', color: '#6fd39b' },
      { x: 2920, y: 1060, type: 'park', label: 'Parque Santander', color: '#6fd39b' },
      { x: 3820, y: 2660, type: 'stadium', label: 'Estadio', color: '#8fe7a8' },
      { x: 4720, y: 2610, type: 'hospital', label: 'Hospital Universitario', color: '#ff7b7b' },
      { x: 4670, y: 455, type: 'shop', label: 'Concesionario', color: '#ffd38a' }
    ]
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
    return rooms.map((r) => ({
      type: 'room', x: r.x, y: r.y, w: r.w, h: r.h,
      name: r.name, floor: r.floor || null
    }));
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
        { id: 'dib_interrogatorio', name: 'Sala de interrogatorios', x: 660, y: 380, w: 130, h: 100, color: '#d35a5a', kind: 'poi' },
        { id: 'dib_terminal_casos', name: 'Terminal · Base de datos DIB', x: 740, y: 40, w: 110, h: 70, color: '#8dffb0', kind: 'terminal' },
        { id: 'dib_terminal_archivo', name: 'Terminal de archivo', x: 660, y: 312, w: 150, h: 44, color: '#8dffb0', kind: 'terminal' }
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

  const ZONES = [CITY].concat(INTERIORS);

  // ----------------------------------------------------------
  // MapManager
  // ----------------------------------------------------------
  const MapManager = {
    zones: ZONES,
    interiors: INTERIORS,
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
          if (d.w != null) { if (!art.visible(view, d.x, d.y, d.w, d.h)) continue; }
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
          // Andén perimetral de la manzana (bajo los edificios)
          ctx.fillStyle = sidewalk;
          ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeStyle = 'rgba(200, 220, 240, 0.45)';
          ctx.lineWidth = 3;
          ctx.strokeRect(d.x + 1.5, d.y + 1.5, d.w - 3, d.h - 3);
          // Interior de la manzana: suelo más oscuro
          ctx.fillStyle = art.pattern(ctx, 'ground');
          ctx.fillRect(d.x + 34, d.y + 34, d.w - 68, d.h - 68);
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
        } else if (d.type === 'label') {
          if (isCity) art.tag(ctx, d.text, d.x + 100, d.y, '#bcd6ee', 11);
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
