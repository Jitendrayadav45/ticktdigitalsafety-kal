import jwt from 'jsonwebtoken';
import { parse } from 'cookie';
import dbConnect from './db';
import User from '@/models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-dev-only';

const MOCK_USERS = [
    { username: 'jit@admin', role: 'admin' },
    { username: 'jit@digitalsafety.no', role: 'user' },
    { username: 'bee@digitalsafety.no', role: 'user' },
    { username: 'kal@digitalsafety.no', role: 'admin' },
    { username: 'swapnil@digitalsafety.no', role: 'admin' },
    { username: 'ole@digitalsafety.no', role: 'user' },
    { username: 'teddy@digitalsafety.no', role: 'user' },
    { username: 'terje@digitalsafety.no', role: 'user' },
];

export const verifyAuth = async (req) => {
    try {
        const cookies = parse(req.headers.cookie || '');
        const token = cookies.ticketing_token;

        if (!token) return null;

        // Mock Auth Check (Frontend Only Mode)
        if (token.startsWith('mock_user:')) {
            const username = token.split('mock_user:')[1];
            await dbConnect();

            // 1. Try to find existing user
            let user = await User.findOne({ username }).select('username role _id');

            // 2. Auto-Provisioning: If user missing in Prod DB but is a valid Mock User, create them on the fly
            if (!user) {
                const mockUser = MOCK_USERS.find(u => u.username === username);
                if (mockUser) {
                    console.log(`[Auto-Provisioning] Creating missing user: ${username}`);
                    // Create with a default password or empty, since we don't check it in backend anymore
                    user = await User.create({
                        username,
                        role: mockUser.role,
                        password: 'auto-generated-placeholder'
                    });
                }
            }

            if (user) {
                // FORCE SYNC ROLE: Ensure DB matches the hardcoded config
                // This fixes the issue where existing Vercel users have 'user' role even if we changed code to 'admin'
                const mockUser = MOCK_USERS.find(u => u.username.toLowerCase() === username.toLowerCase());

                if (mockUser && user.role !== mockUser.role) {
                    console.log(`[Auth] Updating role for ${username}: ${user.role} -> ${mockUser.role}`);
                    user.role = mockUser.role;
                    await user.save();
                }

                return {
                    id: user._id.toString(),
                    username: user.username,
                    role: mockUser ? mockUser.role : user.role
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
