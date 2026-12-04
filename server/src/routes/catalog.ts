import { Router } from 'express';
import * as c from '../controllers/catalog.ts';

export const catalog = Router();

catalog.post('/admin/reset', c.reset);
catalog.get('/products', c.shopProducts);
catalog.get('/categories', c.categories);
catalog.get('/admin/products', c.adminProducts);
catalog.post('/admin/products', c.createProduct);
catalog.put('/admin/products/:slug', c.updateProduct);
catalog.delete('/admin/products/:slug', c.deleteProduct);
catalog.get('/admin/categories', c.categories);
catalog.put('/admin/categories', c.saveCategories);
catalog.get('/admin/stock', c.stock);
catalog.post('/admin/stock', c.adjustStock);
catalog.post('/admin/stock/undo', c.undoStock);
