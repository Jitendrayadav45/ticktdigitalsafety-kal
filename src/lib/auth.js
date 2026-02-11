import jwt from 'jsonwebtoken';
import { parse } from 'cookie';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-dev-only';

export const verifyAuth = (req) => {
    try {
        const cookies = parse(req.headers.cookie || '');
        const token = cookies.ticketing_token;

        if (!token) return null;

        const decoded = jwt.verify(token, JWT_SECRET);
        return decoded; // { id, role, username, ... }
    } catch (err) {
        return null;
    }
};
