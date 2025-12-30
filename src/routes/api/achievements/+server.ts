import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { connectToDatabase } from '$lib/db';

interface Achievement {
	id: string;
	name: string;
	description: string;
	icon: string;
	requirement: number;
	type: 'streak';
	earned: boolean;
	earnedAt?: Date;
	progress: number;
}

const ACHIEVEMENT_DEFINITIONS = [
	{
		id: 'streak_7',
		name: 'Week Warrior',
		description: 'Maintain a 7-day streak',
		icon: '🔥',
		requirement: 7,
		type: 'streak' as const
	},
	{
		id: 'streak_30',
		name: 'Monthly Master',
		description: 'Maintain a 30-day streak',
		icon: '🏆',
		requirement: 30,
		type: 'streak' as const
	},
	{
		id: 'streak_365',
		name: 'Year of Dedication',
		description: 'Maintain a 365-day streak',
		icon: '👑',
		requirement: 365,
		type: 'streak' as const
	}
];

async function calculateStreakWithDaysOff(db: any, userId: string): Promise<number> {
	// Get all activities with their allowed days off
	const activities = await db.collection('activities')
		.find({ userId })
		.toArray();
	
	if (activities.length === 0) return 0;
	
	// Get all entries for the user
	const entries = await db.collection('entries')
		.find({ userId })
		.sort({ date: -1 })
		.limit(400)
		.toArray();
	
	if (entries.length === 0) return 0;
	
	let streak = 0;
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	
	// Track days off per activity per week
	const weeklyDaysOff: Map<string, Map<string, number>> = new Map();
	
	for (let i = 0; i < 400; i++) {
		const checkDate = new Date(today);
		checkDate.setDate(checkDate.getDate() - i);
		const dateStr = checkDate.toISOString().split('T')[0];
		
		// Calculate which week this day belongs to (week number from start)
		const weekNumber = Math.floor(i / 7);
		const weekKey = `week_${weekNumber}`;
		
		const entry = entries.find((e: any) => e.date === dateStr);
		const completedActivityIds = new Set(entry?.completedActivities || []);
		
		let dayIsValid = true;
		
		for (const activity of activities) {
			const activityId = activity._id.toString();
			const allowedDaysOff = activity.allowedDaysOff || 0;
			
			// Initialize weekly tracking for this activity
			if (!weeklyDaysOff.has(weekKey)) {
				weeklyDaysOff.set(weekKey, new Map());
			}
			const weekTracking = weeklyDaysOff.get(weekKey)!;
			
			if (!weekTracking.has(activityId)) {
				weekTracking.set(activityId, 0);
			}
			
			// Check if this activity was completed
			if (!completedActivityIds.has(activityId)) {
				// Activity was not completed - count as a day off
				const currentDaysOff = weekTracking.get(activityId)!;
				
				if (currentDaysOff >= allowedDaysOff) {
					// Exceeded allowed days off for this activity this week
					dayIsValid = false;
					break;
				}
				
				weekTracking.set(activityId, currentDaysOff + 1);
			}
		}
		
		if (dayIsValid) {
			streak++;
		} else if (i > 0) {
			// Allow today to be incomplete without breaking streak
			break;
		}
	}
	
	return streak;
}

export const GET: RequestHandler = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	
	try {
		const db = await connectToDatabase();
		
		// Get user's earned achievements
		const earnedAchievements = await db.collection('achievements')
			.find({ userId: session.user.email })
			.toArray();
		
		const earnedMap = new Map(
			earnedAchievements.map(a => [a.achievementId, a.earnedAt])
		);
		
		// Calculate current streak with days off consideration
		const currentStreak = await calculateStreakWithDaysOff(db, session.user.email);
		
		// Build achievements list with progress
		const achievements: Achievement[] = ACHIEVEMENT_DEFINITIONS.map(def => {
			const earned = earnedMap.has(def.id);
			const progress = def.type === 'streak' ? Math.min(currentStreak, def.requirement) : 0;
			
			return {
				...def,
				earned,
				earnedAt: earned ? earnedMap.get(def.id) : undefined,
				progress
			};
		});
		
		// Check and award new achievements
		for (const achievement of achievements) {
			if (!achievement.earned && achievement.progress >= achievement.requirement) {
				await db.collection('achievements').insertOne({
					userId: session.user.email,
					achievementId: achievement.id,
					earnedAt: new Date()
				});
				achievement.earned = true;
				achievement.earnedAt = new Date();
			}
		}
		
		return json({
			achievements,
			currentStreak
		});
	} catch (error) {
		console.error('Error fetching achievements:', error);
		return json({ error: 'Failed to fetch achievements' }, { status: 500 });
	}
};

