const router = require('express').Router();
const controller = require('../controllers/catalogController');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/categories', controller.listCategories);
router.post('/categories', authenticate, authorize('admin'), controller.createCategory);
router.put('/categories/:id', authenticate, authorize('admin'), controller.updateCategory);
router.delete('/categories/:id', authenticate, authorize('admin'), controller.deleteCategory);

router.get('/products/best-selling', controller.bestSellingProducts);
router.get('/products', controller.listProducts);
router.get('/products/:id', controller.getProduct);
router.post('/products', authenticate, authorize('admin'), upload.single('image'), controller.createProduct);
router.put('/products/:id', authenticate, authorize('admin'), upload.single('image'), controller.updateProduct);
router.delete('/products/:id', authenticate, authorize('admin'), controller.deleteProduct);

module.exports = router;
