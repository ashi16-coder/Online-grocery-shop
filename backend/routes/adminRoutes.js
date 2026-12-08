const router = require('express').Router();
const controller = require('../controllers/adminController');
const contact = require('../controllers/contactController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/dashboard', authenticate, authorize('admin'), controller.dashboard);
router.get('/customers', authenticate, authorize('admin'), controller.customers);
router.get('/sales', authenticate, authorize('admin'), controller.sales);
router.get('/inventory', authenticate, authorize('admin'), controller.inventory);
router.get('/contact', authenticate, authorize('admin'), contact.list);

module.exports = router;
