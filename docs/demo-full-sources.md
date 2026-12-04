# VoiceDent · источники итогового монтажа

[Итоговый ролик](demo-full.mp4) начинается с полной клинической 3D-версии с дикторской дорожкой Вани (35,42 с). За ней следует полная запись живого прогона VoiceOS (86,13 с).

## Клиническая 3D-версия

Два ракурса осмотра снял Gustavo Fring. Использованы [общий план №5889021](https://www.pexels.com/video/a-dentist-checking-her-patient-s-teeth-5889021/) и [крупный план №5889024](https://www.pexels.com/video/dentist-doing-a-dental-treatment-to-a-patient-5889024/) по [лицензии Pexels](https://www.pexels.com/license/). Корпус монитора вырезан из кадра ImageGen.

На мониторе показана объёмная челюсть. Затем видна запись локального интерактивного 3D-демо с курсором. Отметки 36 и 46 для клинической сцены получены одним текстовым вызовом MCP в VoiceOS 0.1.45. Дикторские фрагменты записал Ваня. [Исходный клинический ролик](https://github.com/axeilisoaiten-design/vibecode-nights/blob/b14dd6d3fe02cde5d2373b1846c11026af929783/docs/demo-clinic-3d-vanya.mp4), SHA-256 `9212acedd9e505e5da8826f0cb6f87f7644a7b8e77b6b50e108dec73ce7a216a`.

**BodyParts3D, © The Database Center for Life Science.** 3D-модель VoiceDent создана на основе Dental Scope by Yoseph and contributors. Геометрия упрощена и сжата, пазухи удалены, добавлены идентификаторы FDI и анатомические ориентиры. Производная модель и её 3D-рендер распространяются по [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/). [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) · [Dental Scope, авторы](https://dental-scope.com/credits/) · [исходная модель](https://github.com/Yoosseph/dental-scope/blob/0eb603bb44022018a5fe95aa6bf06c15bee8c761/public/models/core.glb) · [атрибуция в поставке](../demos/voicedent/model-attribution.txt).

## Живой прогон VoiceOS

Голосом подтверждены начало осмотра, пакет отметок 36/46/18, коронка на 24 и отмена. Имя в карте тестовое. В конце видны синхронизированная 3D-карта и отдельно подписанный предпросмотр плана из копии карты. Голосовой вызов завершения остановил лимит VoiceOS. [Исходная запись 1:26](https://raw.githubusercontent.com/radmirbambo/voicedent/f34c11f62ff6035005965e2b6763dc56986b5506/docs/demo-full.mp4), SHA-256 `2ae2fb9171736dd5a5639321003ee1ef96dd17bee5d3fde0e59c510facdd9f05`.
