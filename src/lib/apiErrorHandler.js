/**
 * Centralized API Error & Response Handler
 * Ensures consistent JSON responses and catches unhandled exceptions.
 */
export default function apiHandler(handler) {
    return async (req, res) => {
        try {
            await handler(req, res);
        } catch (error) {
            console.error('API Error:', error);

            // Handle specific error types if needed
            if (error.name === 'ValidationError') {
                return res.status(400).json({
                    success: false,
                    message: 'Validation failed',
                    error: error.message
                });
            }

            if (error.name === 'UnauthorizedError' || error.message === 'Unauthorized') {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required'
                });
            }

            // Global fallback for unhandled errors
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
            });
        }
    };
}
