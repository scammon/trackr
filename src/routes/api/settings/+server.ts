import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { connectToDatabase } from '$lib/db';

export const GET: RequestHandler = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	
	try {
		const db = await connectToDatabase();
		const settings = await db.collection('settings').findOne({ userId: session.user.email });
		
		// Return defaults if no settings exist
		return json(settings || {
			userId: session.user.email,
			defaultPublic: false,
			defaultPublicNotes: false,
			defaultPublicActivities: false,
			showCompletionOnly: false,
			defaultActivityPublic: false
		});
	} catch (error) {
		console.error('Error fetching settings:', error);
		return json({ error: 'Failed to fetch settings' }, { status: 500 });
	}
};

export const POST: RequestHandler = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	
	try {
		const body = await event.request.json();
		const { defaultPublic, defaultPublicNotes, defaultPublicActivities, showCompletionOnly, defaultActivityPublic } = body;
		
		const db = await connectToDatabase();
		
		await db.collection('settings').updateOne(
			{ userId: session.user.email },
			{
				$set: {
					userId: session.user.email,
					defaultPublic: defaultPublic ?? false,
					defaultPublicNotes: defaultPublicNotes ?? false,
					defaultPublicActivities: defaultPublicActivities ?? false,
					showCompletionOnly: showCompletionOnly ?? false,
					defaultActivityPublic: defaultActivityPublic ?? false,
					updatedAt: new Date()
				}
			},
			{ upsert: true }
		);
		
		return json({ success: true });
	} catch (error) {
		console.error('Error saving settings:', error);
		return json({ error: 'Failed to save settings' }, { status: 500 });
	}
};

