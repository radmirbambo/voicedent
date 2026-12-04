# VoiceDent · источники итогового монтажа

[Итоговый ролик (1:58)](demo-full.mp4) объединяет постановочную клиническую сцену и запись живого прогона VoiceOS.

## Клиническая сцена

Два ракурса осмотра снял Gustavo Fring. Использованы [общий план №5889021](https://www.pexels.com/video/a-dentist-checking-her-patient-s-teeth-5889021/) и [крупный план №5889024](https://www.pexels.com/video/dentist-doing-a-dental-treatment-to-a-patient-5889024/) по [лицензии Pexels](https://www.pexels.com/license/). Корпус монитора вырезан из кадра ImageGen. Экран в клинической сцене — композит с карточками, отрисованными из ответов локального MCP на текстовые вызовы. Реплики диктора записал Ваня. [Исходная сборка клинической версии](https://github.com/radmirbambo/voicedent/commit/e40e5b9ba13892e1cccad5fb39253e4d404d1081).

## Живой VoiceOS и 3D

В VoiceOS 0.1.45 голосом подтверждены начало осмотра, пакет отметок 36/46/18, коронка на 24 и отмена. Имя в карте тестовое. В конце видны синхронизированная 3D-карта и отдельно подписанный предпросмотр плана из копии карты. Голосовой вызов завершения остановил лимит VoiceOS. [Исходная запись (1:26)](https://raw.githubusercontent.com/radmirbambo/voicedent/f34c11f62ff6035005965e2b6763dc56986b5506/docs/demo-full.mp4).

**BodyParts3D, © The Database Center for Life Science.** 3D-модель VoiceDent создана на основе Dental Scope by Yoseph and contributors. Геометрия упрощена и сжата, пазухи удалены, добавлены идентификаторы FDI и анатомические ориентиры. Производная модель и её 3D-рендер распространяются по [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/). [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) · [Dental Scope, авторы](https://dental-scope.com/credits/) · [исходная модель](https://github.com/Yoosseph/dental-scope/blob/0eb603bb44022018a5fe95aa6bf06c15bee8c761/public/models/core.glb) · [атрибуция в поставке](../demos/voicedent/model-attribution.txt).
