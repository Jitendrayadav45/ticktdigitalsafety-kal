import dbConnect from '@/lib/db';
import Request from '@/models/Request';
import Ticket from '@/models/Ticket';
import { verifyAuth } from '@/lib/auth';
import apiHandler from '@/lib/apiErrorHandler';

async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // 1. Authenticate & Admin Check
    const user = await verifyAuth(req);
    if (!user) {
        throw new Error('Unauthorized');
    }
    if (user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Forbidden: Admins only' });
    }

    const { requestId, assignee, priority, department } = req.body;
    if (!requestId) {
        return res.status(400).json({ message: 'Missing Request ID' });
    }

    await dbConnect();

    // 2. Fetch Request
    const request = await Request.findById(requestId);
    if (!request) {
        return res.status(404).json({ message: 'Request not found' });
    }

    if (request.status !== 'pending') {
        return res.status(400).json({ message: `Request is already ${request.status}` });
    }

    // 3. Create Ticket Object (In Memory)
    const ticketData = {
        subject: request.subject,
        description: request.description,
        department: department || request.department, // Use provided or fallback to request's
        status: 'new',
        priority: priority || 'Medium', // Use provided or fallback
        assignee: assignee || user.id, // Use provided or fallback to admin
        createdBy: user.id,
        createdFromRequest: request._id,
    };

    // SLA Logic
    const now = new Date();
    let slaHours = 24;
    if (ticketData.priority === 'Critical') slaHours = 2;
    if (ticketData.priority === 'High') slaHours = 8;
    if (ticketData.priority === 'Low') slaHours = 72;

    ticketData.slaDueAt = new Date(now.getTime() + slaHours * 60 * 60 * 1000);

    // 4. Perform Updates (Sequential)
    // Step A: Update Request
    request.status = 'approved';
    await request.save();

    // Step B: Create Ticket
    try {
        const newTicket = await Ticket.create(ticketData);

        return res.status(200).json({
            success: true,
            message: 'Request approved and Ticket created',
            ticket: newTicket,
        });

    } catch (ticketError) {
        // ROLLBACK Step A
        request.status = 'pending';
        await request.save();
        throw ticketError; // Re-throw to catch block
    }
}

export default apiHandler(handler);
