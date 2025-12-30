import type { PageServerLoad } from './$types';
import { connectToDatabase } from '$lib/db';

// Calculate the longest streak for a specific activity
function calculateLongestStreak(entries: any[], activityId: string, startDate?: string | Date): number {
	// Convert startDate to comparable format
	let startDateStr: string | null = null;
	if (startDate) {
		if (startDate instanceof Date) {
			startDateStr = startDate.toISOString().split('T')[0];
		} else {
			startDateStr = startDate;
		}
	}
	
	// Get dates where this activity was completed
	const completedDates = entries
		.filter(entry => entry.completedActivities?.includes(activityId))
		.map(entry => entry.date)
		.filter(date => !startDateStr || date >= startDateStr)
		.sort();
	
	if (completedDates.length === 0) return 0;
	
	let longestStreak = 1;
	let currentStreak = 1;
	
	for (let i = 1; i < completedDates.length; i++) {
		const prevDate = new Date(completedDates[i - 1] + 'T00:00:00');
		const currDate = new Date(completedDates[i] + 'T00:00:00');
		
		// Calculate days difference
		const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
		
		if (diffDays === 1) {
			// Consecutive day
			currentStreak++;
			longestStreak = Math.max(longestStreak, currentStreak);
		} else {
			// Streak broken
			currentStreak = 1;
		}
	}
	
	return longestStreak;
}

const ACHIEVEMENT_DEFINITIONS: Record<string, { name: string; description: string; icon: string; requirement: number }> = {
	'streak_7': { name: 'Week Warrior', description: '7-day streak', icon: '🔥', requirement: 7 },
	'streak_30': { name: 'Monthly Master', description: '30-day streak', icon: '🏆', requirement: 30 },
	'streak_365': { name: 'Year of Dedication', description: '365-day streak', icon: '👑', requirement: 365 },
	'overachiever': { name: 'Overachiever', description: 'Exceeded all day-off limits', icon: '⭐', requirement: 1 },
	'recruiter': { name: 'Recruiter', description: 'Invited 5 friends', icon: '🎖️', requirement: 5 }
};

export const load: PageServerLoad = async (event) => {
	const session = await event.locals.auth?.();
	const profileUserId = decodeURIComponent(event.params.userId);
	
	if (!session?.user?.email) {
		return {
			error: 'Please sign in to view profiles',
			profile: null
		};
	}
	
	try {
		const db = await connectToDatabase();
		
		// Get the profile user
		const profileUser = await db.collection('users').findOne({ email: profileUserId });
		
		if (!profileUser) {
			return {
				error: 'User not found',
				profile: null
			};
		}
		
		// Get user's settings to check showCompletionOnly
		const userSettings = await db.collection('settings').findOne({ userId: profileUserId });
		const showCompletionOnly = userSettings?.showCompletionOnly ?? false;
		
		// Get user's activities (for completion percentage calculation)
		const activities = await db.collection('activities')
			.find({ userId: profileUserId })
			.toArray();
		
		// Get PUBLIC activities (activities that user has made public)
		const publicActivitiesIds = new Set(
			activities.filter((a: any) => a.isPublic).map((a: any) => a._id.toString())
		);
		
		// Get ALL entries (we'll filter to show only public activity data)
		const allUserEntries = await db.collection('entries')
			.find({ userId: profileUserId })
			.sort({ date: -1 })
			.toArray();
		
		// Transform entries for display - show data for public activities only
		const entries = allUserEntries
			.map(entry => {
				// Filter completed activities to only show public ones
				const completedPublicActivities = (entry.completedActivities || [])
					.filter((actId: string) => publicActivitiesIds.has(actId));
				
				// If no public activities were completed on this day, skip it
				if (completedPublicActivities.length === 0 && !entry.isPublic) {
					return null;
				}
				
				// Count public activities for completion percentage
				const totalPublicActivities = publicActivitiesIds.size;
				const completionPercentage = totalPublicActivities > 0 
					? Math.round((completedPublicActivities.length / totalPublicActivities) * 100) 
					: 0;
				
				// Build display activities from public activities only
				let displayActivities: any[] = [];
				if (!showCompletionOnly && completedPublicActivities.length > 0) {
					displayActivities = completedPublicActivities
						.map((actId: string) => activities.find(a => a._id.toString() === actId))
						.filter(Boolean)
						.map((a: any) => ({
							name: a.name,
							icon: a.icon,
							color: a.color
						}));
				}
				
				// Only show notes if entry is marked public AND user allows public notes
				const showNotes = entry.isPublic && entry.publicNotes && !showCompletionOnly;
				
				return {
					_id: entry._id.toString(),
					date: entry.date,
					completedActivities: completedPublicActivities,
					notes: showNotes ? entry.notes : null,
					publicNotes: showNotes,
					publicActivities: completedPublicActivities.length > 0,
					showCompletionOnly,
					completionPercentage,
					completedCount: completedPublicActivities.length,
					totalActivities: totalPublicActivities,
					displayActivities
				};
			})
			.filter(Boolean);
		
		// Get user's achievements
		const userAchievements = await db.collection('achievements')
			.find({ userId: profileUserId })
			.toArray();
		
		// Count achievements by type
		const achievementCounts = new Map<string, number>();
		for (const ach of userAchievements) {
			const count = achievementCounts.get(ach.achievementId) || 0;
			achievementCounts.set(ach.achievementId, count + 1);
		}
		
		const achievements = Object.entries(ACHIEVEMENT_DEFINITIONS).map(([id, def]) => ({
			id,
			...def,
			earned: achievementCounts.has(id),
			timesEarned: achievementCounts.get(id) || 0
		}));
		
		// Calculate current streak based on public activities completion
		// A day counts if 100% of active public activities are completed
		let streak = 0;
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		
		// Get public activities for filtering
		const publicActivitiesArray = activities.filter((a: any) => a.isPublic);
		
		for (let i = 0; i < 365; i++) {
			const checkDate = new Date(today);
			checkDate.setDate(checkDate.getDate() - i);
			const dateStr = checkDate.toISOString().split('T')[0];
			
			// Get only public activities that were active on this date
			const activePublicActivities = publicActivitiesArray.filter((activity: any) => {
				if (!activity.startDate) return true;
				const startDate = activity.startDate instanceof Date 
					? activity.startDate 
					: new Date(activity.startDate + 'T00:00:00');
				startDate.setHours(0, 0, 0, 0);
				return checkDate >= startDate;
			});
			
			// If no public activities were active on this date, stop counting
			// This means we've gone back before any public activities existed
			if (activePublicActivities.length === 0) {
				if (streak > 0) break;
				continue;
			}
			
			const entry = allUserEntries.find((e: any) => e.date === dateStr);
			
			// Check if ALL active public activities were completed
			if (entry && entry.completedActivities) {
				const completedSet = new Set(entry.completedActivities);
				const allCompleted = activePublicActivities.every(
					(activity: any) => completedSet.has(activity._id.toString())
				);
				
				if (allCompleted) {
					streak++;
				} else if (i > 0) {
					break;
				}
			} else if (i > 0) {
				break;
			}
		}
		
		// Get user image (check for emoji avatar first)
		const userImage = profileUser.avatarEmoji 
			? `emoji:${profileUser.avatarEmoji}` 
			: (profileUser.image || null);
		
		// Get public activities with days completed and longest streak
		const publicActivitiesList = activities
			.filter((a: any) => a.isPublic)
			.map((activity: any) => {
				const activityId = activity._id.toString();
				const daysCompleted = allUserEntries.filter((entry: any) => 
					entry.completedActivities?.includes(activityId)
				).length;
				const longestStreak = calculateLongestStreak(allUserEntries, activityId, activity.startDate);
				
				return {
					_id: activityId,
					name: activity.name,
					icon: activity.icon,
					color: activity.color,
					startDate: activity.startDate,
					daysCompleted,
					longestStreak
				};
			});
		
		return {
			error: null,
			profile: {
				userId: profileUserId,
				name: profileUser.name || 'Anonymous',
				image: userImage,
				createdAt: profileUser.createdAt,
				entries,
				achievements,
				streak,
				totalActivities: activities.length,
				publicActivities: publicActivitiesList,
				isOwnProfile: session.user.email === profileUserId
			}
		};
	} catch (error) {
		console.error('Error loading profile:', error);
		return {
			error: 'Failed to load profile',
			profile: null
		};
	}
};

