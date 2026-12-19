export interface ApiEndpoint {
  method: string;
  path: string;
}

export const API_ENDPOINTS: {
  listOrders: ApiEndpoint;
  confirmDelivery: ApiEndpoint;
  raiseClaim: ApiEndpoint;
  cancelOrder: ApiEndpoint;
  listCustomRequests: ApiEndpoint;
  createCustomRequest: ApiEndpoint;
  listQuotesForRequest: ApiEndpoint | null;
  acceptQuote: ApiEndpoint;
} = {
  "listOrders": {
    "method": "GET",
    "path": "/api/orders"
  },
  "confirmDelivery": {
    "method": "POST",
    "path": "/api/orders/:id/confirm-delivery"
  },
  "raiseClaim": {
    "method": "POST",
    "path": "/api/orders/:id/return-request"
  },
  "cancelOrder": {
    "method": "PATCH",
    "path": "/api/orders/:id/cancel"
  },
  "listCustomRequests": {
    "method": "GET",
    "path": "/api/custom-requests"
  },
  "createCustomRequest": {
    "method": "POST",
    "path": "/api/custom-requests"
  },
  "listQuotesForRequest": {
    "method": "GET",
    "path": "/api/custom-requests/:id/quotes"
  },
  "acceptQuote": {
    "method": "POST",
    "path": "/api/orders/accept-quote"
  }
};
