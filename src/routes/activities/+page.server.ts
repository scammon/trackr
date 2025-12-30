import type { PageServerLoad } from './$types';
import { connectToDatabase } from '$lib/db';

interface ActivityWithStats {
	_id: string;
	userId: string;
	name: string;
	color: string;
	icon: string;
	allowedDaysOff: number;
	startDate: string;
	isPublic: boolean;
	createdAt: Date;
	daysCompleted: number;
	longestStreak: number;
}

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

export const load: PageServerLoad = async (event) => {
	const session = await event.locals.auth?.();
	
	if (!session?.user?.email) {
		return {
			activities: [] as ActivityWithStats[],
			settings: null
		};
	}
	
	try {
		const db = await connectToDatabase();
		
		const activities = await db.collection('activities')
			.find({ userId: session.user.email })
			.sort({ createdAt: 1 })
			.toArray();
		
		// Get all entries to count completed days per activity
		const entries = await db.collection('entries')
			.find({ userId: session.user.email })
			.toArray();
		
		// Get user settings
		const settings = await db.collection('settings')
			.findOne({ userId: session.user.email });
		
		// Calculate stats for each activity
		const activitiesWithStats = activities.map(activity => {
			const activityId = activity._id.toString();
			const daysCompleted = entries.filter(entry => 
				entry.completedActivities?.includes(activityId)
			).length;
			const longestStreak = calculateLongestStreak(entries, activityId, activity.startDate);
			
			return {
				...activity,
				_id: activityId,
				daysCompleted,
				longestStreak
			};
		});
		
		return {
			activities: activitiesWithStats as ActivityWithStats[],
			settings: settings || { defaultActivityPublic: false }
		};
	} catch (error) {
		console.error('Error loading activities:', error);
		return {
			activities: [] as ActivityWithStats[],
			settings: null
		};
	}
};

