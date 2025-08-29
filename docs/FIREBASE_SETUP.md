# Firebase Setup Guide

## Overview

This guide will help you set up Firebase for the Require.ng application, including authentication, Firestore database, and storage.

## Prerequisites

- Google account
- Firebase project (free tier available)
- Node.js and npm installed

## Step 1: Create Firebase Project

### 1. Go to Firebase Console
- Visit [Firebase Console](https://console.firebase.google.com/)
- Click "Create a project" or "Add project"

### 2. Project Setup
- **Project name**: `requireng` (or your preferred name)
- **Enable Google Analytics**: Optional (recommended for production)
- **Analytics account**: Create new or use existing
- Click "Create project"

### 3. Project Configuration
- Wait for project creation to complete
- Click "Continue" to proceed

## Step 2: Enable Firebase Services

### 1. Authentication
- In Firebase Console, go to "Authentication"
- Click "Get started"
- Go to "Sign-in method" tab
- Enable the following providers:
  - **Email/Password**: Enable
  - **Google**: Enable (optional)
  - **Phone**: Enable (optional)

### 2. Firestore Database
- Go to "Firestore Database"
- Click "Create database"
- Choose security mode:
  - **Production mode**: For production
  - **Test mode**: For development (allows all reads/writes)
- Select location: Choose closest to your users
- Click "Done"

### 3. Storage (Optional)
- Go to "Storage"
- Click "Get started"
- Choose security mode (same as Firestore)
- Select location
- Click "Done"

## Step 3: Get Firebase Configuration

### 1. Web App Configuration
- In Firebase Console, click the gear icon (⚙️) next to "Project Overview"
- Select "Project settings"
- Scroll down to "Your apps" section
- Click the web icon (</>)
- Register app with nickname: `requireng-web`
- Click "Register app"
- Copy the configuration object

### 2. Service Account (Backend)
- In Project settings, go to "Service accounts" tab
- Click "Generate new private key"
- Download the JSON file
- **Important**: Keep this file secure and never commit to version control

## Step 4: Environment Configuration

### 1. Frontend Environment (.env)
Create or update your `.env` file in the root directory:

```bash
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_actual_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=requireng.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=requireng
VITE_FIREBASE_STORAGE_BUCKET=requireng.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef123456

# Other configurations...
VITE_API_BASE_URL=http://localhost:5000/api
VITE_APP_NAME=Require.ng
VITE_APP_VERSION=1.0.0
```

### 2. Backend Environment (.env)
Create or update your `backend/.env` file:

```bash
# Database Configuration
DB_USER=postgres
DB_HOST=localhost
DB_NAME=requireng
DB_PASSWORD=your_secure_password
DB_PORT=5432

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# Server Configuration
PORT=5000
NODE_ENV=development

# External APIs
COINGECKO_API_URL=https://api.coingecko.com/api/v3
EXCHANGE_RATE_API_URL=https://api.exchangerate-api.com/v4/latest
POLYGON_API_KEY=your_polygon_api_key_here

# Blockchain RPC URLs
ETHEREUM_RPC_URL=https://eth-mainnet.g.alchemy.com/v2/your_alchemy_key
BSC_RPC_URL=https://bsc-dataseed1.binance.org/
TRON_RPC_URL=https://api.trongrid.io

# Firebase Configuration
FIREBASE_PROJECT_ID=requireng
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour private key from service account JSON\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-fbsvc@requireng.iam.gserviceaccount.com
FIREBASE_STORAGE_BUCKET=requireng.appspot.com
```

## Step 5: Security Rules

### 1. Firestore Security Rules
Go to Firestore Database > Rules and update with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Public read access for exchange rates
    match /exchangeRates/{document} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.token.admin == true;
    }
    
    // Transactions - users can only access their own
    match /transactions/{transactionId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
    
    // Wallets - users can only access their own
    match /wallets/{walletId} {
      allow read, write: if request.auth != null && 
        request.auth.uid == resource.data.userId;
    }
  }
}
```

### 2. Storage Security Rules
Go to Storage > Rules and update with:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Users can upload their own profile pictures
    match /users/{userId}/profile/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Users can upload transaction receipts
    match /transactions/{userId}/{allPaths=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## Step 6: Install Firebase Dependencies

### 1. Frontend Dependencies
```bash
npm install firebase
```

### 2. Backend Dependencies
```bash
cd backend
npm install firebase-admin
```

## Step 7: Initialize Firebase in Code

### 1. Frontend Initialization
The Firebase configuration is already set up in `src/lib/firebase.ts` and will use environment variables.

### 2. Backend Initialization
Create `backend/lib/firebase.js`:

```javascript
const admin = require('firebase-admin');

// Initialize Firebase Admin
const serviceAccount = {
  type: "service_account",
  project_id: process.env.FIREBASE_PROJECT_ID,
  private_key_id: "your_private_key_id",
  private_key: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  client_email: process.env.FIREBASE_CLIENT_EMAIL,
  client_id: "your_client_id",
  auth_uri: "https://accounts.google.com/o/oauth2/auth",
  token_uri: "https://oauth2.googleapis.com/token",
  auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
  client_x509_cert_url: `https://www.googleapis.com/robot/v1/metadata/x509/${process.env.FIREBASE_CLIENT_EMAIL}`
};

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET
});

const db = admin.firestore();
const auth = admin.auth();
const storage = admin.storage();

module.exports = { admin, db, auth, storage };
```

## Step 8: Development Setup

### 1. Firebase Emulators (Optional)
For local development, you can use Firebase emulators:

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase in your project
firebase init emulators

# Start emulators
firebase emulators:start
```

### 2. Environment Variables for Development
Update your `.env` files with emulator URLs:

```bash
# Frontend .env
VITE_FIREBASE_USE_EMULATOR=true
VITE_FIREBASE_AUTH_EMULATOR_HOST=localhost:9099
VITE_FIREBASE_FIRESTORE_EMULATOR_HOST=localhost:8080

# Backend .env
FIREBASE_USE_EMULATOR=true
FIREBASE_AUTH_EMULATOR_HOST=localhost:9099
FIREBASE_FIRESTORE_EMULATOR_HOST=localhost:8080
```

## Step 9: Testing Firebase Setup

### 1. Test Authentication
```javascript
// In your React component
import { auth } from '../lib/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';

const testAuth = async () => {
  try {
    const userCredential = await signInWithEmailAndPassword(
      auth, 
      'test@example.com', 
      'password123'
    );
    console.log('User signed in:', userCredential.user);
  } catch (error) {
    console.error('Auth error:', error);
  }
};
```

### 2. Test Firestore
```javascript
// In your React component
import { db } from '../lib/firebase';
import { collection, addDoc, getDocs } from 'firebase/firestore';

const testFirestore = async () => {
  try {
    // Add a document
    const docRef = await addDoc(collection(db, 'test'), {
      message: 'Hello Firebase!',
      timestamp: new Date()
    });
    console.log('Document written with ID:', docRef.id);
    
    // Read documents
    const querySnapshot = await getDocs(collection(db, 'test'));
    querySnapshot.forEach((doc) => {
      console.log(doc.id, ' => ', doc.data());
    });
  } catch (error) {
    console.error('Firestore error:', error);
  }
};
```

## Troubleshooting

### Common Issues

#### 1. Firebase Config Not Found
```
Error: Firebase: No Firebase App '[DEFAULT]' has been created
```
**Solution**: Check that environment variables are properly set and Firebase is initialized.

#### 2. Authentication Errors
```
Error: Firebase: Error (auth/user-not-found)
```
**Solution**: Ensure the user exists in Firebase Authentication or enable email/password sign-up.

#### 3. Firestore Permission Denied
```
Error: FirebaseError: Missing or insufficient permissions
```
**Solution**: Check Firestore security rules and ensure they allow the requested operation.

#### 4. Service Account Key Issues
```
Error: Firebase: Error (auth/invalid-credential)
```
**Solution**: Verify the service account JSON is correct and private key is properly formatted.

### Environment Variables Checklist

#### Frontend (.env)
- [ ] `VITE_FIREBASE_API_KEY`
- [ ] `VITE_FIREBASE_AUTH_DOMAIN`
- [ ] `VITE_FIREBASE_PROJECT_ID`
- [ ] `VITE_FIREBASE_STORAGE_BUCKET`
- [ ] `VITE_FIREBASE_MESSAGING_SENDER_ID`
- [ ] `VITE_FIREBASE_APP_ID`

#### Backend (.env)
- [ ] `FIREBASE_PROJECT_ID`
- [ ] `FIREBASE_PRIVATE_KEY`
- [ ] `FIREBASE_CLIENT_EMAIL`
- [ ] `FIREBASE_STORAGE_BUCKET`

## Security Best Practices

1. **Never commit service account keys** to version control
2. **Use environment variables** for all sensitive configuration
3. **Set up proper security rules** for Firestore and Storage
4. **Enable authentication** before allowing database access
5. **Regularly rotate** service account keys
6. **Monitor usage** in Firebase Console
7. **Set up alerts** for unusual activity

## Production Considerations

1. **Enable Google Analytics** for better insights
2. **Set up proper backup** strategies
3. **Configure monitoring** and alerting
4. **Use production security rules**
5. **Enable App Check** for additional security
6. **Set up proper CORS** configuration
7. **Monitor costs** and set up billing alerts

## Support

For Firebase-specific issues:
1. Check [Firebase Documentation](https://firebase.google.com/docs)
2. Review [Firebase Console](https://console.firebase.google.com/) for errors
3. Check environment variables are correctly set
4. Verify security rules allow the requested operations
5. Test with Firebase emulators for local development

For Require.ng specific issues, refer to the main documentation or create an issue in the repository.
