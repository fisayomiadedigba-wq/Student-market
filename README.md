# SMp - Student Marketplace

A comprehensive student marketplace platform built with React, Firebase, and Tailwind CSS. The app supports three user roles: **Customers**, **Sellers**, and **Admins**, enabling a full e-commerce ecosystem for campus communities.

## Features

### Customer App
- Product browsing with search and category filters
- Shopping cart with quantity management
- Secure checkout with Paystack payment integration
- Order tracking with delivery PIN verification
- Product favorites and saved items
- Product reviews and ratings
- Direct messaging with sellers
- Wallet funding and balance management
- Delivery address management
- Profile settings

### Seller App
- Dashboard with sales metrics and analytics
- Product management (add, edit, delete) with image uploads
- Seller verification workflow
- Order fulfillment (accept, send, complete)
- Growth studio with promotional campaigns
- Buyer messaging with reply functionality
- Seller wallet with commission calculation (6.5%)
- Withdrawal management
- Analytics dashboard (revenue, sales by category)

### Admin App
- Marketplace dashboard with GMV and metrics
- Vendor verification queue (approve/reject)
- Vendor management (suspend/restore)
- Order inspection
- Refund queue management
- Promotion campaign approval
- Category management
- Analytics with sales trends

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS v4
- **Backend**: Firebase (Auth, Firestore, Storage)
- **Payments**: Paystack inline JS
- **Image Upload**: Cloudinary
- **Icons**: Lucide React
- **Charts**: Recharts

## Prerequisites

- Node.js 18+ (use `.mise.toml` for version management)
- pnpm (package manager)
- A Firebase project
- A Cloudinary account
- A Paystack account

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd code (1)
```

2. Install dependencies:
```bash
pnpm install
```

## Environment Variables

Create a `.env` file in the project root with the following variables:

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Cloudinary Configuration
VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=your_upload_preset

# Paystack Configuration
VITE_PAYSTACK_PUBLIC_KEY=your_paystack_public_key
```

## Firebase Setup

1. **Create a Firebase Project**
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Create a new project
   - Enable Authentication (Email/Password)
   - Enable Firestore Database
   - Enable Storage

2. **Get Firebase Configuration**
   - Go to Project Settings → General
   - Scroll to "Your apps" section
   - Copy the config values to your `.env` file

3. **Deploy Firestore Rules**
   - Go to Firestore → Rules tab
   - Copy the contents of `firestore.rules`
   - Paste and publish

4. **Deploy Storage Rules**
   - Go to Storage → Rules tab
   - Copy the contents of `storage.rules`
   - Paste and publish

5. **Create Initial Admin User**
   - Use Firebase Console → Authentication
   - Create a user manually
   - Add custom claim `role: "admin"` via Firebase Functions or set directly in Firestore `users` collection

## Cloudinary Setup

1. **Create a Cloudinary Account**
   - Go to [Cloudinary](https://cloudinary.com/)
   - Sign up for a free account

2. **Create Upload Preset**
   - Go to Settings → Upload
   - Scroll to "Upload presets"
   - Create a new unsigned upload preset
   - Configure allowed formats (images)
   - Copy the preset name to `VITE_CLOUDINARY_UPLOAD_PRESET`

3. **Get Cloud Name**
   - Go to Dashboard
   - Copy the "Cloud name" to `VITE_CLOUDINARY_CLOUD_NAME`

## Paystack Setup

1. **Create a Paystack Account**
   - Go to [Paystack](https://paystack.co/)
   - Sign up and verify your account

2. **Get Public Key**
   - Go to Settings → API Keys
   - Copy the "Public Key" to `VITE_PAYSTACK_PUBLIC_KEY`

## Running the App

### Development Mode

```bash
pnpm dev
```

The app will be available at `http://localhost:8443` (or the port shown in terminal).

### Demo Mode

If Firebase is not configured, the app automatically runs in **demo mode**. You can explore all features without backend connectivity using mock data.

### Build for Production

```bash
pnpm build
```

### Preview Production Build

```bash
pnpm preview
```

## Deployment

### Vercel

1. Install Vercel CLI:
```bash
pnpm add -D vercel
```

2. Deploy:
```bash
vercel
```

3. Set environment variables in Vercel dashboard:
   - Go to your project → Settings → Environment Variables
   - Add all variables from the `.env` file

### Netlify

1. Install Netlify CLI:
```bash
pnpm add -D netlify-cli
```

2. Build and deploy:
```bash
pnpm build
netlify deploy --prod
```

3. Set environment variables in Netlify dashboard:
   - Go to Site settings → Environment variables
   - Add all variables from the `.env` file

### Firebase Hosting

1. Install Firebase CLI:
```bash
pnpm add -D firebase-tools
```

2. Initialize Firebase Hosting:
```bash
firebase login
firebase init hosting
```

3. Configure `firebase.json`:
```json
{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

4. Deploy:
```bash
pnpm build
firebase deploy
```

## Project Structure

```
src/
├── App.tsx              # Main application component
├── main.tsx             # React entry point
├── index.css            # Global styles and Tailwind imports
├── firebase-config.js   # Firebase initialization
├── lib/
│   └── marketplace.ts   # Firebase helper functions
```

## Firestore Collections

- `users` - User profiles and roles
- `products` - Product listings
- `orders` - Customer orders
- `vendors` - Seller verifications
- `promotions` - Marketing campaigns
- `messages` - Buyer-seller messages
- `favorites` - User favorites
- `reviews` - Product reviews
- `refunds` - Refund requests
- `walletTransactions` - Seller wallet transactions
- `notifications` - User notifications

## Security Rules

The app includes comprehensive Firestore and Storage security rules:
- Role-based access control (customer, seller, admin)
- Verified seller requirement for product publishing
- User ownership verification for data modifications
- Admin override capabilities

## Troubleshooting

### Firebase Connection Issues
- Verify all environment variables are set correctly
- Check Firebase project settings for enabled services
- Ensure Firestore and Storage are in production mode

### Image Upload Failing
- Verify Cloudinary credentials
- Check upload preset is set to "unsigned"
- Ensure file size limits are respected (10MB for products)

### Payment Not Working
- Verify Paystack public key is correct
- Check Paystack dashboard for transaction logs
- Ensure Paystack test mode is enabled for development

## License

This project is private and proprietary.

## Support

For issues or questions, contact support@smp.ng
