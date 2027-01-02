/**
 * RED STAR - Módulo de historia, caso 1 e interrogatorios
 * Casos definidos en un arreglo fácil de expandir (Caso 2, Caso 3...).
 * Sin assets externos; reutiliza RedStar.audio y RedStar.save.
 */

(function () {
  'use strict';

  // ----------------------------------------------------------
  // Definición de casos (agrega nuevos objetos para ampliar)
  // ----------------------------------------------------------
  const CASES = [
    {
      id: 'caso_1',
      code: 'EXP-01',
      title: 'La estrella roja',
      subtitle: 'Homicidio de Elena Vargas · Bar El Ámbar',
      resumen: 'Elena Vargas, archivista del DIB, fue hallada muerta junto a la barra del Bar El Ámbar. En el suelo, trazada con tiza junto a su mano, había una estrella roja.',
      notaRedStar: 'La estrella roja no es una firma: es un aviso. Quien la dejó conocía el expediente privado de Andrés y quería que lo encontrara.',
      victim: 'Elena Vargas',
      suspect: {
        npcId: 'npc_sospechoso_casa',
        name: 'Mateo Valdivieso',
        role: 'Administrador de archivo del DIB'
      },
      reward: 1000,
      requiredClues: ['c1_bar', 'c1_estacion', 'c1_casa'],
      clues: [
        {
          id: 'c1_bar',
          caseId: 'caso_1',
          zoneId: 'bar_informante',
          titulo: 'Servilleta con iniciales',
          zona: 'Bar El Ámbar',
          texto: 'Una servilleta manchada de café con las iniciales "M.V." y un billete de tren doblado. El informante vio salir a un hombre de gabardina rumbo a la estación.'
        },
        {
          id: 'c1_estacion',
          caseId: 'caso_1',
          zoneId: 'estacion_anden',
          titulo: 'Boleto a Girón',
          zona: 'Estación de tren',
          texto: 'Boleto del tren de las 21:40 con destino Girón y una mancha de tinta roja en el margen. El taquillero recuerda un maletín con sellos del DIB.'
        },
        {
          id: 'c1_casa',
          caseId: 'caso_1',
          zoneId: 'sospechoso_archivo',
          titulo: 'Carta de la estrella roja',
          zona: 'Casa del sospechoso',
          texto: 'Un archivo oculto guarda una carta: junto a la firma "M. Valdivieso" aparece dibujada una estrella roja idéntica a la de la escena del crimen. Elena iba a entregarla.',
          redStar: true
        }
      ],
      // [hoja, columna] para cada línea (fila 2 = poses)
      introPoses: [['policia', 1], null, ['andres', 2], ['redstar_shadow', 0], ['andres', 1]],
      confessionPoses: [['agente_dib', 0], ['sospechoso', 0], ['andres', 0], ['sospechoso', 2], ['redstar_shadow', 3]],
      intro: [
        'BUCARAMANGA · 22:14 · BAR EL ÁMBAR',
        'Elena Vargas, archivista del DIB, yacía junto a la barra. No había signos de forcejeo: conocía a quien la citó.',
        'Andrés se arrodilló. A centímetros de la mano de Elena, alguien había dibujado una estrella roja con tiza.',
        '«Red Star»... el símbolo de sus propios casos sin resolver. Esta vez el mensaje va dirigido a él.',
        'Tres pistas físicas esperan en la ciudad. Encuéntralas, lee entre líneas y lleva al culpable al DIB.'
      ],
      confession: [
        'SALA DE INTERROGATORIOS · SEDE DEL DIB',
        'MATEO VALDIVIESO: «Elena encontró la carta. Amenazó con entregarla al fiscal si no devolvía el archivo.»',
        'ANDRÉS: «Y por eso trazaste la estrella roja en el suelo... para que yo supiera que Red Star estaba detrás.»',
        'MATEO VALDIVIESO: «No fue idea mía. Alguien me envió el sobre con ese símbolo. Solo quería que dejara de hablar.»',
        'La estrella roja vuelve a brillar en el tablero de casos. El primer expediente queda cerrado... pero la señal sigue abierta.'
      ]
    }
  ];

  function getAudio() {
    return (window.RedStar && window.RedStar.audio) || window.AudioManager || null;
  }

  function getSave() {
    return (window.RedStar && window.RedStar.save) || window.SaveManager || null;
  }

  function getUI() {
    return (window.RedStar && window.RedStar.ui) || window.UIManager || null;
  }

  function getEngine() {
    return window.Engine || (window.RedStar && window.RedStar.Engine) || null;
  }

  function playClueSound() {
    const audio = getAudio();
    if (audio && typeof audio.playClue === 'function') audio.playClue();
  }

  function playInteractSound() {
    const audio = getAudio();
    if (audio && typeof audio.playInteract === 'function') audio.playInteract();
  }

  function setMood(mood) {
    const audio = getAudio();
    if (audio && typeof audio.setMood === 'function') audio.setMood(mood);
  }

  function autoSave(reason) {
    const save = getSave();
    if (save && typeof save.saveGame === 'function') save.saveGame(reason);
  }

  const Story = {
    CASES,
    initialized: false,

    init() {
      if (this.initialized) return;
      this.initialized = true;
      if (!GameState.flags || typeof GameState.flags !== 'object') {
        GameState.flags = {
          introVista: false,
          estrellaRoja: false,
          caso1Arresto: false,
          casosResueltosIds: [],
          contradicciones: {}
        };
      }
      if (!Array.isArray(GameState.flags.casosResueltosIds)) GameState.flags.casosResueltosIds = [];
      if (!GameState.flags.contradicciones) GameState.flags.contradicciones = {};
      if (!GameState.casoActual && !this.isCaseSolved('caso_1')) {
        GameState.casoActual = 'caso_1';
      }
    },

    // --------------------------------------------------------
    // Consultas de progreso
    // --------------------------------------------------------
    getCase(caseId) {
      return CASES.find((c) => c.id === caseId) || null;
    },

    getActiveCase() {
      if (GameState.casoActual) return this.getCase(GameState.casoActual);
      return this.getCase('caso_1');
    },

    isCaseSolved(caseId) {
      return (GameState.flags && GameState.flags.casosResueltosIds || []).includes(caseId);
    },

    tienePista(clueId) {
      return (GameState.pistas || []).some((p) => (typeof p === 'string' ? p : p && p.id) === clueId);
    },

    tienePistasRequeridas(caseId) {
      const caseData = this.getCase(caseId);
      if (!caseData) return false;
      return caseData.requiredClues.every((id) => this.tienePista(id));
    },

    getClueById(clueId) {
      for (let i = 0; i < CASES.length; i++) {
        const found = CASES[i].clues.find((c) => c.id === clueId);
        if (found) return found;
      }
      return null;
    },

    findClueByZone(zoneId) {
      for (let i = 0; i < CASES.length; i++) {
        const found = CASES[i].clues.find((c) => c.zoneId === zoneId);
        if (found) return found;
      }
      return null;
    },

    setCase(caseId) {
      if (!this.getCase(caseId)) return false;
      GameState.casoActual = caseId;
      const ui = getUI();
      if (ui && typeof ui.syncHud === 'function') ui.syncHud();
      return true;
    },

    // --------------------------------------------------------
    // Arranque / cinemática inicial
    // --------------------------------------------------------
    onStartGame() {
      const ui = getUI();
      const save = getSave();

      // Reanudar ubicación guardada si existe partida previa
      if (save && save.hasSave && save.hasSave() && typeof save.applyLocation === 'function') {
        save.applyLocation();
      }

      if (!GameState.flags.introVista) {
        const caseData = CASES[0];
        this.setCase(caseData.id);
        if (ui && typeof ui.showCinematic === 'function') {
          ui.showCinematic(caseData.intro, () => {
            GameState.flags.introVista = true;
            autoSave('intro');
            const hudUi = getUI();
            if (hudUi && typeof hudUi.syncHud === 'function') hudUi.syncHud();
          }, { kicker: 'DIB · CASO 1 · EXPEDIENTE INICIAL', poses: caseData.introPoses });
        } else {
          GameState.flags.introVista = true;
          autoSave('intro');
        }
      } else {
        if (this.isCaseSolved('caso_1') && !CASES[1]) {
          GameState.casoActual = null;
        } else if (!GameState.casoActual) {
          GameState.casoActual = 'caso_1';
        }
        if (ui && typeof ui.syncHud === 'function') ui.syncHud();
      }
    },

    // --------------------------------------------------------
    // Pistas físicas
    // --------------------------------------------------------
    registerClueById(clueId) {
      const clue = this.getClueById(clueId);
      if (!clue) return false;
      const engine = getEngine();

      if (this.tienePista(clue.id)) {
        if (engine && typeof engine.flashContext === 'function') {
          engine.flashContext('Pista ya registrada: ' + clue.titulo);
        }
        return false;
      }

      GameState.pistas = GameState.pistas || [];
      GameState.pistas.push({
        id: clue.id,
        caseId: clue.caseId,
        titulo: clue.titulo,
        zona: clue.zona,
        texto: clue.texto
      });
      GameState.stats = GameState.stats || {};
      GameState.stats.pistasHalladas = (GameState.stats.pistasHalladas || 0) + 1;

      // Marcar la zona interactiva del mapa como descubierta
      (GameState.zonasInteractivas || []).forEach((z) => {
        if (z.id === clue.zoneId) z.discovered = true;
      });

      playClueSound();
      if (window.Guide) window.Guide.clue(clue);
      if (engine && typeof engine.flashContext === 'function') {
        engine.flashContext('Pista registrada: ' + clue.titulo);
      }

      // La estrella roja conecta el homicidio con Red Star
      if (clue.redStar && !GameState.flags.estrellaRoja) {
        GameState.flags.estrellaRoja = true;
        setMood('redstar');
        if (engine && typeof engine.flashContext === 'function') {
          engine.flashContext('ESTRELLA ROJA detectada · Red Star está detrás');
        }
      }

      autoSave('pista');
      return true;
    },

    // --------------------------------------------------------
    // Interacción con E (se ejecuta antes del manejador base del engine)
    // --------------------------------------------------------
    handleInteract() {
      const ui = getUI();
      if (ui && typeof ui.isOverlayActive === 'function' && ui.isOverlayActive()) return true;
      if (GameState.inMenu || (window.MapManager && window.MapManager.fastTravelOpen)) return false;

      const engine = getEngine();
      const activeZones = (GameState.zonasInteractivas || []).filter((z) => z.active);
      // Priorizar zonas con acción de historia frente a zonas decorativas superpuestas
      const zone = activeZones.find((z) => z.id === 'casa_descanso'
        || z.id === 'dib_tablero_casos' || z.id === 'casa_tablero_redstar'
        || !!this.findClueByZone(z.id)) || null;
      const npc = engine && typeof engine.getNearestNPC === 'function' ? engine.getNearestNPC() : null;

      // Terminales de la sede: base de datos de expedientes
      const terminal = activeZones.find((z) => z.kind === 'terminal');
      if (terminal && window.DibDatabase) {
        playInteractSound();
        window.DibDatabase.toggle(true);
        return true;
      }

      // Casa de Andrés: descansar / guardar partida
      if (zone && zone.id === 'casa_descanso') {
        playInteractSound();
        autoSave('descanso');
        if (engine && typeof engine.flashContext === 'function') {
          engine.flashContext('Descansaste en casa · Partida guardada');
        }
        return true;
      }

      // Tableros del DIB y de Andrés: abrir expediente
      if (zone && (zone.id === 'dib_tablero_casos' || zone.id === 'casa_tablero_redstar')) {
        playInteractSound();
        if (ui && typeof ui.toggleExpediente === 'function') ui.toggleExpediente(true);
        return true;
      }

      // Pistas físicas del caso activo
      if (zone) {
        const clue = this.findClueByZone(zone.id);
        if (clue) {
          if (!this.tienePista(clue.id)) {
            this.registerClueById(clue.id);
            return true;
          }
          // Si ya se registró y hay un NPC interactivo cerca, priorizar el diálogo
          if (!npc || !this.getDialogue(npc.id)) {
            if (engine && typeof engine.flashContext === 'function') {
              engine.flashContext('Pista ya registrada: ' + clue.titulo);
            }
            return true;
          }
        }
      }

      // Diálogos / interrogatorios con NPCs clave
      if (npc) {
        const dialogue = this.getDialogue(npc.id);
        if (dialogue) {
          this.openDialogue(npc, dialogue);
          return true;
        }
      }

      return false;
    },

    // --------------------------------------------------------
    // Diálogos e interrogatorios
    // --------------------------------------------------------
    getDialogue(npcId) {
      if (npcId === 'npc_sospechoso_casa' || npcId === 'npc_dib_sospechoso') {
        if (this.isCaseSolved('caso_1')) {
          return {
            speaker: 'Mateo Valdivieso',
            role: 'Sospechoso · Confesado',
            sprite: 'sospechoso',
            recordId: 'mateo',
            text: '«Ya declaré ante el fiscal. Solo espero que encuentren a quien me envió la estrella roja.»'
          };
        }
        return {
          speaker: 'Mateo Valdivieso',
          role: 'Sospechoso principal · Caso 1',
          sprite: 'sospechoso',
          expression: 3,
          recordId: 'mateo',
          text: '«Otra vez el DIB... Elena hablaba demasiado. Yo solo administraba el archivo; no toqué nada.»',
          options: () => this.suspectOptions()
        };
      }

      if (npcId === 'npc_informante_interior' || npcId === 'npc_informante_bar') {
        return {
          speaker: 'Informante del Bar',
          role: 'Testigo · Bar El Ámbar',
          sprite: 'civil_1',
          recordId: 'informante',
          text: '«No vi nada, agente. Solo serví café... aunque esa noche un hombre de gabardina pagó con un billete de tren.»',
          options: () => [{
            id: 'informante_contradecir',
            label: 'Lectura en frío: «No fue el café, fue el billete»',
            disabled: !(GameState.modoObservacion || this.tienePista('c1_bar')),
            hint: 'Requiere Q (Observación) o la servilleta del bar',
            onSelect: () => {
              GameState.flags.contradicciones = GameState.flags.contradicciones || {};
              GameState.flags.contradicciones.informante = true;
              playClueSound();
              if (window.Guide) window.Guide.contradiction('El billete delata la hora de salida');
              const ui = getUI();
              if (ui && typeof ui.showDialogue === 'function') {
                ui.showDialogue({
                  speaker: 'Informante del Bar',
                  role: 'Testigo · Contradecido',
                  sprite: 'civil_1',
                  expression: 2,
                  recordId: 'informante',
                  text: '«Bien visto... Salió a las 21:30 con dirección a la estación. Llevaba una carpeta con el sello del DIB.»',
                  options: [{ id: 'cerrar', label: 'Anotar y continuar', onSelect: () => autoSave('contradiccion') }]
                });
              }
              autoSave('contradiccion');
            }
          }, { id: 'salir', label: 'Dejar la conversación' }]
        };
      }

      if (npcId === 'npc_testigo') {
        return {
          speaker: 'Testigo',
          role: 'Vecino · Casa de Valdivieso',
          sprite: 'civil_2',
          recordId: 'vecino',
          text: '«Mateo volvió tarde, pero no traía sangre. Traía una carta con un dibujo rojo que quemó en el patio.»',
          options: () => [{
            id: 'testigo_observar',
            label: 'Observación: «El sobre no se quemó del todo»',
            disabled: !GameState.modoObservacion,
            hint: 'Activa el Modo Observación (Q) para leer el gesto',
            onSelect: () => {
              GameState.flags.contradicciones = GameState.flags.contradicciones || {};
              GameState.flags.contradicciones.testigo = true;
              playClueSound();
              if (window.Guide) window.Guide.contradiction('El sobre no se quemó del todo');
              const ui = getUI();
              if (ui && typeof ui.showDialogue === 'function') {
                ui.showDialogue({
                  speaker: 'Testigo',
                  role: 'Vecino · Contradecido',
                  sprite: 'civil_2',
                  expression: 2,
                  recordId: 'vecino',
                  text: '«Cierto... quedó media esquina dentro del archivo. Si buscas en su escritorio, la encontrarás.»',
                  options: [{ id: 'cerrar', label: 'Registrar declaración', onSelect: () => autoSave('contradiccion') }]
                });
              }
            }
          }, { id: 'salir', label: 'Gracias por declarar' }]
        };
      }

      if (npcId === 'npc_dib_compañero') {
        return {
          speaker: 'Compañero DIB',
          role: 'Sede del DIB',
          sprite: 'agente_dib',
          recordId: 'companero',
          text: '«Andrés, el caso de Elena está en tu tablero. Reúne las tres pistas físicas y cuando puedas probar el móvil, arresta a Valdivieso.»',
          options: () => [{
            id: 'abrir_expediente',
            label: 'Abrir Expediente (Tab)',
            onSelect: () => {
              const ui = getUI();
              if (ui && typeof ui.toggleExpediente === 'function') ui.toggleExpediente(true);
            }
          }, { id: 'salir', label: 'Volver al trabajo' }]
        };
      }

      if (npcId === 'npc_taquillero') {
        return {
          speaker: 'Taquillero',
          role: 'Estación de tren',
          sprite: 'civil_1',
          recordId: 'taquillero',
          text: '«El tren de las 21:40 a Girón salió lleno. Un pasajero dejó caer un boleto manchado de tinta roja en el andén.»',
          options: () => [{
            id: 'taquillero_obs',
            label: 'Lectura en frío: «No lo dejó caer, lo escondió»',
            disabled: !(GameState.modoObservacion || this.tienePista('c1_estacion')),
            hint: 'Requiere Q o el boleto del andén',
            onSelect: () => {
              playClueSound();
              GameState.flags.contradicciones = GameState.flags.contradicciones || {};
              GameState.flags.contradicciones.taquillero = true;
              if (window.Guide) window.Guide.contradiction('El boleto no cayó: lo escondieron');
              const ui = getUI();
              if (ui && typeof ui.showDialogue === 'function') {
                ui.showDialogue({
                  speaker: 'Taquillero',
                  role: 'Estación de tren',
                  sprite: 'civil_1',
                  expression: 2,
                  recordId: 'taquillero',
                  text: '«...Tiene razón. Lo metió bajo el banco del andén antes de subir. No quiso que nadie lo viera.»',
                  options: [{ id: 'cerrar', label: 'Registrar declaración' }]
                });
              }
            }
          }, { id: 'salir', label: 'Continuar' }]
        };
      }

      return null;
    },

    suspectOptions() {
      const required = CASES[0].requiredClues.length;
      const found = CASES[0].requiredClues.filter((id) => this.tienePista(id)).length;
      const puedeContradecir = GameState.modoObservacion || this.tienePista('c1_casa');
      const puedeArrestar = this.tienePistasRequeridas('caso_1');

      const options = [
        {
          id: 'contradecir',
          label: 'Contradecir (lectura en frío): «La tinta roja de tu puño coincide con la carta»',
          disabled: !puedeContradecir,
          hint: 'Requiere Modo Observación (Q) o la carta de la estrella roja',
          onSelect: () => {
            GameState.flags.contradicciones = GameState.flags.contradicciones || {};
            GameState.flags.contradicciones.caso_1 = true;
            playClueSound();
            if (window.Guide) window.Guide.contradiction('La tinta roja lo conecta con la carta');
            const ui = getUI();
            if (ui && typeof ui.showDialogue === 'function') {
              ui.showDialogue({
                speaker: 'Mateo Valdivieso',
                role: 'Sospechoso principal · Contradecido',
                sprite: 'sospechoso',
                expression: 2,
                recordId: 'mateo',
                text: '«...Elena no debió abrir ese sobre. Dijeron que si aparecía la estrella, nadie interrogaría al mensajero.»',
                options: this.suspectOptions()
              });
            }
            autoSave('contradiccion');
          }
        },
        {
          id: 'arrestar',
          label: 'Arrestar y llevar al DIB',
          disabled: !puedeArrestar,
          hint: 'Faltan pistas físicas (' + found + '/' + required + ')',
          onSelect: () => this.arrestarSospechoso()
        },
        { id: 'salir', label: 'Por ahora, retirarse' }
      ];
      return options;
    },

    openDialogue(npc, dialogue) {
      const ui = getUI();
      if (!ui || typeof ui.showDialogue !== 'function') return;
      playInteractSound();
      if (GameState.stats) {
        GameState.stats.sospechososInterrogados = (GameState.stats.sospechososInterrogados || 0) + 1;
      }
      const options = typeof dialogue.options === 'function' ? dialogue.options() : (dialogue.options || []);
      ui.showDialogue({
        speaker: dialogue.speaker || npc.name,
        role: dialogue.role || npc.role || '',
        sprite: dialogue.sprite || (window.Sprites && window.Sprites.keyFor(npc)),
        expression: dialogue.expression,
        recordId: dialogue.recordId,
        text: dialogue.text,
        options
      });
    },

    // --------------------------------------------------------
    // Arresto, traslado al DIB y confesión
    // --------------------------------------------------------
    arrestarSospechoso() {
      const caseData = CASES[0];
      if (this.isCaseSolved(caseData.id)) return false;

      const ui = getUI();
      const engine = getEngine();
      if (ui && typeof ui.closeDialogue === 'function') ui.closeDialogue();
      GameState.flags.caso1Arresto = true;
      GameState.keys = {};
      playInteractSound();

      const trasladar = () => {
        if (window.MapManager && typeof window.MapManager.loadZone === 'function') {
          window.MapManager.loadZone('dib', 'fromCity');
        }
        GameState.player.x = 760;
        GameState.player.y = 500;
        GameState.player.dirX = 0;
        GameState.player.dirY = -1;
        if (window.MapManager && typeof window.MapManager._snapCameraToPlayer === 'function') {
          window.MapManager._snapCameraToPlayer();
        }
        autoSave('arresto');
      };

      const mostrarConfesion = () => {
        if (ui && typeof ui.showCinematic === 'function') {
          ui.showCinematic(caseData.confession, () => this.completarCaso(caseData.id), {
            kicker: 'DIB · SALA DE INTERROGATORIOS · CONFESIÓN',
            poses: caseData.confessionPoses
          });
        } else {
          this.completarCaso(caseData.id);
        }
      };

      if (engine && typeof engine.startTransition === 'function') {
        engine.startTransition(trasladar, mostrarConfesion);
      } else {
        trasladar();
        mostrarConfesion();
      }
      return true;
    },

    completarCaso(caseId) {
      const caseData = this.getCase(caseId);
      if (!caseData || this.isCaseSolved(caseId)) return false;

      GameState.flags.casosResueltosIds.push(caseId);
      GameState.stats = GameState.stats || {};
      GameState.stats.casosResueltos = (GameState.stats.casosResueltos || 0) + 1;
      GameState.dinero = (GameState.dinero || 0) + (caseData.reward || 1000);

      const nextCase = CASES[CASES.indexOf(caseData) + 1];
      GameState.casoActual = nextCase ? nextCase.id : null;
      setMood('calm');

      const engine = getEngine();
      if (engine && typeof engine.flashContext === 'function') {
        engine.flashContext('Caso cerrado: ' + caseData.title + ' · +$' + (caseData.reward || 1000));
      }
      const ui = getUI();
      if (ui && typeof ui.syncHud === 'function') ui.syncHud();
      autoSave('caso_completado');
      return true;
    },

    /** Reinicia solo el Caso 1: conserva notas, auto y el resto del progreso. */
    restartCase() {
      const caseData = CASES[0];
      const flags = GameState.flags;
      if (this.isCaseSolved(caseData.id)) {
        GameState.dinero = Math.max(0, GameState.dinero - caseData.reward);
        GameState.stats.casosResueltos = Math.max(0, GameState.stats.casosResueltos - 1);
        flags.casosResueltosIds = flags.casosResueltosIds.filter((id) => id !== caseData.id);
      }
      const removed = GameState.pistas.filter((p) => p.caseId === caseData.id).length;
      GameState.stats.pistasHalladas = Math.max(0, GameState.stats.pistasHalladas - removed);
      GameState.pistas = GameState.pistas.filter((p) => p.caseId !== caseData.id);
      GameState.entrevistas = [];
      flags.introVista = false;
      flags.estrellaRoja = false;
      flags.caso1Arresto = false;
      flags.contradicciones = {};
      GameState.casoActual = caseData.id;
      window.MapManager.loadZone('bucaramanga', 'default');
      setMood('calm');
      autoSave('reinicio_caso');
      this.onStartGame();
    },

    advance(event) {
      if (!event || typeof event !== 'string') return false;
      if (event === 'start') { this.onStartGame(); return true; }
      if (event === 'arrest') return this.arrestarSospechoso();
      return false;
    }
  };

  window.StoryManager = Story;
  if (window.RedStar && typeof window.RedStar === 'object') {
    window.RedStar.story = Story;
  }
})();
