<p align="center">
  <img src="docs/icon_256.png" alt="Orbit Also Flows" width="128" />
</p>

<h1 align="center">Orbit Also Flows</h1>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-ffd977.svg" alt="License: MIT" /></a>
  <a href="https://le.codes"><img src="https://img.shields.io/badge/TypeScript-LeCodes_SDK-5bb8ff.svg" alt="TypeScript LeCodes SDK" /></a>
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
  <img src="docs/preview_victory.png" alt="Orbit Also Flows level complete" width="31%" />
  &nbsp;
  <img src="docs/preview_map.png" alt="Orbit Also Flows orbit map" width="31%" />
  &nbsp;
  <img src="docs/preview_achievements.png" alt="Orbit Also Flows achievements" width="31%" />
</p>

## О проекте

Игрок запускает планеты вокруг звёзд, а притяжение закручивает их мимо кристаллов. Каждый кристалл звучит своей нотой и соединяется с остальными в созвездие. После прохождения уровня игра проигрывает получившуюся мелодию по кристаллам на поле.

Что есть в игре:
- 49 уровней (карта 7×7) с постепенным добавлением механик: двойные и тройные звёзды, щиты-отражатели, гравитационные магниты, парные порталы и движущиеся кристаллы. С 29 уровня поле становится больше.
- 5 скрытых уровней. Они открываются секретными действиями на уровнях 4, 11, 27, 30 и 45, а на карте складываются в пятиконечную звезду.
- Бесконечный режим после 49 уровня и песочница (3 сцены, 3 музыкальных лада, кнопка залпа аккорда, до 2 своих магнитов и 2 щитов).
- 10 достижений, рейтинг до 3 звёзд по числу запусков и локальное сохранение прогресса.
- Два языка (русский и английский), настройка скорости игры, отключение звука, гироскоп и раскладка под портретный и горизонтальный экран.

## Файлы проекта

```text
orbit-also-flows/
├── main.ts                       # точка входа
├── assets/audio/                 # WAV-сэмплы (колокольчик, арфа, кристалл, пэд)
├── src/
│   ├── core/
│   │   ├── i18n.ts               # локализация RU / EN и склонения
│   │   ├── scales.ts             # 3 лада и расчёт высоты нот
│   │   ├── audioEngine.ts        # пространственный звук и реверберация
│   │   ├── achievements.ts       # 10 достижений и триггеры секретов
│   │   └── progress.ts           # сохранение прогресса в localStorage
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
│   │   └── simulation.ts         # контроллер сцены, камеры, ввода и повтора мелодии
│   └── ui/
│       ├── theme.ts              # палитра HUD, фабрика DPI-текста, SVG-звезда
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

You launch planets around stars and let gravity pull them past floating crystals. Each crystal plays a note and lights up part of the constellation. When a level is cleared, the game replays the melody you just made across the crystals.

Included:
- 49 sequential levels on a 7×7 map (binary/triple stars, repulsor shields, gravity wells, paired portals, orbiting crystals, larger field from level 29).
- 5 secret levels unlocked by hidden actions on levels 4, 11, 27, 30 and 45, shown as a five-pointed star on the map.
- Endless mode (50+) and sandbox mode (3 presets, 3 scales, chord burst, up to 2 custom wells and 2 shields).
- 10 achievements, 1 to 3 star ratings, RU/EN UI, speed toggle, gyro tilt, portrait and landscape layouts.

## Author and License

- [Starlevka (Starlev)](https://github.com/Starlevka)
- [MIT License](LICENSE)
