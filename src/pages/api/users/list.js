import dbConnect from '@/lib/db';
import User from '@/models/User';
import { verifyAuth } from '@/lib/auth';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // Authenticate
    const user = verifyAuth(req);
    if (!user) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    await dbConnect();

    try {
        // Fetch all users with relevant fields
        const users = await User.find({}).select('username role lastActiveAt');

        return res.status(200).json({
            success: true,
            data: users,
        });

    } catch (error) {
        console.error('Fetch Users Error:', error);
        return res.status(500).json({ message: 'Server error fetching users' });
    }
}
