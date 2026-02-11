import dbConnect from '@/lib/db';
import Request from '@/models/Request';
import Ticket from '@/models/Ticket';
import { verifyAuth } from '@/lib/auth';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ message: 'Method not allowed' });
    }

    // 1. Authenticate & Admin Check
    const user = verifyAuth(req);
    if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: 'Forbidden: Admins only' });
    }

    const { requestId } = req.body;
    if (!requestId) {
        return res.status(400).json({ message: 'Missing Request ID' });
    }

    await dbConnect();

    /* 
     * TRANSACTION LOGIC (Simulated for safety/compatibility)
     * 1. Check Request
     * 2. Start Session (if available) or Sequential
     * 
     * NOTE: For this solution, we use sequential with manual rollback on error
     * because we cannot guarantee a Replica Set is running in this environment.
     */

    try {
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
            department: request.department,
            status: 'new',
            priority: 'Medium', // Default, admin can change later
            assignee: user.id, // Auto-assign to approving admin as a starting point
            createdBy: user.id,
            createdFromRequest: request._id,
            createdFromRequest: request._id,
        };

        // SLA Logic
        const now = new Date();
        // Priority defaults to 'Medium' if not set, but let's be explicit
        // Critical: 2h, High: 8h, Medium: 24h, Low: 72h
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

    } catch (error) {
        console.error('Request Approval Error:', error);
        return res.status(500).json({ message: 'Server error processing approval' });
    }
}
