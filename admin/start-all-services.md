# Require.ng Admin Dashboard - Service Links

## 🚀 Quick Start Guide

### 1. Start Backend Server
```powershell
cd backend
$env:NODE_ENV="development"; node server.js
```
**Backend API**: http://localhost:5000

### 2. Start Frontend App
```powershell
cd ..
npm run dev
```
**Frontend App**: http://localhost:8083 (or next available port)

### 3. Start Admin Dashboard
```powershell
cd admin
npm run dev
```
**Admin Dashboard**: http://localhost:3001

## 🔗 Service Links

### Admin Dashboard (localhost:3001)
- **Main Dashboard**: http://localhost:3001
- **KYC Management**: http://localhost:3001/kyc
- **Login**: admin@require.ng / admin123

### Frontend App (localhost:8083)
- **Main App**: http://localhost:8083
- **User Dashboard**: http://localhost:8083/dashboard
- **Profile Page**: http://localhost:8083/profile
- **KYC Page**: http://localhost:8083/kyc

### Backend API (localhost:5000)
- **Admin API**: http://localhost:5000/api/admin
- **KYC Endpoints**: http://localhost:5000/api/admin/kyc
- **Auth Endpoints**: http://localhost:5000/api/admin/auth

## 🔧 Development Tools

### Create Admin User (One-time setup)
```bash
POST http://localhost:5000/api/admin/auth/dev-bootstrap
{
  "email": "admin@require.ng",
  "password": "admin123",
  "role": "SuperAdmin"
}
```

### Test KYC API
```bash
GET http://localhost:5000/api/admin/kyc/pending
```

## 📱 Cross-Service Navigation

The admin dashboard includes direct links to:
- ✅ Frontend app pages
- ✅ Backend API endpoints
- ✅ User profiles from KYC reviews
- ✅ Quick action buttons for common tasks

## 🔄 Workflow

1. **Admin logs into dashboard** (localhost:3001)
2. **Reviews KYC submissions** in the admin interface
3. **Clicks "View User Profile"** to see user's frontend profile
4. **Approves/Rejects KYC** which updates the backend
5. **User sees updated status** in their frontend profile

All services are now properly linked and integrated! 🎉


