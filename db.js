const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const dataDirectory = path.join(__dirname, 'data');
fs.mkdirSync(dataDirectory, { recursive: true });

const db = new Database(process.env.DB_FILE || path.join(dataDirectory, 'store.sqlite'));
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL CHECK (price >= 0),
    stock INTEGER NOT NULL CHECK (stock >= 0),
    description TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT
  )
`);

const productCount = db.prepare('SELECT COUNT(*) AS total FROM products').get().total;
if (productCount === 0) {
  const insertProduct = db.prepare(`
    INSERT INTO products (name, category, price, stock, description)
    VALUES (@name, @category, @price, @stock, @description)
  `);
  const seedProducts = db.transaction((products) => {
    for (const product of products) insertProduct.run(product);
  });
  seedProducts([
    { name: 'Fone Bluetooth Pulse', category: 'Áudio', price: 189.9, stock: 24, description: 'Fone sem fio com estojo de carregamento.' },
    { name: 'Teclado Mecânico Orion', category: 'Periféricos', price: 349.9, stock: 12, description: 'Teclado compacto com switches mecânicos.' },
    { name: 'Monitor Vision 27', category: 'Monitores', price: 1299.9, stock: 8, description: 'Monitor IPS de 27 polegadas.' },
    { name: 'Mouse sem Fio Move', category: 'Periféricos', price: 119.9, stock: 30, description: 'Mouse ergonômico com conexão sem fio.' },
    { name: 'Webcam Full HD Focus', category: 'Acessórios', price: 239.9, stock: 15, description: 'Webcam Full HD com microfone integrado.' },
  ]);
}

module.exports = db;