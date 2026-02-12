import dbConnect from '@/lib/db';
import Request from '@/models/Request';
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
    console.log(`[API] Creating request for user: ${user.username} (Role: ${user.role})`);

    // 2. Validate Input
    const { subject, department, description } = req.body;
    if (!subject || !department || !description) {
        return res.status(400).json({ message: 'Missing required fields' });
    }

    await dbConnect();

    // 3. Create Request
    const newRequest = await Request.create({
        subject,
        department,
        description,
        requestedBy: user.id, // From JWT
        status: 'pending', // Default
    });

    return res.status(201).json({
        success: true,
        data: newRequest,
    });
}

export default apiHandler(handler);
