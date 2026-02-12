import dbConnect from '@/lib/db';
import User from '@/models/User';
import { verifyAuth } from '@/lib/auth';
import apiHandler from '@/lib/apiErrorHandler';

async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // 1. Authenticate
    const user = await verifyAuth(req);
    if (!user) {
        throw new Error('Unauthorized');
    }

    await dbConnect();

    // 2. Update Last Active
    await User.findByIdAndUpdate(user.id, { lastActiveAt: new Date() });

    return res.status(200).json({ success: true });
}

export default apiHandler(handler);
