const usersService = require('../services/users.service');
const { toUserDTO } = require('../dtos/user.dto');

async function create(req, res, next) {
  try {
    const user = await usersService.createUser(req.body);
    res.status(201).json({ data: toUserDTO(user), meta: null });
  } catch (error) {
    next(error);
  }
}

async function createBatch(req, res, next) {
  try {
    const users = await usersService.createBatch(req.body);
    res.status(201).json({ data: users.map(toUserDTO), meta: null });
  } catch (error) {
    next(error);
  }
}

async function list(req, res, next) {
  try {
    const result = await usersService.list(req.query);
    res.status(200).json({
      data: result.data.map(toUserDTO),
      meta: result.meta,
    });
  } catch (error) {
    next(error);
  }
}

async function getById(req, res, next) {
  try {
    const user = await usersService.getById(usersService.parseUserId(req.params.id));
    res.status(200).json({ data: toUserDTO(user), meta: null });
  } catch (error) {
    next(error);
  }
}

async function replace(req, res, next) {
  try {
    const user = await usersService.updateUser(usersService.parseUserId(req.params.id), req.body);
    res.status(200).json({ data: toUserDTO(user), meta: null });
  } catch (error) {
    next(error);
  }
}

async function patch(req, res, next) {
  try {
    const user = await usersService.patch(usersService.parseUserId(req.params.id), req.body);
    res.status(200).json({ data: toUserDTO(user), meta: null });
  } catch (error) {
    next(error);
  }
}

async function remove(req, res, next) {
  try {
    await usersService.remove(
      usersService.parseUserId(req.params.id),
      req.query.force === 'true'
    );
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

async function restore(req, res, next) {
  try {
    const user = await usersService.restore(usersService.parseUserId(req.params.id));
    res.status(200).json({ data: toUserDTO(user), meta: null });
  } catch (error) {
    next(error);
  }
}

module.exports = { create, createBatch, list, getById, replace, patch, remove, restore };
