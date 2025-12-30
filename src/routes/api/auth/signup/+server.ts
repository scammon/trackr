import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { connectToDatabase } from '$lib/db';
import bcrypt from 'bcryptjs';

function generateInviteCode(): string {
	const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Avoid confusing characters like O/0, I/1
	let code = '';
	for (let i = 0; i < 8; i++) {
		code += chars.charAt(Math.floor(Math.random() * chars.length));
	}
	return code;
}

export const POST: RequestHandler = async ({ request }) => {
	try {
		const { name, email, password, inviteCode, avatarEmoji } = await request.json();
		
		if (!name || !email || !password || !inviteCode) {
			return json({ error: 'All fields are required' }, { status: 400 });
		}
		
		if (password.length < 8) {
			return json({ error: 'Password must be at least 8 characters' }, { status: 400 });
		}
		
		const db = await connectToDatabase();
		
		// Check if email already exists
		const existingUser = await db.collection('users').findOne({ email: email.toLowerCase() });
		if (existingUser) {
			return json({ error: 'An account with this email already exists' }, { status: 400 });
		}
		
		// Validate invite code
		const inviter = await db.collection('users').findOne({ 
			inviteCode: inviteCode.toUpperCase(),
			inviteUsesRemaining: { $gt: 0 }
		});
		
		if (!inviter) {
			return json({ error: 'Invalid or expired invite code' }, { status: 400 });
		}
		
		// Hash password
		const hashedPassword = await bcrypt.hash(password, 12);
		
		// Generate unique invite code for new user
		let newUserInviteCode = generateInviteCode();
		while (await db.collection('users').findOne({ inviteCode: newUserInviteCode })) {
			newUserInviteCode = generateInviteCode();
		}
		
		// Create new user
		const newUser = {
			email: email.toLowerCase(),
			name,
			password: hashedPassword,
			provider: 'credentials',
			avatarEmoji: avatarEmoji || '😊',
			inviteCode: newUserInviteCode,
			inviteUsesRemaining: 5,
			invitedBy: inviter.email,
			invitees: [],
			createdAt: new Date()
		};
		
		await db.collection('users').insertOne(newUser);
		
		// Update inviter's stats
		await db.collection('users').updateOne(
			{ email: inviter.email },
			{
				$inc: { inviteUsesRemaining: -1 },
				$push: { invitees: { email: email.toLowerCase(), name, joinedAt: new Date() } }
			}
		);
		
		// Check if inviter earned Recruiter achievement (5 invites)
		const updatedInviter = await db.collection('users').findOne({ email: inviter.email });
		if (updatedInviter?.invitees?.length >= 5) {
			// Check if they already have recruiter achievement
			const hasRecruiter = await db.collection('achievements').findOne({
				userId: inviter.email,
				achievementId: 'recruiter'
			});
			
			if (!hasRecruiter) {
				// Award Recruiter achievement
				await db.collection('achievements').insertOne({
					userId: inviter.email,
					achievementId: 'recruiter',
					earnedAt: new Date()
				});
				
				// Generate new invite code for the inviter
				let newInviterCode = generateInviteCode();
				while (await db.collection('users').findOne({ inviteCode: newInviterCode })) {
					newInviterCode = generateInviteCode();
				}
				
				await db.collection('users').updateOne(
					{ email: inviter.email },
					{ 
						$set: { inviteCode: newInviterCode },
						$inc: { inviteUsesRemaining: 5 }
					}
				);
			}
		}
		
		return json({ success: true });
	} catch (error) {
		console.error('Signup error:', error);
		return json({ error: 'An error occurred during signup' }, { status: 500 });
	}
};

