const productsService = require('../services/products.service');
const { parseId } = require('./product-helpers');
const { toProductDTO } = require('../dtos/product.dto');

async function list(req, res, next) {
  try {
    const result = productsService.list(req.query);
    res.status(200).json({
      data: result.data.map(toProductDTO),
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
}

async function getById(req, res, next) {
  try {
    res.status(200).json({
      data: toProductDTO(productsService.getById(parseId(req.params.id))),
      meta: null,
    });
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    res.status(201).json({
      data: toProductDTO(productsService.create(req.body)),
      meta: null,
    });
  } catch (error) {
    next(error);
  }
}

async function update(req, res, next) {
  try {
    const product = productsService.update(parseId(req.params.id), req.body);
    res.status(200).json({ data: toProductDTO(product), meta: null });
  } catch (error) {
    next(error);
  }
}

async function patch(req, res, next) {
  try {
    const product = productsService.updatePartial(parseId(req.params.id), req.body);
    res.status(200).json({ data: toProductDTO(product), meta: null });
  } catch (error) {
    next(error);
  }
}

async function remove(req, res, next) {
  try {
    productsService.remove(parseId(req.params.id));
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

async function restore(req, res, next) {
  try {
    const product = productsService.restore(parseId(req.params.id));
    res.status(200).json({ data: toProductDTO(product), meta: null });
  } catch (error) {
    next(error);
  }
}

module.exports = { list, getById, create, update, patch, remove, restore };
