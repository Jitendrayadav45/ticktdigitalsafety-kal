import dbConnect from '@/lib/db';
import Ticket from '@/models/Ticket';
import User from '@/models/User'; // Required for population
import { verifyAuth } from '@/lib/auth';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // 1. Authenticate
    const user = verifyAuth(req);
    if (!user) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    await dbConnect();

    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        // 2. Fetch Tickets (Paginated)
        const totalTickets = await Ticket.countDocuments();
        const tickets = await Ticket.find({})
            .populate('assignee', 'username role')
            .populate('createdBy', 'username role')
            .sort({ createdAt: -1 }) // Newest first
            .skip(skip)
            .limit(limit);

        let combinedData = [...tickets];

        // 3. Fetch Pending Requests (Only on Page 1)
        // This ensures they are seen immediately but don't mess up the ticket pagination offset
        if (page === 1) {
            const requests = await import('@/models/Request').then(mod => mod.default.find({ status: 'pending' }).populate('requestedBy', 'username role').sort({ createdAt: -1 }));

            const formattedRequests = requests.map(req => ({
                _id: req._id,
                subject: req.subject,
                department: req.department,
                status: 'Pending Approval',
                priority: 'Medium',
                assignee: null,
                createdBy: req.requestedBy,
                createdAt: req.createdAt,
                isRequest: true
            }));

            // Prepend requests
            combinedData = [...formattedRequests, ...tickets];
        }

        return res.status(200).json({
            success: true,
            data: combinedData,
            pagination: {
                total: totalTickets, // Note: This doesn't include requests count, which is fine for now
                page,
                limit,
                totalPages: Math.ceil(totalTickets / limit)
            }
        });
    } catch (error) {
        console.error('Ticket List Error:', error);
        return res.status(500).json({ message: 'Server error fetching tickets' });
    }
}
