import { Router } from 'express';
import { register, login, getCurrentUser, google, setBudget } from '../controllers/authController.js';
import { googleConfig } from '../google.js';
import auth from '../middlewares/auth.js';

const router = Router();
router.post('/register', register);
router.post('/login', login);
router.get('/google', googleConfig);
router.post('/google', google);
router.post('/google/link', auth, google);
router.get('/me', auth, getCurrentUser);
router.put('/budget', auth, setBudget);
export default router;
