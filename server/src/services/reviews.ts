import { ObjectId } from 'mongodb';
import type { AdminReview, OwnReview, Review, ReviewInput, ReviewStatus } from '@/types';
import { orders } from '../models/order.ts';
import { reviews } from '../models/review.ts';
import { Problem } from '../utils/problem.ts';
import type { SignedInCustomer } from './account.ts';

const ALREADY = 'You already reviewed this coffee.';

export async function sendReview(customer: SignedInCustomer, { slug, rating, text }: ReviewInput): Promise<OwnReview> {
  const order = await orders.findOne({ account: customer._id, status: 'delivered', 'lines.slug': slug });
  if (!order) throw new Problem('You can review a coffee once your order is delivered.', 403);
  const coffee = order.lines.find((l) => l.slug === slug)!.name;
  const name = customer.name.trim().split(/\s+/)[0];
  await reviews.insertOne({ account: customer._id, order: order.id, slug, coffee, name, rating, text, at: new Date(), status: 'waiting' }).catch((e) => {
    if (e?.code === 11000) throw new Problem(ALREADY, 409);
    throw e;
  });
  return { slug, rating, text, live: false };
}

export async function reviewsBy(account: ObjectId): Promise<OwnReview[]> {
  const found = await reviews.find({ account }).toArray();
  return found.map(({ slug, rating, text, status }) => ({ slug, rating, text, live: status === 'live' }));
}

export async function shopReviews(slug: string): Promise<Review[]> {
  const found = await reviews.find({ slug, status: 'live' }).sort({ at: -1 }).limit(200).toArray();
  return found.map(({ _id, name, rating, text, at }) => ({ id: _id.toHexString(), name, rating, text, at: at.toISOString() }));
}

export async function adminReviews(): Promise<AdminReview[]> {
  const found = await reviews.find().sort({ at: -1 }).limit(500).toArray();
  return found.map(({ _id, account: _account, at, ...r }) => ({ ...r, id: _id.toHexString(), at: at.toISOString() }));
}

export async function setReviewStatus(id: string, status: ReviewStatus) {
  const { matchedCount } = ObjectId.isValid(id) ? await reviews.updateOne({ _id: new ObjectId(id) }, { $set: { status } }) : { matchedCount: 0 };
  if (!matchedCount) throw new Problem('That review no longer exists. Reload the page.', 404);
  return adminReviews();
}
