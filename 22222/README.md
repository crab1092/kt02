# КТ 2. Каталог товаров

Node.js 22+. Выполните `npm ci`, затем `npm start`. API доступен на http://127.0.0.1:3000/api/products. Данные каталога хранятся в памяти, изображения на диске. Настройки можно скопировать из .env.example.

- GET /api/products поддерживает category, minPrice, maxPrice, page и limit.
- GET, PUT, PATCH и DELETE /api/products/:id работают с одним товаром.
- POST /api/products принимает JSON, например {"name":"Мышь","price":1200,"category":"electronics","stock":2}.
- POST /api/products/:id/image принимает multipart-поле image. Допустимы JPEG и PNG до 2 МБ.
- GET по imageUrl отдаёт сохранённое изображение.

Проверка через `npm test`.
