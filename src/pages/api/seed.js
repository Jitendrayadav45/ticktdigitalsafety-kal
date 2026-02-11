import dbConnect from '@/lib/db';
import User from '@/models/User';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    await dbConnect();

    try {
        // Check if users exist
        const userCount = await User.countDocuments();
        if (userCount > 0) {
            return res.status(200).json({ message: 'Database already seeded' });
        }

        // Create Admin
        await User.create({
            username: 'admin',
            password: 'password123',
            role: 'admin',
        });

        // Create User
        await User.create({
            username: 'user',
            password: 'password123',
            role: 'user',
        });

        return res.status(201).json({ message: 'Database seeded successfully' });
    } catch (error) {
        console.error('Seeding Error:', error);
        return res.status(500).json({ message: 'Server error seeding database' });
    }
}
