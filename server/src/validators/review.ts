import { REVIEW_MAX } from '@/lib/options';
import type { ReviewInput, ReviewStatus } from '@/types';
import { isObj, isSlug } from '../utils/checks.ts';
import { Problem } from '../utils/problem.ts';

export function checkReview(v: unknown): ReviewInput {
  if (!isObj(v) || !isSlug(v.slug) || typeof v.text !== 'string') throw new Problem('Check the review and send it again.');
  if (!Number.isInteger(v.rating) || (v.rating as number) < 1 || (v.rating as number) > 5) throw new Problem('Pick 1 to 5 stars.');
  const text = v.text.trim();
  if (!text) throw new Problem('Write a few words about the coffee.');
  if (text.length > REVIEW_MAX) throw new Problem(`Keep the review under ${REVIEW_MAX} characters.`);
  return { slug: v.slug, rating: v.rating as number, text };
}

export function checkReviewStatus(v: unknown): ReviewStatus {
  if (!isObj(v) || (v.status !== 'live' && v.status !== 'hidden')) throw new Problem('Choose to show or hide the review.');
  return v.status;
}
