# Red Star — DIB (Departamento de Investigación Bucaramanga)

Juego detective de mundo abierto en vista cenital/2D ambientado en **Bucaramanga**, protagonizado por **Andrés** (consultor investigador al estilo *El Mentalista*) para el **DIB (Departamento de Investigación Bucaramanga)**, tras el rastro del caso **Red Star**.

> Estado actual: **Build jugable / en desarrollo** (pensado para seguir expandiendo casos, interiores y pulido visual).

## Características principales

- **Mundo abierto de Bucaramanga (6400×4800):** calles, carreras, avenidas, parques, etiquetas de sectores y referencias locales como el **Estadio Américo Montanini**, **Hospital Universitario**, **UIS**, **SENA**, **UDI** y **UTS**.
- **Cámara y HUD:** escalado con `devicePixelRatio`, zoom ajustable, minimapa / vista de mapa, linterna y menú de pausa con `ESC`.
- **Interiores con plano propio:** Sede del DIB, Casa de Andrés, Bar El Ámbar, Estación de tren, Aeropuerto, Casa del sospechoso y Hospital.
- **Vida urbana y vehículos:** tráfico peatonal con roles (civiles, policías, vendedores, sospechosos/testigos), compra y conducción de vehículo.
- **Investigación y caso inicial:** cinemáticas tipo 21:9, recolección de pistas, contradicción con observación, arresto y traslado a la sala de interrogatorios del DIB, expediente (`Tab`), cuaderno de apuntes (`C`) y base de datos del DIB.
- **Audio procedural:** síntesis en tiempo real con **Web Audio API** (sin archivos de audio externos), con estados de ánimo y silencio rápido.
- **Guardado local:** persistencia automática en `localStorage` (`redstar_save_v1`).

## Sprites y recursos visuales (`sprites/`)

El motor carga las hojas de sprites disponibles en `sprites/` (cuadrícula 4×3: caminata cenital, retratos de diálogo y poses de acción) con respaldo automático si falta algún archivo:

- `sprites/andres_sheet.jpg` (o `.png`)
- `sprites/agente_dib_sheet.jpg` (o `.png`)
- Hojas pendientes/opcionales para ampliar el elenco: `policia_sheet`, `civil_1_sheet`, `civil_2_sheet`, `vendedor_sheet`, `sospechoso_sheet`, `redstar_shadow_sheet`.

## Controles

| Tecla | Acción |
| --- | --- |
| `WASD` / Flechas | Moverse / conducir |
| `E` | Interactuar, hablar, recoger pistas o entrar/salir de interiores |
| `Q` | Modo Observación (resalta zonas/pistas y habilita contradicciones) |
| `F` | Subir / bajar del vehículo |
| `B` | Comprar vehículo (en concesionario) |
| `L` | Linterna |
| `N` | Mapa rápido / viaje |
| `M` | Silenciar / activar audio (o vista de mapa según el módulo activo) |
| `Tab` | Expediente / Base de datos del DIB |
| `C` | Cuaderno de apuntes |
| `ESC` | Cerrar panel activo / Menú de pausa |

## Cómo ejecutarlo en local

No requiere compilación ni dependencias externas:

1. Clona o descarga el repositorio.
2. Abre `index.html` directamente en el navegador (o sírvelo con un servidor local simple si quieres evitar restricciones de `file://` en algunos navegadores):

```bash
npx serve .
# o con Python
python -m http.server 8080
