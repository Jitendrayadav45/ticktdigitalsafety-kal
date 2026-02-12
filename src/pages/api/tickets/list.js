import dbConnect from '@/lib/db';
import Ticket from '@/models/Ticket';
import User from '@/models/User'; // Required for population
import { verifyAuth } from '@/lib/auth';
import apiHandler from '@/lib/apiErrorHandler';

async function handler(req, res) {
    if (req.method !== 'GET') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // 1. Authenticate
    const user = await verifyAuth(req);
    if (!user) {
        throw new Error('Unauthorized');
    }

    await dbConnect();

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
    if (page === 1) {
        const Request = (await import('@/models/Request')).default;
        const requests = await Request.find({ status: 'pending' })
            .populate('requestedBy', 'username role')
            .sort({ createdAt: -1 });

        const formattedRequests = requests.map(req => ({
            _id: req._id,
            subject: req.subject,
            department: req.department,
            status: 'Pending Approval',
            priority: 'Medium',
            assignee: null,
            createdBy: req.requestedBy,
            createdAt: req.createdAt,
            description: req.description,
            isRequest: true
        }));

        // Prepend requests
        combinedData = [...formattedRequests, ...tickets];
    }

    return res.status(200).json({
        success: true,
        data: combinedData,
        pagination: {
            total: totalTickets,
            page,
            limit,
            totalPages: Math.ceil(totalTickets / limit)
        }
    });
}

export default apiHandler(handler);
