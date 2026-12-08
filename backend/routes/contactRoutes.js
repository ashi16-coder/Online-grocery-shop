const router = require('express').Router();
const controller = require('../controllers/contactController');

router.post('/', controller.submit);

module.exports = router;
