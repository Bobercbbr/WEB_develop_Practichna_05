# Практична робота № 5. Модульна архітектура та ін'єкція залежностей у NestJS

**Виконав:** Бартко Богдан Романович  
**Курс:** 4  
**Група:** КН 43  
**Дисципліна:** WEB-розробка  
**Рік:** 2026

## Мета роботи

- Розділити застосунок інтернет-магазину на ізольовані функціональні модулі та спільний модуль утиліт.
- Налаштувати експорт й імпорт провайдерів між модулями через метадані `@Module`.
- Створити кастомні провайдери `useValue` і `useFactory`, передати залежності через токени та `@Inject`.
- Дослідити життєвий цикл компонентів NestJS на прикладі `OnModuleInit` і керування областями видимості провайдерів.
- Перевірити взаємодію модулів наскрізними HTTP-запитами та зафіксувати результати.

## Варіант

Варіант 1 - електроніка та гаджети. Основний модуль `GadgetsModule`, сутність `GadgetEntity`, сервіс `GadgetsService`, базовий префікс маршруту `/gadgets`.

## Середовище виконання

| Компонент | Версія |
|---|---|
| Операційна система | Windows 10 Pro 22H2 (10.0.19045) |
| Node.js | 22.23.4 |
| npm | 12.2.3 |
| NestJS | 12.6.3 |
| NestJS CLI | 12.0.15 |
| TypeScript | 6.0.3 |
| Visual Studio Code | 1.149.0 |
| Git | 2.56.1 |

## Архітектура застосунку

```mermaid
graph TD
    App[AppModule] --> Shared[SharedModule]
    App --> Gadgets[GadgetsModule]
    App --> Orders[OrdersModule]
    Gadgets --> Shared
    Orders --> Gadgets
    Orders --> Shared
```

| Модуль | Призначення | Що експортує |
|---|---|---|
| `SharedModule` | Спільні утиліти, конфігурація, фабрика податку | `SlugService`, `RequestIdService`, `STORE_CONFIG`, `FEE_CALCULATOR` |
| `GadgetsModule` | Каталог гаджетів, CRUD і пошук | `GadgetsService` |
| `OrdersModule` | Оформлення та зберігання замовлень | - |
| `AppModule` | Кореневий модуль, лише імпортує модулі | - |

## Структура проєкту

```text
online-store-modular/
├── src/
│   ├── gadgets/
│   │   ├── dto/
│   │   │   ├── create-gadget.dto.ts
│   │   │   ├── update-gadget.dto.ts
│   │   │   └── index.ts
│   │   ├── gadget.entity.ts
│   │   ├── gadgets.controller.ts
│   │   ├── gadgets.module.ts
│   │   └── gadgets.service.ts
│   ├── orders/
│   │   ├── dto/
│   │   │   └── create-order.dto.ts
│   │   ├── order.entity.ts
│   │   ├── orders.controller.ts
│   │   ├── orders.module.ts
│   │   └── orders.service.ts
│   ├── shared/
│   │   ├── config/
│   │   │   └── app-config.provider.ts
│   │   ├── providers/
│   │   │   ├── fee-calculator.provider.ts
│   │   │   └── request-id.service.ts
│   │   ├── slug/
│   │   │   └── slug.service.ts
│   │   └── shared.module.ts
│   ├── app.module.ts
│   └── main.ts
├── http/
│   ├── create-gadget.json
│   ├── create-order.json
│   ├── invalid-order.json
│   ├── update-gadget.json
│   └── pretty.js
├── screenshots/
├── requests.http
├── package.json
├── tsconfig.json
└── README.md
```

Файл `http/pretty.js` форматує JSON-відповідь для читабельного виводу в консолі під час фіксації результатів.

## Хід виконання

### Рівень 1. Ізоляція Feature Module та Shared Module

#### 1.1. Генерація модулів

Проєкт створено через NestJS CLI у режимі строгої типізації:

```bash
npx @nestjs/cli@12 new online-store-modular --strict --package-manager npm --type cjs --skip-git
```

Далі згенеровано модулі, контролери та сервіси:

```bash
npx @nestjs/cli g mo gadgets
npx @nestjs/cli g co gadgets --no-spec
npx @nestjs/cli g s gadgets --no-spec
npx @nestjs/cli g mo shared
npx @nestjs/cli g s shared/slug --no-spec
```

Після генерації `GadgetsController` і `GadgetsService` зареєстровані всередині `GadgetsModule`, а з `AppModule` прибрано контролери та провайдери. Кореневий модуль тепер містить тільки імпорти:

```ts
@Module({
  imports: [SharedModule, GadgetsModule, OrdersModule],
})
export class AppModule {}
```

Структура каталогів після генерації:

![Структура модулів у VS Code](screenshots/01-structure.png)

*Рисунок 1 - окремі каталоги `gadgets`, `orders` і `shared`, кореневий `AppModule` без бізнес-логіки.*

#### 1.2. Спільний сервіс генерації slug

У `SharedModule` створено `SlugService`. Сервіс транслітерує кирилицю, переводить рядок у нижній регістр, замінює всі розділові знаки та пробіли на дефіси й прибирає зайві дефіси по краях:

```ts
generateSlug(title: string): string {
  const transliterated = Array.from(title.toLowerCase())
    .map((character) => TRANSLITERATION[character] ?? character)
    .join('');

  return transliterated
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}
```

Приклад перетворення: `"Ноутбук Pro 16"` стає `"noutbuk-pro-16"`, а `"Планшет Galaxy Tab S10"` - `"planshet-galaxy-tab-s10"`.

`SharedModule` реєструє сервіс у `providers` і відкриває його для інших модулів через `exports`:

```ts
@Module({
  providers: [SlugService, RequestIdService, storeConfigProvider, feeCalculatorProvider],
  exports: [SlugService, RequestIdService, STORE_CONFIG, FEE_CALCULATOR],
})
export class SharedModule {}
```

![Спільний модуль і кастомні провайдери](screenshots/02-shared-module.png)

*Рисунок 2 - `SharedModule` експортує `SlugService`, `RequestIdService`, `STORE_CONFIG` і `FEE_CALCULATOR`.*

#### 1.3. Використання SlugService у каталозі

`GadgetsModule` імпортує `SharedModule`, а `GadgetsService` отримує `SlugService` через конструктор. Поле `slug` формується під час створення товару та повторно генерується, якщо змінюється назва:

```ts
constructor(
  private readonly slugService: SlugService,
  private readonly requestIdService: RequestIdService,
) {}

create(dto: CreateGadgetDto): Gadget {
  const item: Gadget = {
    id: randomUUID(),
    title: dto.title,
    slug: this.slugService.generateSlug(dto.title),
    price: dto.price,
    warrantyMonths: dto.warrantyMonths,
    cpu: dto.cpu,
    ramGb: dto.ramGb,
  };

  this.items.push(item);
  return item;
}
```

![Сервіс каталогу зі SlugService та OnModuleInit](screenshots/03-gadgets-service.png)

*Рисунок 3 - `GadgetsService` генерує slug, зберігає товари в пам'яті та реалізує `OnModuleInit`.*

### Рівень 2. Міжмодульна взаємодія та кастомні провайдери

#### 2.1. OrdersModule і доступ до каталогу

`OrdersModule` створено командами:

```bash
npx @nestjs/cli g mo orders
npx @nestjs/cli g s orders --no-spec
npx @nestjs/cli g co orders --no-spec
```

`GadgetsModule` експортує `GadgetsService`, а `OrdersModule` імпортує його. Завдяки цьому `OrdersService` отримує каталог через звичайну ін'єкцію конструктора:

```ts
@Module({
  imports: [SharedModule],
  controllers: [GadgetsController],
  providers: [GadgetsService],
  exports: [GadgetsService],
})
export class GadgetsModule {}
```

```ts
@Module({
  imports: [GadgetsModule, SharedModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
```

Створення замовлення перевіряє наявність товару через `findOne`, тому неіснуючий `productId` одразу дає `404 Not Found`. Підсумок обчислюється як `price * quantity`, після чого додається податок.

#### 2.2. Конфігурація через useValue

У файлі `src/shared/config/app-config.provider.ts` оголошено токен `STORE_CONFIG`, інтерфейс `StoreConfig` і статичний провайдер:

```ts
export const STORE_CONFIG = 'STORE_CONFIG';

export interface StoreConfig {
  storeName: string;
  defaultCurrency: string;
  taxPercent: number;
}

export const storeConfigProvider: Provider = {
  provide: STORE_CONFIG,
  useValue: {
    storeName: 'TechNova Store',
    defaultCurrency: 'UAH',
    taxPercent: 20,
  },
};
```

#### 2.3. Фабрика податку через useFactory

Провайдер `FEE_CALCULATOR` створюється фабрикою, яка отримує `STORE_CONFIG` через масив `inject`. Фабрика повертає об'єкт із методом `calculateTax`:

```ts
export const feeCalculatorProvider: Provider = {
  provide: FEE_CALCULATOR,
  useFactory: (config: StoreConfig): FeeCalculator => ({
    calculateTax: (amount: number): number =>
      Number(((amount * config.taxPercent) / 100).toFixed(2)),
  }),
  inject: [STORE_CONFIG],
};
```

`OrdersService` отримує обидва кастомні провайдери через `@Inject`:

```ts
constructor(
  private readonly gadgetsService: GadgetsService,
  @Inject(STORE_CONFIG) private readonly config: StoreConfig,
  @Inject(FEE_CALCULATOR) private readonly feeCalculator: FeeCalculator,
  private readonly requestIdService: RequestIdService,
) {}
```

![Сервіс замовлень із кастомними провайдерами](screenshots/04-orders-service.png)

*Рисунок 4 - `OrdersService` отримує каталог, конфігурацію та калькулятор податку через DI.*

### Рівень 3. Lifecycle Hooks, Scope та наскрізне тестування

#### 3.1. Ініціалізація даних через OnModuleInit

`GadgetsService` реалізує `OnModuleInit`. Під час старту застосунку сервіс додає два початкові товари, генерує для них slug і пише в лог повідомлення про завершення ініціалізації:

```ts
onModuleInit(): void {
  this.seed('Ноутбук Pro 16', 45000, 24, 'M3 Max', 36);
  this.seed('Смартфон Galaxy S24', 28900, 12, 'Snapdragon 8 Gen 3', 12);

  this.logger.log(
    'Ініціалізація модуля завершена. Завантажено початкові тестові дані.',
  );
}
```

`OrdersService` також реалізує `OnModuleInit` і повідомляє про готовність до прийому замовлень.

Під час запуску в консолі видно ініціалізацію всіх модулів і маршрути:

![Запуск сервера та ініціалізація модулів](screenshots/06-server-start.png)

*Рисунок 5 - `SharedModule`, `GadgetsModule` і `OrdersModule` завантажено, спрацювали обидва хуки `OnModuleInit`.*

#### 3.2. Область видимості провайдера

Для експерименту зі scope у `SharedModule` додано `RequestIdService` зі скоупом `Scope.TRANSIENT`:

```ts
@Injectable({ scope: Scope.TRANSIENT })
export class RequestIdService {
  private readonly id = randomUUID();

  getId(): string {
    return this.id;
  }
}
```

Сервіс інжектовано і в `GadgetsController`, і в `GadgetsService`. Оскільки scope транзиентний, кожне місце ін'єкції отримує власний екземпляр. Службовий маршрут `GET /gadgets/scope-info` повертає обидва ідентифікатори:

![Перевірка екземплярів RequestIdService](screenshots/12-scope-info.png)

*Рисунок 6 - контролер і сервіс мають різні `instanceId`, тобто провайдер не є спільним синглтоном.*

Транзиентний scope обрано тому, що він демонструє створення окремих екземплярів, але не робить `GadgetsService` та `OrdersService` залежними від запиту. Інакше in-memory кошик замовлень очищався б після кожного HTTP-запиту.

#### 3.3. Файл запитів

У корені проєкту лежить `requests.http` для REST Client. Він містить одинадцять запитів: список товарів, перевірку scope, отримання за id, пошук, створення товару, створення замовлення, замовлення з неіснуючим товаром, список замовлень, часткове оновлення, видалення та повторне читання видаленого запису.

#### 3.4. Результати перевірки

| Запит | Статус | Що перевіряли | Рисунок |
|---|---|---|---|
| `GET /gadgets` | 200 OK | два товари з `OnModuleInit`, поле `slug` | рисунок 7 |
| `POST /gadgets` | 201 Created | генерація slug для нової назви | рисунок 8 |
| `GET /gadgets/gadget-1` | 200 OK | товар за ідентифікатором | рисунок 7 |
| `GET /gadgets/99999` | 404 Not Found | обробка відсутнього товару | рисунок 8 |
| `GET /gadgets/scope-info` | 200 OK | різні екземпляри контролера і сервісу | рисунок 6 |
| `POST /orders` | 201 Created | підсумок, податок 20 відсотків, статус | рисунок 9 |
| `POST /orders` з неіснуючим id | 404 Not Found | перевірка товару перед замовленням | рисунок 10 |
| `GET /orders` | 200 OK | збереження замовлення в пам'яті | рисунок 11 |
| `PATCH /gadgets/gadget-2` | 200 OK | часткове оновлення ціни | рисунок 11 |
| `DELETE /gadgets/gadget-2` | 204 No Content | видалення без тіла відповіді | рисунок 11 |

Після старту сервер повертає два початкові товари. У відповіді видно згенеровані slug-рядки та ціну:

![Список товарів](screenshots/07-get-gadgets.png)

*Рисунок 7 - `GET /gadgets` повертає 200 OK, два товари та коректні slug.*

Створення нового товару повертає 201 і slug, побудований із кириличної назви. Звернення до неіснуючого ідентифікатора дає 404 із поясненням:

![Створення товару та помилка 404](screenshots/08-post-gadget.png)

*Рисунок 8 - `POST /gadgets` повертає 201, `GET /gadgets/99999` - 404.*

Замовлення на два ноутбуки коштує 90 000 грн без податку. Податок 20 відсотків додає 18 000 грн, тому підсумок становить 108 000 грн:

![Створення замовлення](screenshots/09-post-order.png)

*Рисунок 9 - `POST /orders` повертає 201, `subtotal` 90000, `taxAmount` 18000, `total` 108000.*

Спроба замовити неіснуючий товар зупиняється на перевірці каталогу та повертає 404:

![Замовлення з неіснуючим товаром](screenshots/10-order-404.png)

*Рисунок 10 - `POST /orders` із `productId: missing-id` повертає 404 Not Found.*

Список замовлень зберігає створений запис. Часткове оновлення змінює лише ціну, а видалення повертає 204 без тіла:

![Список замовлень, оновлення та видалення](screenshots/11-get-orders.png)

*Рисунок 11 - `GET /orders` повертає замовлення, `PATCH` змінює ціну, `DELETE` віддає 204.*

#### 3.5. Перевірка в браузері

Маршрут `/gadgets` відкриваємо в Chrome. На вкладці Network видно статус 200 і JSON-відповідь, а Console не містить помилок:

![Мережевий запит у DevTools](screenshots/13-devtools-network.png)

*Рисунок 12 - запит `GET /gadgets` у DevTools Network, статус 200.*

![Порожня консоль браузера](screenshots/14-console-clean.png)

*Рисунок 13 - вкладка Console без повідомлень про помилки.*

### Чиста збірка

Компіляція проходить без помилок і попереджень:

![Чиста збірка проєкту](screenshots/05-build-clean.png)

*Рисунок 14 - `npm run build` завершується з кодом 0.*

## Інструкція запуску

1. Встановити залежності:

```bash
npm install
```

2. Запустити сервер у режимі розробки:

```bash
npm run start:dev
```

3. Відкрити `http://localhost:3000/gadgets` або виконати запити з `requests.http`.

4. Перевірити збірку:

```bash
npm run build
```

5. Запустити зібраний застосунок:

```bash
npm run start:prod
```

Дані зберігаються в пам'яті процесу. Після перезапуску сервера каталог повертається до двох початкових товарів, а список замовлень очищується.

### Приклади запитів

```http
GET http://localhost:3000/gadgets

POST http://localhost:3000/gadgets
Content-Type: application/json

{
  "title": "Планшет Galaxy Tab S10",
  "price": 32900,
  "warrantyMonths": 24,
  "cpu": "Snapdragon 8 Gen 3",
  "ramGb": 12
}

POST http://localhost:3000/orders
Content-Type: application/json

{
  "productId": "gadget-1",
  "quantity": 2,
  "customerEmail": "student@college.edu"
}
```

## Висновки

Під час роботи застосунок розділено на три модулі з чіткими межами відповідальності. `SharedModule` зберігає утиліти й конфігурацію, `GadgetsModule` відповідає за каталог, `OrdersModule` - за замовлення. Експорт `GadgetsService` та імпорт `GadgetsModule` дали змогу перевіряти товар і брати його актуальну ціну без дублювання логіки.

Кастомні провайдери показали різницю між статичною конфігурацією та фабрикою: `STORE_CONFIG` передає готовий об'єкт, а `FEE_CALCULATOR` будується з урахуванням цієї конфігурації. Завдяки `@Inject` сервіс замовлень отримує обидва значення за токенами.

Хуки `OnModuleInit` зручно використовувати для початкового наповнення пам'яті та перевірки готовності модулів. Експеримент зі scope показав, що транзиентний провайдер створює окремий екземпляр для кожного споживача, але не змінює час життя самого сервісу. Для in-memory сховища це важливо: інакше замовлення зникали б разом із завершенням запиту.

Найбільше уваги забрала сумісність дванадцятої версії NestJS зі строгими типами та `isolatedModules`. Типи, які використовуються в декораторах, довелося імпортувати через `import type`, інакше компілятор вимагав окремого синтаксису для метаданих.
