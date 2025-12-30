import type { ObjectId } from 'mongodb';

declare global {
	namespace App {
		interface Locals {
			session: import('@auth/sveltekit').Session | null;
		}
	}

	interface Activity {
		_id?: ObjectId;
		userId: string;
		name: string;
		color: string;
		icon: string;
		createdAt: Date;
	}

	interface DayEntry {
		_id?: ObjectId;
		userId: string;
		date: string; // YYYY-MM-DD format
		completedActivities: string[]; // Array of activity IDs
		notes: string;
		isPublic: boolean;
		publicNotes: boolean;
		publicActivities: boolean;
		updatedAt: Date;
	}

	interface User {
		_id?: ObjectId;
		email: string;
		name: string;
		image?: string;
		createdAt: Date;
	}
}

export {};

