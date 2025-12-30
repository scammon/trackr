import type { PageServerLoad } from './$types';
import { connectToDatabase } from '$lib/db';

interface StreakLeader {
	userName: string;
	userImage: string | null;
	streak: number;
	userId: string;
}

interface RecentAchievement {
	odefinitionId: string;
	name: string;
	description: string;
	icon: string;
	userName: string;
	userImage: string | null;
	userId: string;
	earnedAt: Date;
	timesEarned: number;
}

interface NewActivity {
	activityId: string;
	name: string;
	icon: string;
	color: string;
	userName: string;
	userImage: string | null;
	userId: string;
	startDate: string;
	createdAt: Date;
}

const ACHIEVEMENT_DEFINITIONS: Record<string, { name: string; description: string; icon: string }> = {
	'streak_7': { name: 'Week Warrior', description: '7-day streak', icon: '🔥' },
	'streak_30': { name: 'Monthly Master', description: '30-day streak', icon: '🏆' },
	'streak_365': { name: 'Year of Dedication', description: '365-day streak', icon: '👑' },
	'overachiever': { name: 'Overachiever', description: 'Exceeded all day-off limits', icon: '⭐' },
	'recruiter': { name: 'Recruiter', description: 'Invited 5 friends', icon: '🎖️' }
};

// Helper to get activities that were active on a specific date
function getActiveActivitiesForDate(activities: any[], dateStr: string): any[] {
	const checkDate = new Date(dateStr + 'T00:00:00');
	checkDate.setHours(0, 0, 0, 0);
	
	return activities.filter(activity => {
		// If no startDate, assume activity was always active
		if (!activity.startDate) return true;
		
		// Convert startDate to Date object for comparison
		const startDate = activity.startDate instanceof Date 
			? activity.startDate 
			: new Date(activity.startDate + 'T00:00:00');
		startDate.setHours(0, 0, 0, 0);
		
		// Activity is active if the check date is on or after startDate
		return checkDate >= startDate;
	});
}

async function calculateUserStreak(db: any, userId: string): Promise<number> {
	// Get user's activities (need full objects for start date filtering)
	const activities = await db.collection('activities')
		.find({ userId })
		.toArray();
	
	if (activities.length === 0) return 0;
	
	// Get all entries for this user, sorted by date descending
	const entries = await db.collection('entries')
		.find({ userId })
		.sort({ date: -1 })
		.limit(365)
		.toArray();
	
	if (entries.length === 0) return 0;
	
	let streak = 0;
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	
	for (let i = 0; i < 365; i++) {
		const checkDate = new Date(today);
		checkDate.setDate(checkDate.getDate() - i);
		const dateStr = checkDate.toISOString().split('T')[0];
		
		// Get only activities that were active on this date
		const activeActivities = getActiveActivitiesForDate(activities, dateStr);
		
		// If no activities were active on this date, stop counting
		// This means we've gone back before any activities existed
		if (activeActivities.length === 0) {
			if (streak > 0) break;
			continue;
		}
		
		const entry = entries.find((e: any) => e.date === dateStr);
		
		// Check if ALL active activities were completed (100%)
		if (entry && entry.completedActivities) {
			const completedSet = new Set(entry.completedActivities);
			const allCompleted = activeActivities.every(
				activity => completedSet.has(activity._id.toString())
			);
			
			if (allCompleted) {
				streak++;
			} else if (i > 0) {
				// Break streak if not 100% (but allow today to be incomplete)
				break;
			}
		} else if (i > 0) {
			// No entry for this day - break streak (but allow today to be incomplete)
			break;
		}
	}
	
	return streak;
}

export const load: PageServerLoad = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return {
			publicEntries: [],
			streakLeaders: [],
			recentAchievements: [],
			newActivities: []
		};
	}
	
	try {
		const db = await connectToDatabase();
		
		// Get public entries from all users (last 30 days)
		// A day is public if it has at least one completed public activity
		const thirtyDaysAgo = new Date();
		thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
		const startDate = thirtyDaysAgo.toISOString().split('T')[0];
		
		// Get all public activity IDs
		const publicActivities = await db.collection('activities')
			.find({ isPublic: true })
			.toArray();
		const publicActivityIds = publicActivities.map(a => a._id.toString());
		
		// Get entries from the last 30 days
		const allRecentEntries = await db.collection('entries')
			.find({ date: { $gte: startDate } })
			.sort({ date: -1 })
			.toArray();
		
		// Filter to entries that have at least one completed public activity
		const publicEntries = allRecentEntries.filter(entry => {
			if (!entry.completedActivities || entry.completedActivities.length === 0) {
				return false;
			}
			return entry.completedActivities.some((actId: string) => publicActivityIds.includes(actId));
		}).slice(0, 50);
		
		// Get recent achievements (last 7 days)
		const sevenDaysAgo = new Date();
		sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
		
		const recentAchievementsRaw = await db.collection('achievements')
			.find({ earnedAt: { $gte: sevenDaysAgo } })
			.sort({ earnedAt: -1 })
			.limit(20)
			.toArray();
		
		const recentAchievements: RecentAchievement[] = await Promise.all(
			recentAchievementsRaw.map(async (ach: any) => {
				const user = await db.collection('users').findOne({ email: ach.userId });
				const def = ACHIEVEMENT_DEFINITIONS[ach.achievementId] || { 
					name: 'Achievement', 
					description: '', 
					icon: '🏅' 
				};
				
				// Count how many times this user has earned this achievement
				const timesEarned = await db.collection('achievements').countDocuments({
					userId: ach.userId,
					achievementId: ach.achievementId
				});
				
				// Get user image (check for emoji avatar first)
				const userImage = user?.avatarEmoji 
					? `emoji:${user.avatarEmoji}` 
					: (user?.image || null);
				
				return {
					odefinitionId: ach.achievementId,
					name: def.name,
					description: def.description,
					icon: def.icon,
					userName: user?.name || 'Anonymous',
					userImage,
					userId: ach.userId,
					earnedAt: ach.earnedAt,
					timesEarned
				};
			})
		);
		
		// Get all users with at least one activity
		const usersWithActivities = await db.collection('activities').distinct('userId');
		
		// Calculate streaks for all users
		const streakPromises = usersWithActivities.map(async (userId: string) => {
			const user = await db.collection('users').findOne({ email: userId });
			const streak = await calculateUserStreak(db, userId);
			
			// Get user image (check for emoji avatar first)
			const userImage = user?.avatarEmoji 
				? `emoji:${user.avatarEmoji}` 
				: (user?.image || null);
			
			return {
				userId,
				userName: user?.name || 'Anonymous',
				userImage,
				streak
			};
		});
		
		const allStreaks = await Promise.all(streakPromises);
		
		// Sort by streak and take top 5
		const streakLeaders: StreakLeader[] = allStreaks
			.filter(s => s.streak > 0)
			.sort((a, b) => b.streak - a.streak)
			.slice(0, 5);
		
		// Get new public activities (last 7 days)
		const newPublicActivities = await db.collection('activities')
			.find({ 
				isPublic: true,
				createdAt: { $gte: sevenDaysAgo }
			})
			.sort({ createdAt: -1 })
			.limit(20)
			.toArray();
		
		const newActivities: NewActivity[] = await Promise.all(
			newPublicActivities.map(async (activity: any) => {
				const user = await db.collection('users').findOne({ email: activity.userId });
				
				// Get user image (check for emoji avatar first)
				const userImage = user?.avatarEmoji 
					? `emoji:${user.avatarEmoji}` 
					: (user?.image || null);
				
				return {
					activityId: activity._id.toString(),
					name: activity.name,
					icon: activity.icon,
					color: activity.color,
					userName: user?.name || 'Anonymous',
					userImage,
					userId: activity.userId,
					startDate: activity.startDate,
					createdAt: activity.createdAt
				};
			})
		);
		
		// Get user info and activities for each entry
		const enrichedEntries = await Promise.all(
			publicEntries.map(async (entry) => {
				const user = await db.collection('users').findOne({ email: entry.userId });
				const userSettings = await db.collection('settings').findOne({ userId: entry.userId });
				const showCompletionOnly = userSettings?.showCompletionOnly ?? false;
				
				// Get user's activities
				const userActivities = await db.collection('activities')
					.find({ userId: entry.userId })
					.toArray();
				
				// Get public activities for this user
				const userPublicActivityIds = userActivities
					.filter(a => a.isPublic)
					.map(a => a._id.toString());
				
				// Count only public activities for completion percentage
				const totalPublicActivities = userPublicActivityIds.length;
				const completedPublicActivities = (entry.completedActivities || [])
					.filter((actId: string) => userPublicActivityIds.includes(actId));
				const completedPublicCount = completedPublicActivities.length;
				const completionPercentage = totalPublicActivities > 0 
					? Math.round((completedPublicCount / totalPublicActivities) * 100) 
					: 0;
				
				let activities: any[] = [];
				// Show completed public activities (unless user wants completion only)
				if (!showCompletionOnly && completedPublicActivities.length > 0) {
					activities = completedPublicActivities
						.map((actId: string) => userActivities.find(a => a._id.toString() === actId))
						.filter(Boolean)
						.map((a: any) => ({
							name: a.name,
							icon: a.icon,
							color: a.color
						}));
				}
				
				// Get user image (check for emoji avatar first)
				const userImage = user?.avatarEmoji 
					? `emoji:${user.avatarEmoji}` 
					: (user?.image || null);
				
				// Only show notes if entry is explicitly marked public with public notes
				const showNotes = entry.isPublic && entry.publicNotes && !showCompletionOnly;
				
				return {
					_id: entry._id.toString(),
					date: entry.date,
					notes: showNotes ? entry.notes : null,
					publicNotes: showNotes,
					publicActivities: activities.length > 0,
					showCompletionOnly,
					completionPercentage,
					completedCount: completedPublicCount,
					totalActivities: totalPublicActivities,
					activities,
					userId: entry.userId,
					userName: user?.name || 'Anonymous',
					userImage
				};
			})
		);
		
		return {
			publicEntries: enrichedEntries,
			streakLeaders,
			recentAchievements,
			newActivities
		};
	} catch (error) {
		console.error('Error loading community entries:', error);
		return {
			publicEntries: [],
			streakLeaders: [],
			recentAchievements: [],
			newActivities: []
		};
	}
};

