import jwt from 'jsonwebtoken';
import { parse } from 'cookie';
import dbConnect from './db';
import User from '@/models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-dev-only';

export const verifyAuth = async (req) => {
    try {
        const cookies = parse(req.headers.cookie || '');
        const token = cookies.ticketing_token;

        if (!token) return null;

        // Mock Auth Check (Frontend Only Mode)
        if (token.startsWith('mock_user:')) {
            const username = token.split('mock_user:')[1];
            await dbConnect();
            const user = await User.findOne({ username }).select('username role _id');
            if (user) {
                return {
                    id: user._id.toString(),
                    username: user.username,
                    role: user.role
                };
            }
            return null;
        }

        // Legacy JWT Check
        const decoded = jwt.verify(token, JWT_SECRET);
        return decoded; // { id, role, username, ... }
    } catch (err) {
        return null; // Return null on any error (invalid token, db error, etc)
    }
};
