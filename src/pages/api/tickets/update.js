import dbConnect from '@/lib/db';
import Ticket from '@/models/Ticket';
import { verifyAuth } from '@/lib/auth';

export default async function handler(req, res) {
    if (req.method !== 'PATCH') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // 1. Authenticate
    const user = verifyAuth(req);
    if (!user) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    const { ticketId, status, priority } = req.body;

    if (!ticketId) {
        return res.status(400).json({ message: 'Missing Ticket ID' });
    }

    await dbConnect();

    try {
        const ticket = await Ticket.findById(ticketId);
        if (!ticket) {
            return res.status(404).json({ message: 'Ticket not found' });
        }

        // Logic to update fields
        if (status) {
            ticket.status = status;

            // Handle Resolution Time
            if (status === 'done') {
                ticket.resolvedAt = new Date();
            } else {
                // If moving back from done, maybe clear it? 
                // Let's keep it simple: if not done, resolvedAt is null
                ticket.resolvedAt = null;
            }
        }

        if (priority) {
            ticket.priority = priority;
            // Note: Changing priority might affect SLA, but for now strictly 
            // recalculating SLA on update is complex. Let's assume SLA is fixed at creation.
        }

        await ticket.save();

        return res.status(200).json({
            success: true,
            message: 'Ticket updated',
            data: ticket
        });

    } catch (error) {
        console.error('Ticket Update Error:', error);
        return res.status(500).json({ message: 'Server error updating ticket' });
    }
}
