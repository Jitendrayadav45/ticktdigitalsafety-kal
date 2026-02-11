import dbConnect from '@/lib/db';
import Request from '@/models/Request';
import User from '@/models/User'; // Required for population
import { verifyAuth } from '@/lib/auth';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // 1. Authenticate
    const user = verifyAuth(req);
    if (!user) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    // 2. Admin Check
    if (user.role !== 'admin') {
        return res.status(403).json({ message: 'Forbidden: Admins only' });
    }

    await dbConnect();

    try {
        // 3. Fetch Pending Requests
        const requests = await Request.find({ status: 'pending' })
            .populate('requestedBy', 'username role') // Populate specific fields
            .sort({ createdAt: -1 }); // Newest first

        return res.status(200).json({
            success: true,
            data: requests,
        });
    } catch (error) {
        console.error('Request List Error:', error);
        return res.status(500).json({ message: 'Server error fetching requests' });
    }
}
