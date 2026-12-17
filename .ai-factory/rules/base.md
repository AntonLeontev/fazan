# Базовые правила проекта

> Соглашения сняты с текущего кода. При необходимости поправьте вручную.

## Именование

- Файлы PHP-классов: PascalCase (`User.php`, `AppServiceProvider.php`)
- Классы и пространства имён: PascalCase, PSR-4 (`App\`, `Database\`, `Tests\`)
- Методы и переменные PHP: camelCase (`casts()`)
- Методы тестов: snake_case с префиксом `test_` (`test_the_application_returns_a_successful_response`)
- Миграции: префикс даты и snake_case (`0001_01_01_000000_create_users_table.php`)
- Колонки и таблицы: snake_case (`email_verified_at`, `password_reset_tokens`)
- Шаблоны Blade: `welcome.blade.php`
- Фронтенд: `resources/css/app.css`, `resources/js/app.js`

## Структура модулей

- `app/Http/Controllers/` — контроллеры
- `app/Models/` — модели Eloquent
- `app/Providers/` — сервис-провайдеры
- `routes/web.php` — web-маршруты, `routes/console.php` — команды
- `database/migrations/`, `database/factories/`, `database/seeders/`
- `resources/views/`, `resources/css/`, `resources/js/`
- `tests/Feature/`, `tests/Unit/`
- `content/` — материалы о продукте, не код приложения

## Обработка ошибок

- Исключения настраиваются в `bootstrap/app.php`
- JSON-ответ для путей `api/*` и запросов, которые ожидают JSON
- Своих классов исключений в коде нет

## Поток управления

- Предпочитайте плоский читаемый поток глубокой вложенности. Используйте guard clauses, ранний `return`/`continue`, небольшие именованные методы или явную классификацию, когда так код проще читать. Краевые случаи и лишние ветки обрабатывайте рано, чтобы основной путь оставался видимым.

## Логирование

- Канал по умолчанию: `stack` (`LOG_STACK=single`)
- Уровень задаётся `LOG_LEVEL`
- В коде приложения вызовов логгера нет; Laravel пишет через Monolog

## Тесты

- PHPUnit 12, наборы `tests/Unit` и `tests/Feature`
- В `phpunit.xml` тесты используют SQLite в памяти
- Новые тесты создавать через `php artisan make:test`
