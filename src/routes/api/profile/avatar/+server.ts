import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { connectToDatabase } from '$lib/db';

export const POST: RequestHandler = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	
	try {
		const { avatarEmoji } = await event.request.json();
		
		if (!avatarEmoji || typeof avatarEmoji !== 'string') {
			return json({ error: 'Invalid emoji' }, { status: 400 });
		}
		
		const db = await connectToDatabase();
		
		// Update the user's avatar emoji
		await db.collection('users').updateOne(
			{ email: session.user.email.toLowerCase() },
			{ 
				$set: { 
					avatarEmoji,
					image: null // Clear any existing image URL
				} 
			}
		);
		
		return json({ success: true, avatarEmoji });
	} catch (error) {
		console.error('Error updating avatar:', error);
		return json({ error: 'Failed to update avatar' }, { status: 500 });
	}
};

