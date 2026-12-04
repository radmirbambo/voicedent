# Контракт интеграции VoiceOS

- В корне лежит `voiceos.integration.json`. Обязательны `schemaVersion: 1`,
  `id` в формате reverse DNS, semver `version`, `name`, `summary`,
  `publisher`, `runtime`, `tools`. ID хранит привязку к настройкам.
  [Манифест](https://docs.voiceos.com/integrations/reference/manifest)
- `local-mcp` запускает `bun server.ts` по stdio. Диагностику пиши в stderr.
  [Build with code](https://docs.voiceos.com/integrations/build-with-code) · [Testing](https://docs.voiceos.com/integrations/testing)
- По `tools[].description` агент решает, когда вызвать инструмент, а
  `inputSchema` описывает аргументы. Имена в манифесте и MCP должны совпадать.
  У инструментов «Зубной формулы» нет поля `confirmation`.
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
  У `header.title` до 60 символов. У `keyValue` до 5 пар, ключ до 32 символов,
  значение до 64. Невалидные блоки могут исчезать при рендере. Для sync-ответа ориентир
  значительно меньше 30 с, для задач дольше ~20 с предусмотрен background.
  [Лимиты](https://docs.voiceos.com/integrations/reference/limits)

[Схемы нативных блоков](https://docs.voiceos.com/integrations/reference/glance-blocks)
