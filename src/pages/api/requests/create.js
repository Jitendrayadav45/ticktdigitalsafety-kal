import dbConnect from '@/lib/db';
import Request from '@/models/Request';
import { verifyAuth } from '@/lib/auth';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // 1. Authenticate
    const user = verifyAuth(req);
    if (!user) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    // 2. Validate Input
    const { subject, department, description } = req.body;
    if (!subject || !department || !description) {
        return res.status(400).json({ message: 'Missing required fields' });
    }

    await dbConnect();

    try {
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
    } catch (error) {
        console.error('Request Create Error:', error);
        return res.status(500).json({ message: 'Server error creating request' });
    }
}
