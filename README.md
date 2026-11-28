<p align="center">
  <img src="docs/icon_256.png" alt="Orbit Also Flows" width="128" />
</p>

<h1 align="center">Orbit Also Flows</h1>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-ffd977.svg" alt="License: MIT" /></a>
  <a href="https://le.codes/app/projects/mpb8ft3x"><img src="https://img.shields.io/badge/LeStore-Orbit_Also_Flows-5bb8ff.svg" alt="LeStore" /></a>
  <a href="https://lk.le.codes"><img src="https://img.shields.io/badge/Hackathon-LeCodes_48-a560ff.svg" alt="LeCodes 48" /></a>
</p>

3D-головоломка и музыкальная песочница про гравитационные орбиты на платформе [LeCodes](https://le.codes) (TypeScript + Filament). Проект сделан для онлайн-хакатона LeCodes 48 (Трек 2, Творчество).

[English version below](#english)

<p align="center">
  <img src="docs/preview_level.png" alt="Orbit Also Flows level" width="31%" />
  &nbsp;
  <img src="docs/preview_binary.png" alt="Orbit Also Flows binary stars" width="31%" />
  &nbsp;
  <img src="docs/preview_portals.png" alt="Orbit Also Flows portals" width="31%" />
</p>
<p align="center">
  <img src="docs/preview_map.png" alt="Orbit Also Flows constellation map" width="31%" />
  &nbsp;
  <img src="docs/preview_settings.png" alt="Orbit Also Flows Liquid Glass settings" width="31%" />
  &nbsp;
  <img src="docs/preview_achievements.png" alt="Orbit Also Flows achievements" width="31%" />
</p>

## О проекте

Игрок запускает планеты вокруг звёзд, а притяжение закручивает их мимо кристаллов. Каждый кристалл звучит своей нотой и соединяется с остальными в созвездие. После прохождения уровня игра проигрывает получившуюся мелодию по кристаллам на поле в темпе выбранной скорости.

Что есть в игре:
- 49 последовательных уровней на карте-созвездии по 20 уровней на странице (1–20, 21–40, 41–49) с отображением заработанных звёзд на каждом пройденном уровне. По мере прохождения появляются двойные и тройные звёзды, щиты-отражатели, гравитационные магниты, парные порталы, движущиеся кристаллы и расширенное поле с 29 уровня.
- 5 скрытых уровней без подсказок, складывающихся на карте в Тайную звезду.
- Бесконечный поток после 49 уровня и песочница (3 сцены, 3 музыкальных лада, кнопка залпа аккорда, до 2 своих магнитов и 2 щитов).
- Гибридный звуковой движок с 3 бесшовными фоновыми эмбиентами под каждую локацию (Космос, Кристалл, Туманность), предпрогретым 16-нотным банком на `AudioPlayer` для Android/iOS и пространственным `Sound`/`miniaudio` на ПК.
- Прозрачный интерфейс в стиле Liquid Glass с плавными переходами и анимациями, 10 достижений, рейтинг до 3 звёзд и двухуровневое сохранение прогресса (`localStorage` + `secureStorage`).
- Два языка (русский и английский), раздельные ползунки громкости звуков и фоновой музыки, выбор скорости игры (0.7×, 1×, 2×, Пауза) с сохранением между уровнями, 3 пресета графики, гироскоп и адаптация под портретный и горизонтальный экран.

## Файлы проекта

```text
orbit-also-flows/
├── main.ts                       # точка входа, частота кадров и прогрев рендера
├── assets/audio/                 # 3 фоновых эмбиента, эффекты и 16-нотный банк WAV
├── src/
│   ├── core/
│   │   ├── i18n.ts               # локализация RU / EN и склонения
│   │   ├── scales.ts             # 3 лада и расчёт высоты нот
│   │   ├── audioEngine.ts        # гибридный звук (miniaudio + мобильный пул AudioPlayer)
│   │   ├── achievements.ts       # 10 игровых достижений и учёт секретов
│   │   ├── progress.ts           # прогресс уровней и подсказок
│   │   └── persist.ts            # единое сохранение в localStorage + secureStorage
│   ├── levels/
│   │   ├── types.ts              # типы уровней, звёзд, порталов
│   │   ├── helpers.ts            # генераторы колец и рёбер созвездий
│   │   ├── campaign.ts           # 49 основных уровней
│   │   ├── secrets.ts            # 5 секретных уровней Тайной звезды
│   │   ├── endless.ts            # процедурный генератор 50+
│   │   ├── sandboxPresets.ts     # 3 сцены песочницы
│   │   └── index.ts              # реэкспорт уровней
│   ├── sim/
│   │   ├── types.ts              # SimState, константы физики, структуры тел
│   │   ├── geometry.ts           # процедурная 3D-геометрия
│   │   ├── themes.ts             # 5 космических палитр туманностей
│   │   ├── backdrop.ts           # туманности на Canvas, астролябия, InstancedMesh-звёзды
│   │   ├── physics.ts            # гравитация, расчёт орбиты и предпросмотр траектории
│   │   ├── entities.ts           # фабрика 3D-объектов и пул материалов
│   │   └── simulation.ts         # сцена, камера, ввод, графика и повтор мелодии
│   └── ui/
│       ├── theme.ts              # Liquid Glass стили, DPI-текст, SVG-звезда
│       ├── hud.ts                # сборка HUD, баннера и адаптивной раскладки
│       └── modals/               # welcome, victory, map, settings, achievements
├── tests/
│   └── orbital.flow.json         # UI и игровой автотест
├── docs/                         # иконка и скриншоты для README
└── LICENSE                       # MIT
```

## Запуск локально

Нужен `lecodes-cli`:

```bash
npm install -g lecodes-cli
```

Команды:

```bash
# подтянуть типы SDK после клонирования
lecodes update

# запуск в окне Filament Desktop + dev-сервер
lecodes dev --desktop

# запуск на подключённом Android-телефоне через ADB
lecodes dev --android --no-qr
```

Проверка тестами:

```bash
lecodes test
lecodes test --desktop
```

---

<a id="english"></a>

## English

Orbit Also Flows is a 3D orbital puzzle and musical sandbox written in TypeScript for [LeCodes](https://le.codes) (Filament renderer), built during the LeCodes 48 hackathon (Track 2, Creativity).

You launch planets around stars and let gravity pull them past floating crystals. Each crystal plays a note and lights up part of the constellation. When a level is cleared, the game replays the melody you just made across the crystals at your chosen speed.

Included:
- 49 sequential levels laid out on a paginated constellation map (20 levels per page with per-level stars), introducing binary and triple stars, repulsor shields, gravity wells, paired portals, orbiting crystals, and an expanded field from level 29.
- 5 hidden secret levels without hints, arranged as a five-pointed Hidden Star on the map.
- Endless flow (50+) and sandbox mode (3 scenes, 3 scales, chord burst, up to 2 custom wells and 2 shields).
- Hybrid audio engine with 3 seamless per-location ambient pads (Cosmos, Crystal, Nebula), a pre-warmed 16-note `AudioPlayer` pool on Android/iOS, and spatial `Sound`/`miniaudio` on desktop.
- Translucent Liquid Glass UI with animated modals and HUD transitions, 10 gameplay achievements, 1 to 3 star ratings, and dual-layer persistence (`localStorage` + `secureStorage`).
- RU/EN UI, independent Sound and Music volume sliders, persistent game speed (0.7×, 1×, 2×, Pause), 3 graphics quality presets, gyro tilt, and portrait/landscape layouts.

## Author and License

- [Starlevka (Starlev)](https://github.com/Starlevka)
- [MIT License](LICENSE)
