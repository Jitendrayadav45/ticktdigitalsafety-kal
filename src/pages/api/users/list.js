import dbConnect from '@/lib/db';
import User from '@/models/User';
import { verifyAuth } from '@/lib/auth';
import apiHandler from '@/lib/apiErrorHandler';

async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // Authenticate
    const user = await verifyAuth(req);
    if (!user) {
        throw new Error('Unauthorized');
    }

    await dbConnect();

    // Fetch all users with relevant fields
    const users = await User.find({}).select('username role lastActiveAt');

    return res.status(200).json({
        success: true,
        data: users,
    });
}

export default apiHandler(handler);
