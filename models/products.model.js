const db = require('../db');

const sortColumns = {
  id: 'id',
  name: 'name',
  category: 'category',
  price: 'price',
  stock: 'stock',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
};

const countStatement = db.prepare(`
  SELECT COUNT(*) AS total
  FROM products
  WHERE deleted_at IS NULL
    AND (@min IS NULL OR price >= @min)
    AND (@search = '' OR name LIKE @pattern OR category LIKE @pattern)
    AND (@name = '' OR name LIKE @namePattern)
`);

const findByIdStatement = db.prepare(`
  SELECT id, name, category, price, stock, description, created_at AS createdAt, updated_at AS updatedAt
  FROM products
  WHERE id = ? AND deleted_at IS NULL
`);

const insertStatement = db.prepare(`
  INSERT INTO products (name, category, price, stock, description)
  VALUES (@name, @category, @price, @stock, @description)
`);

const updateStatement = db.prepare(`
  UPDATE products
  SET name = @name, category = @category, price = @price, stock = @stock,
      description = @description, updated_at = @updatedAt
  WHERE id = @id AND deleted_at IS NULL
`);

const softDeleteStatement = db.prepare(`
  UPDATE products SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL
`);

const restoreStatement = db.prepare(`
  UPDATE products
  SET deleted_at = NULL, updated_at = @updatedAt
  WHERE id = @id
`);

const findIncludingDeletedStatement = db.prepare(`
  SELECT id, name, category, price, stock, description, created_at AS createdAt,
         updated_at AS updatedAt, deleted_at AS deletedAt
  FROM products
  WHERE id = ?
`);

function findAll({ min, search, name, limit, offset, sortBy, sortDirection }) {
  const sortColumn = sortColumns[sortBy] || sortColumns.id;
  const direction = sortDirection === 'asc' ? 'ASC' : 'DESC';
  const tieBreaker = sortColumn === 'id' ? '' : ', id DESC';
  const pattern = `%${search}%`;
  const namePattern = `%${name}%`;
  const statement = db.prepare(`
    SELECT id, name, category, price, stock, description,
           created_at AS createdAt, updated_at AS updatedAt
    FROM products
    WHERE deleted_at IS NULL
      AND (@min IS NULL OR price >= @min)
      AND (@search = '' OR name LIKE @pattern OR category LIKE @pattern)
      AND (@name = '' OR name LIKE @namePattern)
    ORDER BY ${sortColumn} ${direction}${tieBreaker}
    LIMIT @limit OFFSET @offset
  `);
  return statement.all({ min, search, pattern, name, namePattern, limit, offset });
}

function count({ min, search, name }) {
  const pattern = `%${search}%`;
  const namePattern = `%${name}%`;
  return countStatement.get({ min, search, pattern, name, namePattern }).total;
}

function findById(id) {
  return findByIdStatement.get(id) || null;
}

function create(product) {
  const result = insertStatement.run({ ...product, description: product.description ?? null });
  return findById(result.lastInsertRowid);
}

function update(id, product) {
  updateStatement.run({
    ...product,
    description: product.description ?? null,
    id,
    updatedAt: new Date().toISOString(),
  });
}

function softDelete(id) {
  softDeleteStatement.run(id);
}

function findIncludingDeleted(id) {
  return findIncludingDeletedStatement.get(id) || null;
}

function restore(id) {
  restoreStatement.run({ id, updatedAt: new Date().toISOString() });
}

module.exports = {
  findAll,
  count,
  findById,
  create,
  update,
  softDelete,
  findIncludingDeleted,
  restore,
};