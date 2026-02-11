import dbConnect from '@/lib/db';
import User from '@/models/User';
import jwt from 'jsonwebtoken';
import { serialize } from 'cookie';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-dev-only';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: 'Missing credentials' });
    }

    try {
        await dbConnect();
    } catch (dbError) {
        console.error("Database Connection Failed:", dbError);
        return res.status(500).json({
            message: 'Database connection failed',
            error: process.env.NODE_ENV === 'development' ? dbError.message : undefined
        });
    }

    try {
        // 1. Find user (select password explicitly)
        const user = await User.findOne({ username }).select('+password');

        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // 2. Check password
        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Update lastActiveAt
        try {
            user.lastActiveAt = new Date();
            await user.save();
        } catch (saveError) {
            console.error("User Save Error:", saveError);
            // Don't block login if just updating stats fails
        }

        // 3. Generate JWT
        const token = jwt.sign(
            { id: user._id, role: user.role, username: user.username },
            JWT_SECRET,
            { expiresIn: '30d' }
        );

        // 4. Set Cookie
        const serialized = serialize('ticketing_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 30 * 24 * 60 * 60, // 30 days
            path: '/',
        });

        res.setHeader('Set-Cookie', serialized);

        // 5. Return success (no password)
        return res.status(200).json({
            success: true,
            user: {
                id: user._id,
                username: user.username,
                role: user.role,
            },
        });
    } catch (error) {
        console.error("Auth Logic Error:", error);
        return res.status(500).json({
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
}
