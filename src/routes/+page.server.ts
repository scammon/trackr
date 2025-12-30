import type { PageServerLoad } from './$types';
import { connectToDatabase } from '$lib/db';

interface Achievement {
	id: string;
	name: string;
	description: string;
	icon: string;
	requirement: number;
	type: 'streak' | 'overachiever' | 'recruiter';
	earned: boolean;
	earnedAt?: Date;
	progress: number;
	progressToNext: number; // Progress towards earning it again
	hidden?: boolean;
	timesEarned: number;
}

const ACHIEVEMENT_DEFINITIONS = [
	{
		id: 'streak_7',
		name: 'Week Warrior',
		description: '7-day streak',
		icon: '🔥',
		requirement: 7,
		type: 'streak' as const
	},
	{
		id: 'streak_30',
		name: 'Monthly Master',
		description: '30-day streak',
		icon: '🏆',
		requirement: 30,
		type: 'streak' as const
	},
	{
		id: 'streak_365',
		name: 'Year of Dedication',
		description: '365-day streak',
		icon: '👑',
		requirement: 365,
		type: 'streak' as const
	},
	{
		id: 'overachiever',
		name: 'Overachiever',
		description: 'Complete a week exceeding all day-off limits',
		icon: '⭐',
		requirement: 1,
		type: 'overachiever' as const,
		hidden: true // Only show when earned
	},
	{
		id: 'recruiter',
		name: 'Recruiter',
		description: 'Invite 5 friends to join Trackr',
		icon: '🎖️',
		requirement: 5,
		type: 'recruiter' as const,
		hidden: true // Only show when earned
	}
];

export const load: PageServerLoad = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return {
			activities: [],
			entries: [],
			streak: 0,
			achievements: [],
			achievementDates: {},
			settings: null
		};
	}
	
	try {
		const db = await connectToDatabase();
		
		const activities = await db.collection('activities')
			.find({ userId: session.user.email })
			.toArray();
		
		// Load user settings
		const settings = await db.collection('settings').findOne({ userId: session.user.email });
		
		// Get entries for the current month and surrounding months
		const today = new Date();
		const startDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
		const endDate = new Date(today.getFullYear(), today.getMonth() + 2, 0);
		
		const entries = await db.collection('entries')
			.find({
				userId: session.user.email,
				date: {
					$gte: startDate.toISOString().split('T')[0],
					$lte: endDate.toISOString().split('T')[0]
				}
			})
			.toArray();
		
		// Calculate streak with days off consideration
		const streak = await calculateStreakWithDaysOff(db, session.user.email, activities);
		
		// Check for Overachiever (completed a week exceeding all day-off requirements)
		const overachieverWeeks = await checkOverachieverWeeks(db, session.user.email, activities);
		
		// Get user's invitee count for recruiter achievement
		const user = await db.collection('users').findOne({ email: session.user.email.toLowerCase() });
		const inviteeCount = user?.invitees?.length || 0;
		
		// Load and calculate achievements
		const earnedAchievements = await db.collection('achievements')
			.find({ userId: session.user.email })
			.toArray();
		
		// Count times earned for each achievement and get most recent earnedAt
		const earnedCountMap = new Map<string, number>();
		const earnedAtMap = new Map<string, Date>();
		const lastEarnedProgressMap = new Map<string, number>(); // Track progress when last earned
		
		for (const ach of earnedAchievements) {
			const count = (earnedCountMap.get(ach.achievementId) || 0) + 1;
			earnedCountMap.set(ach.achievementId, count);
			
			// Keep track of most recent earnedAt
			const existing = earnedAtMap.get(ach.achievementId);
			if (!existing || new Date(ach.earnedAt) > new Date(existing)) {
				earnedAtMap.set(ach.achievementId, ach.earnedAt);
				lastEarnedProgressMap.set(ach.achievementId, ach.progressAtEarn || 0);
			}
		}
		
		// Calculate achievement dates dynamically based on current streak
		// This ensures dates are always correct regardless of when achievements were stored
		const achievementDates: Record<string, { icon: string; name: string; count: number }[]> = {};
		const todayForAchievements = new Date();
		todayForAchievements.setHours(0, 0, 0, 0);
		
		// For streak achievements, calculate the actual dates they were earned
		for (const def of ACHIEVEMENT_DEFINITIONS) {
			if (def.type === 'streak') {
				const expectedEarns = Math.floor(streak / def.requirement);
				for (let i = 0; i < expectedEarns; i++) {
					const milestoneDay = (i + 1) * def.requirement;
					const daysAgo = streak - milestoneDay;
					const earnedDate = new Date(todayForAchievements);
					earnedDate.setDate(earnedDate.getDate() - daysAgo);
					const dateStr = earnedDate.toISOString().split('T')[0];
					
					if (!achievementDates[dateStr]) {
						achievementDates[dateStr] = [];
					}
					const existing = achievementDates[dateStr].find(a => a.name === def.name);
					if (existing) {
						existing.count++;
					} else {
						achievementDates[dateStr].push({ icon: def.icon, name: def.name, count: 1 });
					}
				}
			}
		}
		
		// For other achievement types, use stored dates from database
		for (const ach of earnedAchievements) {
			const def = ACHIEVEMENT_DEFINITIONS.find(d => d.id === ach.achievementId);
			if (def && def.type !== 'streak') {
				const dateStr = new Date(ach.earnedAt).toISOString().split('T')[0];
				if (!achievementDates[dateStr]) {
					achievementDates[dateStr] = [];
				}
				const existing = achievementDates[dateStr].find(a => a.name === def.name);
				if (existing) {
					existing.count++;
				} else {
					achievementDates[dateStr].push({ icon: def.icon, name: def.name, count: 1 });
				}
			}
		}
		
		const achievements: Achievement[] = ACHIEVEMENT_DEFINITIONS.map(def => {
			const timesEarned = earnedCountMap.get(def.id) || 0;
			const earned = timesEarned > 0;
			let progress = 0;
			let progressToNext = 0;
			let rawValue = 0; // The uncapped value for awarding checks
			
			if (def.type === 'streak') {
				rawValue = streak;
				progress = Math.min(streak, def.requirement);
				// Calculate progress towards the next achievement
				// e.g., if streak is 10 and requirement is 7, progressToNext = 10 % 7 = 3
				progressToNext = streak % def.requirement;
			} else if (def.type === 'overachiever') {
				rawValue = overachieverWeeks;
				progress = overachieverWeeks > 0 ? 1 : 0;
				// Overachiever resets each week, so progressToNext is same as progress if not yet earned this cycle
				progressToNext = overachieverWeeks % 1; // Always 0 since it's binary
			} else if (def.type === 'recruiter') {
				rawValue = inviteeCount;
				progress = Math.min(inviteeCount, def.requirement);
				progressToNext = inviteeCount % def.requirement;
			}
			
			return {
				...def,
				earned,
				earnedAt: earned ? earnedAtMap.get(def.id) : undefined,
				progress,
				progressToNext,
				timesEarned,
				_rawValue: rawValue // Internal use for awarding
			};
		}).filter(a => !a.hidden || a.earned); // Filter hidden achievements unless earned
		
		// Sync achievements in database - ensure database matches expected count
		for (const achievement of achievements) {
			const rawValue = (achievement as any)._rawValue || 0;
			
			// Calculate how many times this achievement SHOULD have been earned
			let expectedTimesEarned = 0;
			
			if (achievement.type === 'streak' || achievement.type === 'recruiter') {
				expectedTimesEarned = Math.floor(rawValue / achievement.requirement);
			} else if (achievement.type === 'overachiever') {
				expectedTimesEarned = rawValue;
			}
			
			const difference = expectedTimesEarned - achievement.timesEarned;
			
			if (difference !== 0) {
				// Delete all existing achievements for this type and recreate
				await db.collection('achievements').deleteMany({
					userId: session.user.email,
					achievementId: achievement.id
				});
				
				// Re-create all achievements with correct dates
				for (let i = 0; i < expectedTimesEarned; i++) {
					const achievementNumber = i + 1;
					const milestoneDay = achievementNumber * achievement.requirement;
					
					// Calculate the date when this milestone was actually reached
					let earnedDate: Date;
					if (achievement.type === 'streak') {
						const daysAgo = rawValue - milestoneDay;
						earnedDate = new Date(todayForAchievements);
						earnedDate.setDate(earnedDate.getDate() - daysAgo);
					} else {
						earnedDate = new Date();
					}
					
					await db.collection('achievements').insertOne({
						userId: session.user.email,
						achievementId: achievement.id,
						earnedAt: earnedDate,
						progressAtEarn: milestoneDay
					});
				}
				
				// Update the achievement object
				achievement.timesEarned = expectedTimesEarned;
				achievement.earned = expectedTimesEarned > 0;
				if (!achievement.earned) {
					achievement.earnedAt = undefined;
				}
			}
		}
		
		return {
			activities: activities.map(a => ({
				...a,
				_id: a._id.toString()
			})),
			entries: entries.map(e => ({
				...e,
				_id: e._id.toString()
			})),
			streak,
			achievements,
			achievementDates,
			settings: settings ? {
				defaultPublic: settings.defaultPublic ?? false,
				defaultPublicNotes: settings.defaultPublicNotes ?? false,
				defaultPublicActivities: settings.defaultPublicActivities ?? false,
				showCompletionOnly: settings.showCompletionOnly ?? false
			} : null
		};
	} catch (error) {
		console.error('Error loading data:', error);
		return {
			activities: [],
			entries: [],
			streak: 0,
			achievements: [],
			achievementDates: {},
			settings: null
		};
	}
};

// Check if user has completed any weeks exceeding their day-off limits
async function checkOverachieverWeeks(db: any, userId: string, activities: any[]): Promise<number> {
	if (activities.length === 0) return 0;
	
	// Check if any activity has days off allowed
	const hasFlexibleActivities = activities.some(a => (a.allowedDaysOff || 0) > 0);
	if (!hasFlexibleActivities) return 0;
	
	const entries = await db.collection('entries')
		.find({ userId })
		.sort({ date: -1 })
		.limit(56) // 8 weeks
		.toArray();
	
	let overachieverWeeks = 0;
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	
	// Check each complete week (Sunday to Saturday)
	for (let weekNum = 0; weekNum < 8; weekNum++) {
		let weekIsOverachieving = true;
		let hasAnyFlexibleActivity = false;
		
		for (const activity of activities) {
			const allowedDaysOff = activity.allowedDaysOff || 0;
			if (allowedDaysOff === 0) continue; // Skip strict activities
			
			hasAnyFlexibleActivity = true;
			const activityId = activity._id.toString();
			let daysCompleted = 0;
			
			// Count completions for this week
			for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
				const checkDate = new Date(today);
				checkDate.setDate(checkDate.getDate() - (weekNum * 7) - dayOfWeek);
				const dateStr = checkDate.toISOString().split('T')[0];
				
				const entry = entries.find((e: any) => e.date === dateStr);
				if (entry?.completedActivities?.includes(activityId)) {
					daysCompleted++;
				}
			}
			
			// Must complete MORE than required (7 - allowedDaysOff is minimum, we need > that)
			const minimumRequired = 7 - allowedDaysOff;
			if (daysCompleted <= minimumRequired) {
				weekIsOverachieving = false;
				break;
			}
		}
		
		if (weekIsOverachieving && hasAnyFlexibleActivity) {
			overachieverWeeks++;
		}
	}
	
	return overachieverWeeks;
}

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

async function calculateStreakWithDaysOff(db: any, userId: string, activities: any[]): Promise<number> {
	if (activities.length === 0) return 0;
	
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
	
	// Track if we've seen at least one entry (streak only starts from actual entries)
	let hasSeenEntry = false;
	
	for (let i = 0; i < 400; i++) {
		const checkDate = new Date(today);
		checkDate.setDate(checkDate.getDate() - i);
		const dateStr = checkDate.toISOString().split('T')[0];
		
		// Get only activities that were active on this date
		const activeActivities = getActiveActivitiesForDate(activities, dateStr);
		
		// If no activities were active on this date, skip it (don't count towards streak)
		// This handles dates before any activity was created
		if (activeActivities.length === 0) {
			// If we've already built up a streak and hit a day with no activities,
			// that means we've gone back before any activities existed - stop counting
			if (hasSeenEntry) {
				break;
			}
			continue;
		}
		
		// Calculate which week this day belongs to
		const weekNumber = Math.floor(i / 7);
		const weekKey = `week_${weekNumber}`;
		
		const entry = entries.find((e: any) => e.date === dateStr);
		
		// If no entry exists for this day, it can only count if:
		// 1. We haven't started counting yet (allow skipping today if empty)
		// 2. All active activities have days-off allowance remaining
		if (!entry) {
			// If we haven't seen any entries yet and this is today, skip to yesterday
			if (!hasSeenEntry && i === 0) {
				continue;
			}
			
			// If we haven't started the streak yet, keep looking
			if (!hasSeenEntry) {
				continue;
			}
			
			// We have an active streak - check if this empty day is a valid "day off"
			let canUseAsDayOff = true;
			
			for (const activity of activeActivities) {
				const activityId = activity._id.toString();
				const allowedDaysOff = activity.allowedDaysOff || 0;
				
				// If activity has no days off allowed, empty day breaks streak
				if (allowedDaysOff === 0) {
					canUseAsDayOff = false;
					break;
				}
				
				// Check weekly quota
				if (!weeklyDaysOff.has(weekKey)) {
					weeklyDaysOff.set(weekKey, new Map());
				}
				const weekTracking = weeklyDaysOff.get(weekKey)!;
				
				if (!weekTracking.has(activityId)) {
					weekTracking.set(activityId, 0);
				}
				
				const currentDaysOff = weekTracking.get(activityId)!;
				if (currentDaysOff >= allowedDaysOff) {
					canUseAsDayOff = false;
					break;
				}
				
				weekTracking.set(activityId, currentDaysOff + 1);
			}
			
			if (canUseAsDayOff) {
				streak++;
			} else {
				break; // Streak ends
			}
			continue;
		}
		
		// Entry exists - check if all active activities were completed (or within day-off quota)
		hasSeenEntry = true;
		const completedActivityIds = new Set(entry.completedActivities || []);
		
		let dayIsValid = true;
		
		for (const activity of activeActivities) {
			const activityId = activity._id.toString();
			const allowedDaysOff = activity.allowedDaysOff || 0;
			
			// Initialize weekly tracking
			if (!weeklyDaysOff.has(weekKey)) {
				weeklyDaysOff.set(weekKey, new Map());
			}
			const weekTracking = weeklyDaysOff.get(weekKey)!;
			
			if (!weekTracking.has(activityId)) {
				weekTracking.set(activityId, 0);
			}
			
			// Check if this activity was completed
			if (!completedActivityIds.has(activityId)) {
				const currentDaysOff = weekTracking.get(activityId)!;
				
				if (currentDaysOff >= allowedDaysOff) {
					// Exceeded allowed days off
					dayIsValid = false;
					break;
				}
				
				weekTracking.set(activityId, currentDaysOff + 1);
			}
		}
		
		if (dayIsValid) {
			streak++;
		} else {
			break; // Streak ends
		}
	}
	
	return streak;
}

