const productsService = require('../services/products.service');
const { parseId } = require('./product-helpers');
const { toProductDTO } = require('../dtos/product.dto');

async function list(req, res, next) {
  try {
    const result = productsService.list(req.query);
    result.data = result.data.map(toProductDTO);
    res.status(200).json({ data: result.data, meta: result.meta });
  } catch (error) {
    next(error);
  }
}

async function getById(req, res, next) {
  try {
    res.status(200).json(toProductDTO(productsService.getById(parseId(req.params.id))));
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    const product = productsService.create(req.body);
    res.status(201).json(toProductDTO(product));
  } catch (error) {
    next(error);
  }
}

async function update(req, res, next) {
  try {
    const product = productsService.update(parseId(req.params.id), req.body);
    const dto = toProductDTO(product);
    if (Object.hasOwn(req.body, 'nome')) dto.nome = dto.name;
    if (Object.hasOwn(req.body, 'preco')) dto.preco = dto.price;
    res.status(200).json(dto);
  } catch (error) {
    next(error);
  }
}

async function patch(req, res, next) {
  try {
    const product = productsService.updatePartial(parseId(req.params.id), req.body);
    const dto = toProductDTO(product);
    if (Object.hasOwn(req.body, 'nome')) dto.nome = dto.name;
    if (Object.hasOwn(req.body, 'preco')) dto.preco = dto.price;
    res.status(200).json(dto);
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
    res.status(200).json(toProductDTO(productsService.restore(parseId(req.params.id))));
  } catch (error) {
    next(error);
  }
}

module.exports = { list, getById, create, update, patch, remove, restore };