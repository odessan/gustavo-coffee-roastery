import type { Request, Response } from 'express';
import { customerOf } from '../middlewares/auth.ts';
import * as reviews from '../services/reviews.ts';
import { checkReview, checkReviewStatus } from '../validators/review.ts';

export async function forCoffee(req: Request, res: Response) {
  res.json(await reviews.shopReviews(String(req.params.slug)));
}

export async function mine(req: Request, res: Response) {
  res.json(await reviews.reviewsBy(customerOf(req)._id));
}

export async function send(req: Request, res: Response) {
  res.status(201).json(await reviews.sendReview(customerOf(req), checkReview(req.body)));
}

export async function list(_req: Request, res: Response) {
  res.json(await reviews.adminReviews());
}

export async function setStatus(req: Request, res: Response) {
  res.json(await reviews.setReviewStatus(String(req.params.id), checkReviewStatus(req.body)));
}
