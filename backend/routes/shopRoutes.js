const router = require('express').Router();
const controller = require('../controllers/shopController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/cart', authenticate, authorize('customer'), controller.getCart);
router.post('/cart/add', authenticate, authorize('customer'), controller.addToCart);
router.put('/cart/update/:id', authenticate, authorize('customer'), controller.updateCartItem);
router.delete('/cart/remove/:id', authenticate, authorize('customer'), controller.removeCartItem);
router.delete('/cart/clear', authenticate, authorize('customer'), controller.clearCart);
router.post('/orders', authenticate, authorize('customer'), controller.createOrder);
router.get('/orders', authenticate, authorize('customer', 'admin'), controller.listOrders);
router.get('/orders/:id', authenticate, authorize('customer', 'admin'), controller.getOrder);
router.put('/orders/:id/status', authenticate, authorize('customer', 'admin'), controller.updateOrderStatus);

module.exports = router;
