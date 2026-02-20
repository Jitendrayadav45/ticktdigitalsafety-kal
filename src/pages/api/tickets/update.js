import dbConnect from '@/lib/db';
import Ticket from '@/models/Ticket';
import { verifyAuth } from '@/lib/auth';
import apiHandler from '@/lib/apiErrorHandler';

async function handler(req, res) {
    if (req.method !== 'PATCH') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // 1. Authenticate
    const user = await verifyAuth(req);
    if (!user) {
        throw new Error('Unauthorized');
    }

    const { ticketId, status, priority } = req.body;

    if (!ticketId) {
        return res.status(400).json({ message: 'Missing Ticket ID' });
    }

    await dbConnect();

    const ticket = await Ticket.findById(ticketId).populate('assignee', 'username role');
    if (!ticket) {
        return res.status(404).json({ message: 'Ticket not found' });
    }

    // --- Authorization: Only admin OR assigned user can change status ---
    if (status) {
        const isAdmin = user.role === 'admin';
        const assigneeUsername = ticket.assignee?.username;
        const isAssignee = assigneeUsername && user.username === assigneeUsername;

        if (!isAdmin && !isAssignee) {
            return res.status(403).json({ message: 'Forbidden: Only the assigned agent or an admin can update this ticket.' });
        }
    }

    // Logic to update fields
    if (status) {
        ticket.status = status;

        // Handle Resolution Time
        if (status === 'done') {
            ticket.resolvedAt = new Date();
        } else {
            ticket.resolvedAt = null;
        }
    }

    if (priority) {
        ticket.priority = priority;
    }

    await ticket.save();

    return res.status(200).json({
        success: true,
        message: 'Ticket updated',
        data: ticket
    });
}

export default apiHandler(handler);
