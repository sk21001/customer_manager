# Tailor Backend

## Setup

### 1. Install dependencies
```bash
cd tailor_backend
npm install
```

### 2. Configure environment
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

Required values:
| Key | Where to get |
|-----|-------------|
| `MONGO_URI` | MongoDB Atlas → Connect → Drivers |
| `JWT_SECRET` | Any long random string |
| `JWT_REFRESH_SECRET` | Any different long random string |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary Dashboard |
| `CLOUDINARY_API_KEY` | Cloudinary Dashboard |
| `CLOUDINARY_API_SECRET` | Cloudinary Dashboard |
| `FAST2SMS_API_KEY` | https://fast2sms.com (leave if DEV_MODE=true) |

### 3. Run for development (OTP printed to console)
```bash
npm run dev
```

### 4. Run for production
Set `DEV_MODE=false` in `.env`, then:
```bash
npm start
```

## API Reference

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/send-otp` | None | Send OTP to phone |
| POST | `/api/auth/verify-otp` | None | Verify OTP → JWT tokens |
| POST | `/api/auth/refresh` | None | Rotate refresh token |
| POST | `/api/auth/logout` | JWT | Revoke refresh token |
| GET | `/api/customers` | JWT | List all customers |
| GET | `/api/customers/search?q=` | JWT | Search customers |
| GET | `/api/customers/next-serial` | JWT | Get next serial number |
| POST | `/api/customers` | JWT | Create customer (multipart) |
| GET | `/api/customers/:id` | JWT | Get one customer |
| PUT | `/api/customers/:id` | JWT | Update customer |
| DELETE | `/api/customers/:id` | JWT | Delete customer |
