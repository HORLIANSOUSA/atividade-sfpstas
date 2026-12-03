function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    const error = new Error('O ID do produto deve ser um inteiro positivo.');
    error.status = 400;
    throw error;
  }
  return id;
}

module.exports = { parseId };
