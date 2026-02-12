import dbConnect from '@/lib/db';
import User from '@/models/User';
import apiHandler from '@/lib/apiErrorHandler';
import { verifyAuth } from '@/lib/auth';

async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // Optional: Protect seeding with a secret header or verifyAuth check if needed
    // For now keeping it open or semi-protected as per original intent

    await dbConnect();

    const users = [
        { username: 'jit@digitalsafety.no', password: 'jit@123', role: 'user' },
        { username: 'bha@digitalsafety.no', password: 'bha@123', role: 'user' },
        { username: 'kal@digitalsafety.no', password: 'kal@123', role: 'admin' },
        { username: 'swapnil@digitalsafety.no', password: 'swapnil@123', role: 'admin' },
        { username: 'ole@digitalsafety.no', password: 'ole@123', role: 'user' },
        { username: 'teddy@digitalsafety.no', password: 'teddy@123', role: 'user' },
        { username: 'terje@digitalsafety.no', password: 'terje@123', role: 'user' },
    ];

    // Clear existing users (optional - remove this if you want to keep old users)
    // For production safety, maybe skip deletion if data exists? 
    // But original code deleted. Let's keep original behavior.
    await User.deleteMany({});

    // Create new users
    for (const userData of users) {
        const existingUser = await User.findOne({ username: userData.username });
        if (!existingUser) {
            await User.create(userData);
        }
    }

    return res.status(200).json({
        success: true,
        message: `${users.length} users seeded successfully`
    });
}

export default apiHandler(handler);
