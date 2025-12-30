import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { connectToDatabase } from '$lib/db';

export const POST: RequestHandler = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	
	try {
		const body = await event.request.json();
		const { date, completedActivities, notes, isPublic, publicNotes, publicActivities } = body;
		
		if (!date) {
			return json({ error: 'Date is required' }, { status: 400 });
		}
		
		// Prevent entries for future dates
		const entryDate = new Date(date + 'T00:00:00');
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		
		if (entryDate > today) {
			return json({ error: 'Cannot add entries for future dates' }, { status: 400 });
		}
		
		const db = await connectToDatabase();
		const entries = db.collection('entries');
		
		const entryData = {
			userId: session.user.email,
			date,
			completedActivities: completedActivities || [],
			notes: notes || '',
			isPublic: isPublic || false,
			publicNotes: publicNotes || false,
			publicActivities: publicActivities || false,
			updatedAt: new Date()
		};
		
		const result = await entries.updateOne(
			{ userId: session.user.email, date },
			{ $set: entryData },
			{ upsert: true }
		);
		
		return json({ success: true, result });
	} catch (error) {
		console.error('Error saving entry:', error);
		return json({ error: 'Failed to save entry' }, { status: 500 });
	}
};

export const GET: RequestHandler = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	
	try {
		const url = new URL(event.request.url);
		const startDate = url.searchParams.get('start');
		const endDate = url.searchParams.get('end');
		
		const db = await connectToDatabase();
		
		const query: any = { userId: session.user.email };
		
		if (startDate && endDate) {
			query.date = { $gte: startDate, $lte: endDate };
		}
		
		const entries = await db.collection('entries')
			.find(query)
			.toArray();
		
		return json(entries.map(e => ({
			...e,
			_id: e._id.toString()
		})));
	} catch (error) {
		console.error('Error fetching entries:', error);
		return json({ error: 'Failed to fetch entries' }, { status: 500 });
	}
};

