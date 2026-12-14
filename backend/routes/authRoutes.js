const express = require('express');
const router = express.Router();
const {
  registerUser,
  loginUser,
  googleAuth,
  appleAuth,
  phoneAuth,
  getMe,
  updateMe,
  markOnboardingSeen,
  deleteAccount,
  requestOtp,
  verifyOtp,
  requestEmailOtp,
  verifyEmailOtp,
  listAuthMethods,
  updateAuthMethods,
  forgotPassword,
  resetPassword,
} = require('../controllers/authController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/methods', listAuthMethods);
router.put('/methods', protect, admin, updateAuthMethods);
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/otp/request', requestOtp);
router.post('/otp/verify', verifyOtp);
router.post('/otp/email/request', requestEmailOtp);
router.post('/otp/email/verify', verifyEmailOtp);
router.post('/password/forgot', forgotPassword);
router.post('/password/reset', resetPassword);
router.post('/google', googleAuth);
router.post('/phone', phoneAuth);
router.post('/apple', appleAuth);
router.get('/me', protect, getMe);
router.put('/me', protect, updateMe);
router.post('/onboarding-seen', protect, markOnboardingSeen);

router.delete('/delete-account', protect, deleteAccount);

module.exports = router;
