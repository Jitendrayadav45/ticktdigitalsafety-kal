import mongoose from 'mongoose';

const RequestSchema = new mongoose.Schema({
    subject: {
        type: String,
        required: [true, 'Please provide a subject'],
        trim: true,
        maxlength: [100, 'Subject cannot be more than 100 characters'],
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
    requestedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
    },
    rejectionReason: {
        type: String,
        maxlength: [500, 'Rejection reason cannot be more than 500 characters'],
    },
}, {
    timestamps: true,
});

export default mongoose.models.Request || mongoose.model('Request', RequestSchema);
