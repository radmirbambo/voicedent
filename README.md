## Демонстрация VoiceDent с 3D-челюстью

[Скачать видео с голосом Вани, 35 секунд](docs/demo-3d.mp4) · [Интерактивная 3D-модель и инструкция запуска](demos/voicedent/) · [Источники видео](docs/demo-3d-sources.md)

# VoiceDent — голосовая зубная формула

VoiceDent — интеграция для [VoiceOS](https://docs.voiceos.com/integrations): стоматолог в перчатках диктует «тридцать шестой — кариес», агент VoiceOS вызывает наш MCP-сервер, и в нотче Mac обновляется схема зубов. Фраза «Закончи приём» показывает карточку плана лечения, сгруппированную по срочности.

**Кто пользователь.** Стоматолог, который ведёт осмотр без ассистента. Руки в перчатках, клавиатуру трогать нельзя, а карту иначе приходится заполнять после приёма по памяти.

![Схема зубов и план лечения в нотче](docs/screenshot.png)

## Инструменты

| Инструмент | Аргументы | Что делает |
| --- | --- | --- |
| `start_patient` | `name?` | Начинает приём, очищает карту |
| `mark_tooth` | `teeth: [{tooth, status, note?}]` | Отмечает один или несколько зубов одним вызовом |
| `get_chart` | — | Показывает текущую схему |
| `undo_last` | — | Отменяет последнее изменение |
| `finish_visit` | — | Показывает план лечения: Срочно → Планово → Наблюдение |

Зубы по FDI: 11–18, 21–28, 31–38, 41–48. Статусы: `healthy`, `caries`, `filling`, `crown`, `pulpitis`, `extraction`, `missing`.

## Общий формат данных

Сервер возвращает, а схема и карточка плана читают один и тот же объект:

```json
{
  "patient": "Иванов",
  "teeth": { "36": "caries", "46": "extraction" },
  "notes": {},
  "last_changed": ["36", "46"],
  "history": [{ "action": "mark_tooth", "at": "…", "patient": "Иванов", "teeth": {}, "notes": {}, "last_changed": [] }]
}
```

`finish_visit` добавляет `plan` — группы `{ urgency, label, items: [{ tooth, status, label, procedure }] }`. Правила срочности и синонимы фраз лежат в [`data/treatments.json`](data/treatments.json): `pulpitis`, `extraction` — «Срочно»; `caries` — «Планово»; `filling`, `crown` — «Наблюдение»; `healthy` и `missing` в план не попадают.

## Установка в VoiceOS на Mac

1. Поставить Bun (если его нет) и забрать проект:

   ```sh
   curl -fsSL https://bun.sh/install | bash
   exec $SHELL
   git clone https://github.com/radmirbambo/voicedent.git ~/voicedent
   cd ~/voicedent
   bun install --frozen-lockfile
   bun test && bun run smoke
   ```

2. VoiceOS запускает сервер командой из манифеста (`bun server.ts`). GUI-приложения на маке не видят `~/.bun/bin` в `PATH`, поэтому пропишите абсолютный путь к Bun:

   ```sh
   sed -i '' "s|\"command\": \"bun\"|\"command\": \"$(command -v bun)\"|" voiceos.integration.json
   ```

3. В VoiceOS: **Settings → Agent Mode → Integrations → Install from folder**, выбрать `~/voicedent`, подтвердить. Интеграция появится в **Custom → My Integrations**. После правок в коде нажимайте там **Reload**.

Если в вашей версии VoiceOS нет пункта **Install from folder** (так было в 0.1.45, issue #6), установку пока проверяем через `bun run smoke` и `bun run preview`.

## Демо: 4 фразы

1. «Новый пациент, Иванов» → `start_patient({ name: "Иванов" })`, пустая схема.
2. «Тридцать шестой — кариес, сорок шестой — под удаление» → `mark_tooth` с двумя зубами, 36 янтарный, 46 красный.
3. «Восемнадцатый — пломба» → `mark_tooth`, 18 синий, вокруг него вращается кольцо последней правки.
4. «Закончи приём» → `finish_visit`: «Срочно» 46, «Планово» 36, «Наблюдение» 18, внизу «✓ Сохранено в карту».

## Проверка и превью

```sh
bun test          # логика: два зуба, отмена, сортировка плана, рендер
bun run smoke     # тот же MCP по stdio, что запускает VoiceOS
bun run preview   # preview/index.html: схема и план на тестовых данных
```

## Приватность

Карта и до 20 предыдущих состояний для отмены хранятся локально в `~/.voicedent/state.json` (путь меняется переменной `VOICEDENT_STATE_FILE`). Сеть интеграции не нужна.

## Дальше

- Экспорт карты и плана в МИС (IDENT, Dental4Windows).
- Пародонтальный статус голосом.
