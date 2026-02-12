
import { serialize } from 'cookie';

export default function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // Clear the cookie by setting it with an expired date
    res.setHeader('Set-Cookie', serialize('ticketing_token', '', {
        maxAge: -1,
        path: '/',
    }));

    res.status(200).json({ success: true, message: 'Logged out successfully' });
}
