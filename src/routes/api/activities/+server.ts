import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { connectToDatabase } from '$lib/db';
import { ObjectId } from 'mongodb';

export const GET: RequestHandler = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	
	try {
		const db = await connectToDatabase();
		const activities = await db.collection('activities')
			.find({ userId: session.user.email })
			.toArray();
		
		return json(activities.map(a => ({
			...a,
			_id: a._id.toString()
		})));
	} catch (error) {
		console.error('Error fetching activities:', error);
		return json({ error: 'Failed to fetch activities' }, { status: 500 });
	}
};

export const POST: RequestHandler = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	
	try {
		const body = await event.request.json();
		const { name, color, icon, allowedDaysOff, startDate, isPublic } = body;
		
		if (!name) {
			return json({ error: 'Name is required' }, { status: 400 });
		}
		
		// Default start date to today (YYYY-MM-DD format)
		const today = new Date();
		const defaultStartDate = today.toISOString().split('T')[0];
		const activityStartDate = startDate || defaultStartDate;
		
		const db = await connectToDatabase();
		const activities = db.collection('activities');
		
		const result = await activities.insertOne({
			userId: session.user.email,
			name,
			color: color || '#e07850',
			icon: icon || '📌',
			allowedDaysOff: allowedDaysOff ?? 0,
			startDate: activityStartDate,
			isPublic: isPublic ?? false,
			createdAt: new Date()
		});
		
		return json({ 
			success: true, 
			_id: result.insertedId.toString(),
			name,
			color: color || '#e07850',
			icon: icon || '📌',
			allowedDaysOff: allowedDaysOff ?? 0,
			startDate: activityStartDate,
			isPublic: isPublic ?? false
		});
	} catch (error) {
		console.error('Error creating activity:', error);
		return json({ error: 'Failed to create activity' }, { status: 500 });
	}
};

export const PUT: RequestHandler = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	
	try {
		const body = await event.request.json();
		const { _id, name, color, icon, allowedDaysOff, startDate, isPublic } = body;
		
		if (!_id || !name) {
			return json({ error: 'ID and name are required' }, { status: 400 });
		}
		
		const db = await connectToDatabase();
		const activities = db.collection('activities');
		
		const updateFields: any = { 
			name, 
			color, 
			icon, 
			allowedDaysOff: allowedDaysOff ?? 0,
			isPublic: isPublic ?? false
		};
		if (startDate) {
			updateFields.startDate = startDate;
		}
		
		const result = await activities.updateOne(
			{ _id: new ObjectId(_id), userId: session.user.email },
			{ $set: updateFields }
		);
		
		if (result.matchedCount === 0) {
			return json({ error: 'Activity not found' }, { status: 404 });
		}
		
		return json({ success: true });
	} catch (error) {
		console.error('Error updating activity:', error);
		return json({ error: 'Failed to update activity' }, { status: 500 });
	}
};

export const DELETE: RequestHandler = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	
	try {
		const url = new URL(event.request.url);
		const id = url.searchParams.get('id');
		
		if (!id) {
			return json({ error: 'ID is required' }, { status: 400 });
		}
		
		const db = await connectToDatabase();
		
		// Delete the activity
		const result = await db.collection('activities').deleteOne({
			_id: new ObjectId(id),
			userId: session.user.email
		});
		
		if (result.deletedCount === 0) {
			return json({ error: 'Activity not found' }, { status: 404 });
		}
		
		// Remove this activity from all entries
		await db.collection('entries').updateMany(
			{ userId: session.user.email },
			{ $pull: { completedActivities: id } as any }
		);
		
		return json({ success: true });
	} catch (error) {
		console.error('Error deleting activity:', error);
		return json({ error: 'Failed to delete activity' }, { status: 500 });
	}
};

