import { MongoClient, Db } from 'mongodb';
import { env } from '$env/dynamic/private';

let client: MongoClient;
let db: Db;

export async function connectToDatabase(): Promise<Db> {
	if (db) return db;

	const uri = env.MONGODB_URI || 'mongodb://localhost:27017/activitytracker';

	try {
		client = new MongoClient(uri);
		await client.connect();
		db = client.db();
		console.log('Connected to MongoDB');
		return db;
	} catch (error) {
		console.error('Failed to connect to MongoDB:', error);
		throw error;
	}
}

export async function getCollection<T extends Document>(name: string) {
	const database = await connectToDatabase();
	return database.collection<T>(name);
}

