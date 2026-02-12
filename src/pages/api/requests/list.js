import dbConnect from '@/lib/db';
import Request from '@/models/Request';
import User from '@/models/User'; // Required for population
import { verifyAuth } from '@/lib/auth';
import apiHandler from '@/lib/apiErrorHandler';

async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // 1. Authenticate
    const user = await verifyAuth(req);
    if (!user) {
        throw new Error('Unauthorized');
    }

    // 2. Admin Check
    if (user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: `Forbidden: Admins only. You are: ${user.username} (${user.role})`
        });
    }

    await dbConnect();

    // 3. Fetch Pending Requests
    const requests = await Request.find({ status: 'pending' })
        .populate('requestedBy', 'username role') // Populate specific fields
        .sort({ createdAt: -1 }); // Newest first

    return res.status(200).json({
        success: true,
        data: requests,
    });
}

export default apiHandler(handler);
