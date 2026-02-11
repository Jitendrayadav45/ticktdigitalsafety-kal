import mongoose from 'mongoose';

const TicketSchema = new mongoose.Schema({
    subject: {
        type: String,
        required: [true, 'Please provide a subject'],
        trim: true,
    },
    department: {
        type: String,
        required: [true, 'Please provide a department'],
        enum: ['IT', 'Operations', 'Social Media', 'HR'],
    },
    description: {
        type: String,
        required: [true, 'Please provide a description'],
    },
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Critical'],
        default: 'Medium',
    },
    status: {
        type: String,
        enum: ['new', 'in_progress', 'blocked', 'done'],
        default: 'new',
    },
    slaDueAt: {
        type: Date,
    },
    resolvedAt: {
        type: Date,
    },
    assignee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    createdFromRequest: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Request',
        required: true,
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
}, {
    timestamps: true,
});

export default mongoose.models.Ticket || mongoose.model('Ticket', TicketSchema);
