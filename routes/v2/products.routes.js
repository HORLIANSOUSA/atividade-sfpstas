const express = require('express');
const productsController = require('../../controllers/products-v2.controller');
const valida = require('../../middlewares/valida');
const { productApiSchema, productPatchSchema } = require('../../schemas/product.schema');

const router = express.Router();

router.get('/', productsController.list);
router.get('/:id', productsController.getById);
router.post('/', valida(productApiSchema), productsController.create);
router.put('/:id', valida(productApiSchema), productsController.update);
router.patch('/:id', valida(productPatchSchema), productsController.patch);
router.patch('/:id/restore', productsController.restore);
router.delete('/:id', productsController.remove);

module.exports = router;
