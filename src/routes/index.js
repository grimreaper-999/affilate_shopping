import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as products from '../controllers/product.controller.js';
import * as outfits from '../controllers/outfit.controller.js';
import * as affiliate from '../controllers/affiliate.controller.js';
import * as tryOn from '../controllers/tryon.controller.js';
import * as admin from '../controllers/admin.controller.js';
import { adminAuth } from '../middleware/adminAuth.js';
import { uploadPhoto } from '../middleware/upload.js';

const router = Router();
const tryOnLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5 }); // AI calls cost money

router.get('/products', products.search);
router.get('/products/:id', products.getOne); // includes price comparison
router.post('/outfits', outfits.create);
router.get('/outfits/:id', outfits.getOne);
router.post('/try-on', tryOnLimit, uploadPhoto, tryOn.create);
router.get('/out/:offerId', affiliate.redirect);
router.post('/admin/retailers', adminAuth, admin.createRetailer);
router.post('/admin/products', adminAuth, admin.createProduct);
router.post('/admin/offers', adminAuth, admin.createOffer);

export default router;
