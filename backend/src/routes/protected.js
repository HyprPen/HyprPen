const express = require('express');
const router = express.Router();
const { authenticate } = require('../auth');

router.get('/me', authenticate, (req, res) => {
  res.json({ id: req.user.id, email: req.user.email });
});

module.exports = router;
