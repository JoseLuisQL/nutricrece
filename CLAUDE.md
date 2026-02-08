# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

NutriCrece is a mobile application (iOS/Android) with a web admin panel for non-invasive preventive anemia evaluation in children ages 2-18 using AI image analysis.

## Tech Stack

**Frontend (Mobile)**
- React Native 0.81 with Expo SDK 54
- Expo Router for file-based navigation
- Tamagui for UI components and theming
- Zustand for state management
- TanStack React Query for server state
- expo-secure-store for secure token storage

**Backend (API)**
- Python 3.12+ with FastAPI
- SQLAlchemy 2.0 (async) with asyncpg
- PostgreSQL database
- Alembic for migrations
- JWT authentication (python-jose)
- AES-256-GCM encryption for sensitive data

## Commands

### Frontend (Mobile App)
```bash
npm start              # Start Expo dev server
npm run android        # Run on Android
npm run ios            # Run on iOS
npm run web            # Run on web
npm run typecheck      # TypeScript type checking
npm run lint           # ESLint
npm run lint:fix       # ESLint with auto-fix
npm run format         # Prettier formatting
npm test               # Jest tests
npm run test:coverage  # Jest with coverage
```

### Backend (API)
```bash
npm run api:dev        # Start FastAPI with uvicorn --reload
npm run api:test       # Run pytest
npm run db:migrate     # Apply Alembic migrations
npm run db:seed        # Run database seeds

# Direct commands (from api/ directory)
cd api && uvicorn app.main:app --reload
cd api && pytest
cd api && pytest tests/test_auth.py -v    # Run single test file
cd api && ruff check .                     # Python linting
cd api && ruff check . --fix               # Auto-fix lint issues
cd api && mypy app/                        # Type checking (strict mode)
```

## Architecture

### Monorepo Structure
```
/
├── app/                  # Expo Router pages (file-based routing)
│   ├── (auth)/          # Auth screens (login, register)
│   ├── (app)/           # Protected screens (requires auth)
│   │   └── (tabs)/      # Bottom tab navigation
│   │       ├── home/
│   │       ├── children/
│   │       ├── evaluations/
│   │       ├── history/
│   │       └── profile/
│   └── _layout.tsx      # Root layout with TamaguiProvider
├── src/                  # Frontend source code
│   ├── components/      # Reusable components
│   │   ├── ui/          # Base UI components (Button, Input, Card)
│   │   ├── camera/
│   │   ├── forms/
│   │   ├── charts/
│   │   └── results/
│   ├── features/        # Feature-specific code
│   ├── hooks/
│   ├── services/        # API clients
│   ├── stores/          # Zustand stores
│   ├── types/
│   └── utils/
├── api/                  # FastAPI backend (separate Python project)
│   ├── app/
│   │   ├── main.py      # FastAPI app entry point
│   │   ├── config.py    # Pydantic Settings
│   │   ├── database.py  # Async SQLAlchemy setup
│   │   ├── models/      # SQLAlchemy models
│   │   ├── shared/      # Shared utilities (security.py)
│   │   ├── auth/        # Auth router and schemas
│   │   ├── patients/
│   │   ├── evaluations/
│   │   ├── admin/
│   │   └── ml/          # ML model integration
│   ├── alembic/         # Database migrations
│   └── tests/           # Pytest tests
└── tamagui.config.ts    # Theme configuration
```

### Path Aliases (TypeScript)
```typescript
@/*           → ./src/*
@components/* → ./src/components/*
@features/*   → ./src/features/*
@hooks/*      → ./src/hooks/*
@services/*   → ./src/services/*
@stores/*     → ./src/stores/*
@utils/*      → ./src/utils/*
@constants/*  → ./src/constants/*
@types/*      → ./src/types/*
```

### API Endpoints Pattern
All API routes are prefixed with `/api/v1/`:
- `/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/refresh`
- `/api/v1/children` - Child management (CRUD)
- `/api/v1/evaluations` - Anemia evaluations
- `/api/v1/admin/*` - Admin-only endpoints
- `/api/v1/education` - Educational content
- `/api/v1/ml-models` - ML model management

### Database Models
- `User`: Users with roles (parent, health_tech, nutritionist, researcher, admin)
- `Child`: Children linked to parent users
- `Evaluation`: Anemia evaluation results
- `RefreshToken`: JWT refresh token storage
- `AuditLog`: Action auditing
- `SystemConfig`: System configuration
- `EducationContent`: Educational resources for anemia prevention
- `MLModel`: ML model versions for inference

### Security Patterns
- JWT access tokens (60 min) + refresh tokens (7 days)
- Password hashing with bcrypt
- Sensitive data encryption with AES-256-GCM
- Soft delete pattern (deleted_at field)
- GDPR consent tracking (consent_given, consent_date fields)
- Role-based access control via `require_admin` dependency

## Key Patterns

### UI Components (Tamagui)
Components use Tamagui's styled API with variants:
```typescript
import { Button } from '@components/ui';
<Button variant="primary" size="medium">Click</Button>
```
Variants: `primary`, `secondary`, `outline`, `danger`

### FastAPI Dependencies
```python
from typing import Annotated
from fastapi import Depends
from ..database import get_db
from ..shared.security import get_current_user

async def endpoint(
    db: Annotated[AsyncSession, Depends(get_db)],
    user: Annotated[User, Depends(get_current_user)],
):
```

### Async Database Pattern
```python
from sqlalchemy import select
result = await db.execute(select(User).where(User.email == email))
user = result.scalar_one_or_none()
```

### API Client (Frontend)
The `apiClient.ts` provides automatic token refresh on 401 errors:
```typescript
import { api } from '@services/apiClient';

// Automatic auth header injection and token refresh
const { data, error, status } = await api.get<User>('/api/v1/users/me');
const { data } = await api.post<Child>('/api/v1/children', childData);
const { data } = await api.postForm<Evaluation>('/api/v1/evaluations', formData);
```

### Zustand Store Pattern
Stores use persist middleware with platform-specific storage:
```typescript
import { useAuthStore } from '@stores/authStore';
const { user, login, logout, isAuthenticated } = useAuthStore();
```

### Role-Based Access (Backend)
```python
from ..shared.security import require_admin

@router.get("/admin-only")
async def admin_endpoint(
    admin_user: Annotated[User, Depends(require_admin)],
):
```

## Configuration

### Environment Variables (Backend)
See `api/.env.example`:
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection
- `JWT_SECRET_KEY`: JWT signing key
- `ENCRYPTION_KEY`: 32-byte AES key

### Environment Variables (Frontend)
- `EXPO_PUBLIC_API_URL`: Backend API base URL (default: `http://localhost:8000`)

### Simulation Mode
The app supports a simulation mode for testing without the ML model:
- Set `SIMULATION_MODE=true` in config
- Evaluations return random results with `is_simulation=true`

### Offline Registration Sync
The app supports offline user registration that syncs when connectivity is restored:
- Pending registrations stored in `registrationStore`
- `registrationSyncService` handles automatic sync on app launch
