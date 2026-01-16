# UniVerse

A university service management application built with React, Vite, and Firebase.

## Features

- 🔐 **Authentication** - Secure login system with Firebase Auth
- 📊 **Dashboard** - Overview of university services and statistics
- 👥 **Admin Management** - Manage administrators and permissions
- 📝 **Registration Manager** - Handle student registrations
- 📦 **Distribution** - Manage resource distribution
- 📋 **Distribution Logs** - Track distribution history

## Tech Stack

- **Frontend**: React 19, React Router DOM
- **Build Tool**: Vite 7
- **Backend**: Firebase (Auth, Firestore)
- **Styling**: CSS
- **Linting**: ESLint

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Firebase account

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/deepak-158/UniVerse.git
   cd UniVerse
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the root directory with your Firebase configuration:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Project Structure

```
src/
├── assets/          # Static assets
├── components/      # React components
│   ├── AdminManager.jsx
│   ├── Dashboard.jsx
│   ├── Distribution.jsx
│   ├── DistributionLogs.jsx
│   ├── Login.jsx
│   └── RegistrationManager.jsx
├── firebase/        # Firebase configuration
│   ├── auth.js
│   ├── cache.js
│   ├── config.js
│   └── firestore.js
├── App.jsx          # Main App component
├── main.jsx         # Entry point
└── index.css        # Global styles
```

## Deployment

This project is configured for Firebase Hosting. To deploy:

```bash
npm run build
firebase deploy
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Contact

Deepak - [GitHub](https://github.com/deepak-158)
