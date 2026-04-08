# Deployment Guide

## ✅ Your app is ready to deploy!

### API Keys Configured:
- ✅ TMDB API Key: `aa20534ceb15609678fca2c78cfa56f8`
- ✅ Firebase Config: Already set up in `firebase-applet-config.json`
- ⚠️ Gemini API Key: Optional (for AI recommendations)

### Build Your App:

**IMPORTANT:** Make sure `.env` file exists with your API key before building!

```bash
# Build the app (reads from .env automatically)
npm run build

# OR use the explicit build command
npm run build:prod
```

Your production build will be in the `dist/` folder.

### Verify Your Build:
```bash
# Check if API key is in the build
grep -o "aa20534ceb15609678fca2c78cfa56f8" dist/assets/*.js
# Should output: aa20534ceb15609678fca2c78cfa56f8
```

## Deployment Options:

### Option 1: Firebase Hosting (Recommended)
```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase Hosting
firebase init hosting

# Deploy
firebase deploy --only hosting
```

### Option 2: Netlify
1. Go to https://app.netlify.com/
2. Drag and drop the `dist/` folder
3. Done!

### Option 3: Vercel
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

### Option 4: Any Static Host
Simply upload the contents of the `dist/` folder to:
- GitHub Pages
- Cloudflare Pages
- AWS S3 + CloudFront
- Any web server

## Environment Variables for Production:

If your hosting platform supports environment variables, set:
- `VITE_TMDB_API_KEY=aa20534ceb15609678fca2c78cfa56f8`
- `VITE_GEMINI_API_KEY=your_key_here` (optional)

## Testing Your Build Locally:

```bash
# Install a simple HTTP server
npm install -g serve

# Serve the dist folder
serve -s dist

# Open http://localhost:3000
```

## Troubleshooting:

### If movies don't load:
1. Check browser console for API errors
2. Verify TMDB API key is correct
3. Make sure `.env` or `.env.production` has the API key

### If Firebase auth doesn't work:
1. Add your deployment domain to Firebase Console
2. Go to: Firebase Console → Authentication → Settings → Authorized domains
3. Add your production domain

## Your Netflix Clone Features:
✨ Netflix-style UI with hover effects
✨ Movie browsing and search
✨ Firebase authentication
✨ My List functionality
✨ Movie details and trailers
✨ AI-powered recommendations (if Gemini key is set)

Enjoy your Netflix clone! 🎬🍿
