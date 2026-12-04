# Доска заметок для VoiceOS

## Запуск и проверка

```sh
cd ~/vibecode-nights-2
bun install --frozen-lockfile
bun run smoke
```

Smoke берёт команду запуска из манифеста, поднимает дочерний MCP-сервер
и проходит `initialize → tools/list → tools/call` по обоим инструментам.
Входы берутся из `voiceos.integration.preview.json`. Тест проверяет, что
доска получила добавленную заметку. Заметки живут в памяти процесса.

## Контракт VoiceOS

- В корне лежит `voiceos.integration.json`. Обязательны `schemaVersion: 1`,
  `id` в формате reverse DNS, semver `version`, `name`, `summary`,
  `publisher`, `runtime`, `tools`. ID хранит привязку к настройкам.
  [Манифест](https://docs.voiceos.com/integrations/reference/manifest)
- `local-mcp` запускает `bun server.ts` по stdio. Диагностику пиши в stderr.
  [Build with code](https://docs.voiceos.com/integrations/build-with-code) · [Testing](https://docs.voiceos.com/integrations/testing)
- По `tools[].description` агент решает, когда вызвать инструмент, а
  `inputSchema` описывает аргументы. Имена в манифесте и MCP должны совпадать.
  Для `add_note` подтверждение рендерится до вызова, после правки приходит
  обновлённый `text`. `show_board` только читает и запускается сразу.
  [Инструменты](https://docs.voiceos.com/integrations/tools)
- Верни `content: [{ type: "text", text: JSON.stringify(payload) }]`.
  В `payload` положи данные для агента и `_voiceos_glance: { blocks }` для UI.
  [Карточки результатов](https://docs.voiceos.com/integrations/result-cards)
- Для HTML положи в `blocks` объект `{ type: "widget", html, data, height, label }`.
  SDK также предлагает `widgetResult`. Оформи HTML целым документом.
  В iframe внешние ресурсы недоступны. `voiceos:init` несёт `data` и тему.
  [HTML-виджеты](https://docs.voiceos.com/integrations/widgets)
- В карточке 1–3 блока и максимум один график. Лимит сериализованных
  `{ blocks }` — 32 000 символов или 300 000 с виджетом. Для виджета
  `data` ≤ 16 384 символов, высота 60–420 px, `label` ≤ 60 символов.
  Невалидные блоки могут исчезать при рендере. Для sync-ответа ориентир
  значительно меньше 30 с, для задач дольше ~20 с предусмотрен background.
  [Лимиты](https://docs.voiceos.com/integrations/reference/limits)

## Установка и демо

1. **Settings → Agent Mode → Integrations → Install from folder**.
2. Выбери `~/vibecode-nights-2` и подтверди установку в окне подтверждения.
3. Проверь **Custom → My Integrations**. На следующем ходе скажи «Добавь
   заметку на доску: подготовить демо», подтверди, затем скажи «Покажи доску».
4. После правок нажми **Reload**. Сервер перезапустится, память доски очистится.
   Если приложение не находит Bun, проверь путь из `command -v bun`.
   [Установка и распространение](https://docs.voiceos.com/integrations/distribution)

`bunx @voiceos/integration-sdk validate voiceos.integration.json` получил 404
от npm. В developer preview CLI доступен из checkout VoiceOS.
[Проверка манифеста](https://docs.voiceos.com/integrations/testing)
