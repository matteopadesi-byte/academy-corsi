import { Router } from 'express';
import * as utentiController from '../controllers/utentiController.js';
import { autentica } from '../middlewares/autenticazione.js';

const router = Router();

router.post('/register', utentiController.registra);
router.post('/login', utentiController.login);
router.get('/me', autentica, utentiController.profilo);

export default router;
