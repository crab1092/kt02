const { Router } = require('express');
const Joi = require('joi');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const validate = require('../middleware/validate');
const { upload, extension } = require('../middleware/upload');

const category = Joi.string().valid('electronics', 'clothing', 'food', 'other');
const fields = {
  name: Joi.string().trim().min(2).max(100),
  price: Joi.number().positive(),
  category,
  stock: Joi.number().integer().min(0),
  description: Joi.string().trim().max(500).allow(''),
};
const full = Joi.object({
  ...fields, name: fields.name.required(), price: fields.price.required(),
  category: category.required(), stock: fields.stock.default(0),
  description: fields.description.default(''),
}).required();
const patch = Joi.object(fields).min(1).required();
const query = Joi.object({
  category, minPrice: Joi.number().min(0), maxPrice: Joi.number().min(0)
    .when('minPrice', { is: Joi.exist(), then: Joi.number().min(Joi.ref('minPrice')) }),
  page: Joi.number().integer().min(1).max(1_000_000).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

module.exports = function productsRouter(uploadDir) {
  const router = Router();
  const products = new Map();
  let nextId = 1;

  router.param('id', (req, res, next, id) => {
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) < 1) {
      return res.status(400).json({ error: 'Некорректный id', details: [{ field: 'id' }] });
    }
    req.product = products.get(Number(id));
    if (!req.product) return res.status(404).json({ error: 'Товар не найден' });
    next();
  });

  const removeImage = async url => {
    if (url) await fs.rm(path.join(uploadDir, path.basename(url)), { force: true });
  };

  router.get('/', validate(query, 'query'), (req, res) => {
    const { category, minPrice, maxPrice, page, limit } = req.input;
    const rows = [...products.values()].filter(product =>
      (!category || product.category === category) &&
      (minPrice === undefined || product.price >= minPrice) &&
      (maxPrice === undefined || product.price <= maxPrice));
    const offset = (page - 1) * limit;
    res.json({ data: rows.slice(offset, offset + limit), total: rows.length, page, limit });
  });
  router.get('/:id', (req, res) => res.json(req.product));
  router.post('/', validate(full), (req, res) => {
    const item = { id: nextId++, ...req.input, imageUrl: null, createdAt: new Date().toISOString() };
    products.set(item.id, item);
    res.location('/api/products/' + item.id).status(201).json(item);
  });
  router.put('/:id', validate(full), (req, res) => res.json(Object.assign(req.product, req.input)));
  router.patch('/:id', validate(patch), (req, res) => res.json(Object.assign(req.product, req.input)));
  router.delete('/:id', async (req, res) => {
    await removeImage(req.product.imageUrl);
    products.delete(req.product.id);
    res.sendStatus(204);
  });
  router.post('/:id/image', upload, async (req, res) => {
    const filename = randomUUID() + '.' + extension(req.file);
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, filename), req.file.buffer, { flag: 'wx' });
    if (products.get(req.product.id) !== req.product) {
      await removeImage(filename);
      return res.status(404).json({ error: 'Товар не найден' });
    }
    const previous = req.product.imageUrl;
    req.product.imageUrl = '/uploads/products/' + filename;
    await removeImage(previous);
    res.json(req.product);
  });
  return router;
};
