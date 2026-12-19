export interface WorkspaceEndpoint {
  method: string;
  path: string;
}

export const WORKSPACE_ENDPOINTS: {
  listProducts: WorkspaceEndpoint;
  createProduct: WorkspaceEndpoint;
  updateProduct: WorkspaceEndpoint;
  deleteProduct: WorkspaceEndpoint;
  listAllOrders: WorkspaceEndpoint;
  acceptExpressOrder: WorkspaceEndpoint;
  uploadPackingProof: WorkspaceEndpoint;
  updateOrderStatus: WorkspaceEndpoint;
  uploadFile: WorkspaceEndpoint | null;
  listCustomRequests: WorkspaceEndpoint;
  submitQuote: WorkspaceEndpoint;
  listReturns: WorkspaceEndpoint | null;
  resolveReturn: WorkspaceEndpoint;
  adminReleaseEscrow: WorkspaceEndpoint;
  listSellers: WorkspaceEndpoint | null;
  verifySeller: WorkspaceEndpoint | null;
  listCoupons: WorkspaceEndpoint | null;
  createCoupon: WorkspaceEndpoint | null;
  toggleCoupon: WorkspaceEndpoint | null;
} = {
  "listProducts": {
    "method": "GET",
    "path": "/api/products"
  },
  "createProduct": {
    "method": "POST",
    "path": "/api/products"
  },
  "updateProduct": {
    "method": "PATCH",
    "path": "/api/products/:id"
  },
  "deleteProduct": {
    "method": "DELETE",
    "path": "/api/products/:id"
  },
  "listAllOrders": {
    "method": "GET",
    "path": "/api/orders"
  },
  "acceptExpressOrder": {
    "method": "PATCH",
    "path": "/api/orders/:id/status"
  },
  "uploadPackingProof": {
    "method": "PATCH",
    "path": "/api/orders/:id/status"
  },
  "updateOrderStatus": {
    "method": "PATCH",
    "path": "/api/orders/:id/status"
  },
  "uploadFile": {
    "method": "POST",
    "path": "/api/upload"
  },
  "listCustomRequests": {
    "method": "GET",
    "path": "/api/custom-requests"
  },
  "submitQuote": {
    "method": "POST",
    "path": "/api/quotes"
  },
  "listReturns": {
    "method": "GET",
    "path": "/api/admin/disputes"
  },
  "resolveReturn": {
    "method": "POST",
    "path": "/api/admin/disputes/:id/resolve"
  },
  "adminReleaseEscrow": {
    "method": "POST",
    "path": "/api/orders/:id/confirm-delivery"
  },
  "listSellers": {
    "method": "GET",
    "path": "/api/artisans"
  },
  "verifySeller": null,
  "listCoupons": {
    "method": "GET",
    "path": "/api/coupons"
  },
  "createCoupon": {
    "method": "POST",
    "path": "/api/coupons"
  },
  "toggleCoupon": {
    "method": "PATCH",
    "path": "/api/coupons/:id"
  }
};
