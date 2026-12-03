const { mkdir, readFile, writeFile } = require('node:fs/promises');
const path = require('node:path');

const dataDirectory = path.join(__dirname, '..', 'data');
const usersFile = path.join(dataDirectory, 'users.json');

async function readUsers() {
  let raw;
  try {
    raw = await readFile(usersFile, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }

  const users = JSON.parse(raw);
  if (!Array.isArray(users)) {
    throw new TypeError('O arquivo de usuários deve conter um array JSON.');
  }
  return users;
}

async function writeUsers(users) {
  await mkdir(dataDirectory, { recursive: true });
  await writeFile(usersFile, JSON.stringify(users, null, 2), 'utf8');
}

async function findAll({ includeDeleted = false } = {}) {
  const users = await readUsers();
  return includeDeleted ? users : users.filter((user) => !user.deletedAt);
}

async function findById(id) {
  const users = await readUsers();
  return users.find((user) => user.id === id && !user.deletedAt) ?? null;
}

async function findByIdIncludingDeleted(id) {
  const users = await readUsers();
  return users.find((user) => user.id === id) ?? null;
}

async function create(data) {
  const [user] = await createMany([data]);
  return user;
}

async function createMany(dataList) {
  const users = await readUsers();
  const firstId = Math.max(...users.map((user) => user.id), 0) + 1;
  const createdUsers = dataList.map((data, index) => ({
    ...data,
    id: firstId + index,
  }));
  await writeUsers([...users, ...createdUsers]);
  return createdUsers;
}

async function update(id, data) {
  const users = await readUsers();
  const userIndex = users.findIndex((user) => user.id === id);
  if (userIndex === -1) return null;

  const updatedUser = { ...users[userIndex], ...data, id };
  users[userIndex] = updatedUser;
  await writeUsers(users);
  return updatedUser;
}

async function remove(id, { force = false, deletedAt } = {}) {
  const users = await readUsers();
  const userIndex = users.findIndex((user) => user.id === id);
  if (userIndex === -1) return null;

  const removedUser = users[userIndex];
  if (force) {
    users.splice(userIndex, 1);
  } else {
    users[userIndex] = { ...removedUser, deletedAt };
  }
  await writeUsers(users);
  return force ? removedUser : users[userIndex];
}

async function restore(id, updatedAt) {
  return update(id, { deletedAt: null, updatedAt });
}

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

const jsonModel = {
  findAll,
  findById,
  findByIdIncludingDeleted,
  create,
  createMany,
  update,
  remove,
  restore,
  parseId,
  connect: async () => {},
  disconnect: async () => {},
};

const storage = process.env.USERS_STORAGE || 'json';
if (storage === 'json') {
  module.exports = jsonModel;
} else if (storage === 'prisma') {
  module.exports = require('./users.prisma.model');
} else {
  throw new Error('USERS_STORAGE deve ser "json" ou "prisma".');
}
