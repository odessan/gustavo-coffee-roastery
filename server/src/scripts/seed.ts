import { sampleCategories, sampleOrders } from '@/api/admin';
import { client } from '../config/db.ts';
import { loadSamples } from '../services/catalog.ts';
import { orders } from '../models/order.ts';
import { products } from '../models/product.ts';

try {
  if (!process.argv.includes('--reset') && (await products.estimatedDocumentCount())) {
    if (!(await orders.estimatedDocumentCount())) {
      await orders.insertMany(sampleOrders());
      console.log('Added the sample orders.');
    }
    console.log('The database already has products. To wipe it and load the samples again: npm run seed -- --reset');
  } else {
    const count = await loadSamples();
    console.log(`Seeded ${count} products, ${sampleCategories.length} categories, the sample orders, settings and stock history.`);
  }
} finally {
  await client.close();
}
