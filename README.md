# HAL Chatbox

A modern chat application built with React, TypeScript, and Firebase. Features real-time messaging, push notifications, and a beautiful UI.

## Features

- 💬 Real-time messaging
- 🔔 Push notifications
- 👤 User authentication
- 🎨 Modern UI with dark/light mode
- 📱 Responsive design
- 🎤 Voice recording support
- 📎 File attachment support

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **UI**: Tailwind CSS, Radix UI, Lucide Icons
- **Backend**: Firebase (Authentication, Cloud Messaging)
- **State Management**: React Context
- **Notifications**: Firebase Cloud Messaging

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Quick Start

### 1. Environment Setup

First, set up your Firebase environment variables:

```bash
# Create .env file from template
npm run env:create

# Or manually copy .env.example to .env
cp .env.example .env
```

Then update `.env` with your Firebase project configuration:

```bash
# Core Firebase Config
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id

# Firebase Cloud Messaging (FCM)
VITE_FIREBASE_VAPID_KEY=your_vapid_key_here
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start Development Server

```bash
npm run dev
```

### 4. Validate Environment

```bash
npm run env:validate
```

## Firebase Setup

See [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) for detailed Firebase configuration instructions.

## API Integration

The chatbox integrates with a backend API for message processing and chatbox management:

### API Endpoints

- `GET /chatbox/{tenant_id}/id` - Get chatbox ID for a tenant
- `POST /web-chat/send-message` - Send a message to the chatbox

### Configuration

Set the API base URL in your environment:

```bash
VITE_API_BASE_URL=http://localhost:8000
```

### Features

- **Automatic Chatbox ID Fetching**: When the chatbox loads, it automatically fetches the chatbox ID for the tenant
- **Session Management**: Maintains session IDs in localStorage for guest users
- **Message Sending**: Sends messages to the backend API with proper session management
- **Error Handling**: Displays loading states and error messages for API failures
- **Axios Integration**: Uses Axios for HTTP requests with interceptors for logging and error handling
- **Request/Response Logging**: Automatic logging of API requests and responses for debugging

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run env:create` - Create .env file from template
- `npm run env:validate` - Validate environment variables
- `npm run env:setup` - Create and validate environment

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_FIREBASE_API_KEY` | Firebase API Key | ✅ |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Auth Domain | ✅ |
| `VITE_FIREBASE_PROJECT_ID` | Firebase Project ID | ✅ |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase Storage Bucket | ✅ |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase Messaging Sender ID | ✅ |
| `VITE_FIREBASE_APP_ID` | Firebase App ID | ✅ |
| `VITE_FIREBASE_MEASUREMENT_ID` | Firebase Measurement ID | ✅ |
| `VITE_FIREBASE_VAPID_KEY` | Firebase VAPID Key for FCM | ✅ |
| `VITE_APP_NAME` | Application Name | ❌ |
| `VITE_APP_VERSION` | Application Version | ❌ |
| `VITE_DEV_MODE` | Development Mode | ❌ |
| `VITE_ENABLE_LOGGING` | Enable Logging | ❌ |
| `VITE_API_BASE_URL` | API Base URL | ❌ |

## Development

### ESLint Configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default tseslint.config([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      ...tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      ...tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      ...tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default tseslint.config([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
