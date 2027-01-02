import { Router } from 'express';
import * as lists from '../controllers/list.controller.js';
import * as products from '../controllers/product.controller.js';
import * as outfits from '../controllers/outfit.controller.js';
import * as affiliate from '../controllers/affiliate.controller.js';
import * as tryOn from '../controllers/tryon.controller.js';
import * as admin from '../controllers/admin.controller.js';
import { apiLimit, clickLimit, outfitWriteLimit, tryOnLimit } from '../middleware/limits.js';
import { requireUser } from '../middleware/auth.js';
import { adminAuth } from '../middleware/adminAuth.js';
import { uploadPhoto } from '../middleware/upload.js';

const router = Router();
router.use(apiLimit);

router.get('/categories', lists.categories);
router.get('/brands', lists.brands);
router.get('/retailers', lists.retailers);
router.get('/products', products.search);
router.get('/products/:id', products.getOne); // includes price comparison
router.get('/me', requireUser, (req, res) => res.json({ name: req.user.name, role: req.user.role }));
router.get('/outfits', requireUser, outfits.list);
router.post('/outfits', outfitWriteLimit, requireUser, outfits.create);
router.get('/outfits/:id', requireUser, outfits.getOne);
router.patch('/outfits/:id', outfitWriteLimit, requireUser, outfits.update);
router.post('/try-on', tryOnLimit, uploadPhoto, tryOn.create);
router.get('/out/:offerId', clickLimit, affiliate.redirect);
router.post('/admin/retailers', adminAuth, admin.createRetailer);
router.post('/admin/products', adminAuth, admin.createProduct);
router.post('/admin/offers', adminAuth, admin.createOffer);
router.patch('/admin/products/:id', adminAuth, admin.updateProduct);
router.patch('/admin/offers/:id', adminAuth, admin.updateOffer);
router.get('/admin/products/hidden', adminAuth, admin.hiddenProducts);
router.post('/admin/links/check', adminAuth, admin.checkLinks);
router.get('/admin/links/broken', adminAuth, admin.brokenLinks);
router.get('/admin/reports/clicks', adminAuth, admin.clicks);

export default router;
