import { SvelteKitAuth } from '@auth/sveltekit';
import Google from '@auth/sveltekit/providers/google';
import Apple from '@auth/sveltekit/providers/apple';
import Credentials from '@auth/sveltekit/providers/credentials';
import { connectToDatabase } from '$lib/db';
import type { Handle } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import bcrypt from 'bcryptjs';

function generateInviteCode(): string {
	const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
	let code = '';
	for (let i = 0; i < 8; i++) {
		code += chars.charAt(Math.floor(Math.random() * chars.length));
	}
	return code;
}

const { handle: authHandle } = SvelteKitAuth({
	providers: [
		Google,
		Apple,
		Credentials({
			name: 'credentials',
			credentials: {
				email: { label: 'Email', type: 'email' },
				password: { label: 'Password', type: 'password' }
			},
			async authorize(credentials) {
				if (!credentials?.email || !credentials?.password) {
					return null;
				}
				
				try {
					const db = await connectToDatabase();
					const user = await db.collection('users').findOne({ 
						email: (credentials.email as string).toLowerCase() 
					});
					
					if (!user || !user.password) {
						return null;
					}
					
					const isValid = await bcrypt.compare(
						credentials.password as string, 
						user.password
					);
					
					if (!isValid) {
						return null;
					}
					
					return {
						id: user._id.toString(),
						email: user.email,
						name: user.name,
						image: user.image || (user.avatarEmoji ? `emoji:${user.avatarEmoji}` : null)
					};
				} catch (error) {
					console.error('Auth error:', error);
					return null;
				}
			}
		})
	],
	callbacks: {
		async signIn({ user, account }) {
			if (!user.email) return false;
			
			try {
				const db = await connectToDatabase();
				const users = db.collection('users');
				
				const existingUser = await users.findOne({ email: user.email.toLowerCase() });
				
				if (!existingUser) {
					// Generate unique invite code for OAuth users
					let inviteCode = generateInviteCode();
					while (await users.findOne({ inviteCode })) {
						inviteCode = generateInviteCode();
					}
					
					await users.insertOne({
						email: user.email.toLowerCase(),
						name: user.name || 'User',
						image: user.image,
						provider: account?.provider,
						inviteCode,
						inviteUsesRemaining: 5,
						invitees: [],
						createdAt: new Date()
					});
				} else {
					await users.updateOne(
						{ email: user.email.toLowerCase() },
						{ 
							$set: { 
								name: user.name || existingUser.name,
								image: user.image || existingUser.image
							}
						}
					);
				}
				
				return true;
			} catch (error) {
				console.error('Error in signIn callback:', error);
				return true;
			}
		},
		async session({ session }) {
			// Fetch fresh user data from database to get latest avatar
			if (session?.user?.email) {
				try {
					const db = await connectToDatabase();
					const user = await db.collection('users').findOne({ 
						email: session.user.email.toLowerCase() 
					});
					
					if (user) {
						// Update session with latest avatar
						if (user.avatarEmoji) {
							session.user.image = `emoji:${user.avatarEmoji}`;
						} else if (user.image) {
							session.user.image = user.image;
						}
						// Also update name in case it changed
						if (user.name) {
							session.user.name = user.name;
						}
					}
				} catch (error) {
					console.error('Error fetching user for session:', error);
				}
			}
			return session;
		}
	},
	trustHost: true,
	pages: {
		signIn: '/login'
	}
});

const sessionHandle: Handle = async ({ event, resolve }) => {
	const session = await event.locals.auth?.();
	event.locals.session = session ?? null;
	return resolve(event);
};

export const handle = sequence(authHandle, sessionHandle);

