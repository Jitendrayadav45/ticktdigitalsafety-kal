import dbConnect from '@/lib/db';
import User from '@/models/User';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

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

    try {
        // Clear existing users (optional - remove this if you want to keep old users)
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
    } catch (error) {
        console.error('Seeding Error:', error);
        return res.status(500).json({ message: 'Failed to seed users', error: error.message });
    }
}
