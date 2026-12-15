import { Router } from 'express';
import * as c from '../controllers/events.ts';

export const events = Router();

events.get('/events', c.shopEvents);
events.get('/event-photos/:id', c.photo);
events.get('/admin/events', c.adminEvents);
events.post('/admin/events', c.createEvent);
events.put('/admin/events/:slug', c.updateEvent);
events.delete('/admin/events/:slug', c.deleteEvent);
events.post('/admin/event-photos', c.addPhoto);
