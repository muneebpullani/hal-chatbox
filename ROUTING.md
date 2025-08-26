# Hal Chatbox Routing

This document explains how the chatbox is mounted on different routes with tenant isolation.

## Routes

### Home Page
- **URL**: `/`
- **Component**: `HomePage`
- **Description**: Landing page with links to different tenant chatboxes

### Chatbox Routes
- **URL**: `/{tenantId}/chatbox`
- **Component**: `ChatboxPage`
- **Description**: Chatbox interface for a specific tenant

### 404 Page
- **URL**: `*` (any unmatched route)
- **Component**: Error page
- **Description**: Shows when route doesn't exist

## Examples

### Valid Routes
- `/tenant1/chatbox` - Chatbox for tenant1
- `/tenant2/chatbox` - Chatbox for tenant2
- `/default/chatbox` - Chatbox for default tenant
- `/acme-corp/chatbox` - Chatbox for acme-corp tenant

### Invalid Routes
- `/chatbox` - Missing tenant ID
- `/tenant1/` - Missing chatbox path
- `/invalid/path` - Not a chatbox route

## Tenant Isolation

Each tenant gets their own isolated chatbox instance:

1. **URL-based isolation**: Each tenant has a unique URL
2. **Component-level isolation**: `tenantId` is passed down to all components
3. **Firebase context**: Shared across all tenants (can be enhanced for per-tenant Firebase configs)

## Testing

1. **Home page**: Visit `http://localhost:5174/`
2. **Tenant chatbox**: Visit `http://localhost:5174/tenant1/chatbox`
3. **Invalid route**: Visit `http://localhost:5174/invalid` (shows 404)

## Future Enhancements

- [ ] Per-tenant Firebase configurations
- [ ] Tenant-specific themes and branding
- [ ] Tenant authentication and authorization
- [ ] Tenant-specific message storage
- [ ] Tenant analytics and reporting 