const express = require('express');
const router = express.Router();
const { registerSchema, loginSchema, validate } = require('../validation');
const { createUser, findUserByEmail, verifyPassword, saveRefreshToken, revokeRefreshToken, findRefreshToken } = require('../models/user');
const { signAccessToken, signRefreshToken, REFRESH_TOKEN_EXPIRES_SECONDS } = require('../auth');

const REFRESH_COOKIE_NAME = 'wifto_refresh';

router.post('/register', validate(registerSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const existing = await findUserByEmail(email);
    if (existing) return res.status(409).json({ error: 'Email already registered' });
    const user = await createUser(email, password);
    res.status(201).json({ id: user.id, email: user.email });
  } catch (err) {
    next(err);
  }
});

router.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await findUserByEmail(email);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = await verifyPassword(user, password);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken({ sub: user.id });
    const expiresAt = Math.floor(Date.now() / 1000) + REFRESH_TOKEN_EXPIRES_SECONDS;
    await saveRefreshToken(user.id, refreshToken, new Date(expiresAt * 1000).toISOString());

    // set refresh token as httpOnly secure cookie (for demo secure:false)
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: 'Lax',
      maxAge: REFRESH_TOKEN_EXPIRES_SECONDS * 1000,
    });

    res.json({ accessToken, tokenType: 'Bearer', expiresIn: 15 * 60 });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    // read refresh token from cookie or body
    const refreshToken = req.cookies && req.cookies[REFRESH_COOKIE_NAME] ? req.cookies[REFRESH_COOKIE_NAME] : req.body.refreshToken;
    if (!refreshToken) return res.status(400).json({ error: 'refreshToken required' });
    const stored = await findRefreshToken(refreshToken);
    if (!stored) return res.status(401).json({ error: 'Invalid refresh token' });

    const jwt = require('jsonwebtoken');
    try {
      const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
      if (decoded.sub !== stored.user_id) return res.status(401).json({ error: 'Token mismatch' });

      // rotate refresh token: issue a new one, revoke old and save new
      const newRefresh = signRefreshToken({ sub: stored.user_id });
      const expiresAt = Math.floor(Date.now() / 1000) + REFRESH_TOKEN_EXPIRES_SECONDS;
      await revokeRefreshToken(refreshToken);
      await saveRefreshToken(stored.user_id, newRefresh, new Date(expiresAt * 1000).toISOString());

      // set cookie
      res.cookie(REFRESH_COOKIE_NAME, newRefresh, {
        httpOnly: true,
        secure: false,
        sameSite: 'Lax',
        maxAge: REFRESH_TOKEN_EXPIRES_SECONDS * 1000,
      });

      const user = { id: stored.user_id };
      const accessToken = signAccessToken(user);
      res.json({ accessToken, tokenType: 'Bearer', expiresIn: 15 * 60 });
    } catch (err) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }
  } catch (err) {
    next(err);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    const refreshToken = req.cookies && req.cookies[REFRESH_COOKIE_NAME] ? req.cookies[REFRESH_COOKIE_NAME] : req.body.refreshToken;
    if (!refreshToken) return res.status(400).json({ error: 'refreshToken required' });
    await revokeRefreshToken(refreshToken);
    res.clearCookie(REFRESH_COOKIE_NAME);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
