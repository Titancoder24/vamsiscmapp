# UPSC Admin Panel API Documentation

This directory contains the Swagger UI documentation for the UPSC Admin Panel API, including comprehensive documentation for the **Delete Own Account** endpoint and other user management operations.

## 📚 Documentation Overview

The API documentation is built using OpenAPI 3.0 specification and served through Swagger UI, providing:

- **Interactive API Testing**: Test endpoints directly from the browser
- **Request/Response Examples**: Detailed examples for all scenarios
- **Authentication Support**: JWT token-based authentication
- **Error Code Documentation**: Complete error response documentation
- **Schema Definitions**: Detailed data models and validation rules

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Start the Documentation Server

```bash
# Using npm script
npm run docs

# Or directly
node swagger-ui-server.js
```

### 3. Access Documentation

Open your browser and navigate to:
- **Main Documentation**: http://localhost:3001/docs
- **Health Check**: http://localhost:3001/health
- **API Info**: http://localhost:3001/api/info

## 🔑 Key Features

### Delete Own Account API

The **Delete Own Account** endpoint (`DELETE /users/account/delete`) provides:

#### Security Features
- ✅ **Password Verification**: Requires current password for security
- ✅ **Self-Deletion Only**: Users can only delete their own accounts
- ✅ **JWT Authentication**: Requires valid authentication token
- ✅ **Comprehensive Cleanup**: Removes all associated data

#### Data Cleanup
- 🗑️ User account and profile information
- 🗑️ Student record
- 🗑️ All test attempts and results
- 🗑️ All questions created by the user
- 🗑️ All question files uploaded by the user
- 🗑️ All tests created by the user (if no attempts exist)

#### Response Examples
- ✅ **Success Response**: Complete deletion summary
- ❌ **Error Responses**: Detailed error messages for all scenarios
- 📧 **Email Confirmation**: Automatic confirmation email sent

## 📖 API Endpoints

### User Management
- `DELETE /users/account/delete` - Delete own account
- `GET /users` - Get all users (Admin only)

### Authentication
- JWT Bearer token authentication
- Role-based access control (Admin/Student)

## 🛠️ Technical Details

### Request Format
```json
{
  "password": "userPassword123"
}
```

### Response Format
```json
{
  "success": true,
  "message": "Account deleted successfully",
  "data": {
    "deletedUserId": "68fba44b9f25f72958d4dfb0",
    "deletedUserName": "John Doe",
    "deletedEmail": "john.doe@example.com",
    "cleanupSummary": {
      "testAttempts": 0,
      "questions": 0,
      "questionFiles": 0,
      "tests": 0,
      "studentRecord": 1
    }
  }
}
```

### Error Codes
- `400` - Bad Request (missing/invalid password)
- `401` - Unauthorized (invalid password/token)
- `404` - Not Found (user not found)
- `500` - Internal Server Error

## 🔧 Configuration

### Environment Variables
- `SWAGGER_PORT` - Port for Swagger UI server (default: 3001)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - JWT secret key

### Customization
The Swagger UI can be customized by modifying:
- `swagger-ui-server.js` - Server configuration
- `swagger.yaml` - API specification
- CSS styling in the server setup

## 📝 Usage Examples

### Testing Delete Account API

1. **Get Authentication Token**:
   ```bash
   curl -X POST http://localhost:5002/api/v1/student-auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"user@example.com","password":"password123"}'
   ```

2. **Delete Account**:
   ```bash
   curl -X DELETE http://localhost:5002/api/v1/users/account/delete \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     -d '{"password":"password123"}'
   ```

### Interactive Testing
Use the Swagger UI interface at http://localhost:3001/docs to:
- Test endpoints interactively
- View request/response examples
- Understand error scenarios
- Explore API schemas

## 🚨 Important Notes

### Security Considerations
- Always use HTTPS in production
- Implement rate limiting for delete operations
- Log all account deletion attempts
- Send confirmation emails for audit trails

### Data Privacy
- Account deletion is **irreversible**
- All personal data is permanently removed
- Backup important data before deletion
- GDPR compliance considerations

## 📞 Support

For questions or issues with the API documentation:
- Check the interactive documentation at http://localhost:3001/docs
- Review error responses and status codes
- Contact the development team for assistance

## 🔄 Updates

The documentation is automatically updated when:
- New endpoints are added
- Request/response schemas change
- Error codes are modified
- Security requirements are updated

---

**Last Updated**: January 2024  
**Version**: 1.0.0  
**Maintainer**: UPSC Admin Panel Development Team
