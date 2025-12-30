import type { PageServerLoad } from './$types';
import { connectToDatabase } from '$lib/db';

function generateInviteCode(): string {
	const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
	let code = '';
	for (let i = 0; i < 8; i++) {
		code += chars.charAt(Math.floor(Math.random() * chars.length));
	}
	return code;
}

export const load: PageServerLoad = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return {
			settings: null,
			profile: null
		};
	}
	
	try {
		const db = await connectToDatabase();
		const settings = await db.collection('settings').findOne({ userId: session.user.email });
		
		// Get user profile with invite code info
		let user = await db.collection('users').findOne({ email: session.user.email.toLowerCase() });
		
		// If user doesn't have an invite code yet (legacy users), generate one
		if (user && !user.inviteCode) {
			let inviteCode = generateInviteCode();
			while (await db.collection('users').findOne({ inviteCode })) {
				inviteCode = generateInviteCode();
			}
			
			await db.collection('users').updateOne(
				{ email: session.user.email.toLowerCase() },
				{ 
					$set: { 
						inviteCode, 
						inviteUsesRemaining: 5,
						invitees: []
					} 
				}
			);
			
			user = await db.collection('users').findOne({ email: session.user.email.toLowerCase() });
		}
		
		// Get inviter's name if they were invited by someone
		let inviterName = null;
		if (user?.invitedBy) {
			const inviter = await db.collection('users').findOne({ email: user.invitedBy });
			inviterName = inviter?.name || user.invitedBy;
		}
		
		return {
			settings: settings ? {
				defaultPublic: settings.defaultPublic ?? false,
				defaultPublicNotes: settings.defaultPublicNotes ?? false,
				defaultPublicActivities: settings.defaultPublicActivities ?? false,
				showCompletionOnly: settings.showCompletionOnly ?? false
			} : {
				defaultPublic: false,
				defaultPublicNotes: false,
				defaultPublicActivities: false,
				showCompletionOnly: false
			},
			profile: user ? {
				inviteCode: user.inviteCode || null,
				inviteUsesRemaining: user.inviteUsesRemaining ?? 0,
				invitees: user.invitees || [],
				invitedBy: user.invitedBy || null,
				inviterName
			} : null
		};
	} catch (error) {
		console.error('Error loading settings:', error);
		return {
			settings: {
				defaultPublic: false,
				defaultPublicNotes: false,
				defaultPublicActivities: false,
				showCompletionOnly: false
			},
			profile: null
		};
	}
};

