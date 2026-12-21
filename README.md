# ValidIQ

ValidIQ is an AI-assisted product validation platform for founders. Founders can publish product ideas, collect consumer votes and written feedback, review engagement analytics, and generate product validation reports. Gemini-powered insights are available when enough analyzable feedback exists.

## Problem statement

Founders need a practical way to share early product ideas with consumers and understand their responses. ValidIQ brings product discovery, structured voting, written feedback, analytics, and AI-assisted feedback summaries into one application.

## Project objectives

- Let founders create and manage product ideas.
- Let consumers discover products and submit interest votes and feedback.
- Give founders measurable engagement summaries and downloadable reports.
- Provide evidence-based AI summaries of feedback when sufficient data is available.

## Key features

- **Founder accounts and product management:** Register and log in as a founder, then create, view, update, and delete owned products. Product details include a title, description, category, expected price, and image.
- **Consumer product discovery:** Browse and search discoverable products, filter by category, paginate results, and view product details.
- **Voting and feedback:** Consumers can choose `interested` or `not_interested`, and submit, update, or delete their own written feedback. A consumer has one vote record per product; changing a vote updates that record.
- **Gemini AI feedback insights:** For a founder's product, ValidIQ can classify feedback sentiment and return a summary, themes, strengths, weaknesses, recurring problems, and improvement suggestions. Insights require at least three analyzable feedback entries; otherwise the API returns an insufficient-feedback result.
- **Founder analytics dashboard:** View product, category, vote, interest-rate, feedback, and activity-trend metrics. Analytics support product/category and UTC date filters, with day, week, or month trend granularity.
- **PDF reports:** Generate a founder-only product report with product details, actual platform vote and feedback counts, monthly trends, and AI insights when available.
- **Cloudinary image storage:** Product images are uploaded to Cloudinary. Uploads accept JPEG, PNG, and WebP images up to 2 MB and validate the file signature.

## Technologies

| Area | Technologies |
| --- | --- |
| Frontend | React 19, React Router, Vite, Tailwind CSS, Axios |
| UI and charts | Lucide React, Recharts |
| Backend | Node.js 22+, Express 5 |
| Data and models | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| AI | Google Gemini API through `@google/genai` |
| Image storage and upload | Cloudinary, Multer |
| Security and HTTP | Helmet, CORS, `express-rate-limit` |
| PDF generation | PDFKit |
| Configuration and development | `dotenv`, Nodemon |
| Backend tests | Node.js built-in test runner (`node:test`) |

## System architecture

```mermaid
flowchart LR
    Founder[Founder browser] --> Web[Vercel: React and Vite SPA]
    Consumer[Consumer browser] --> Web
    Web -->|HTTPS API requests with JWT| API[Render: Express REST API]
    API -->|Mongoose| DB[(MongoDB)]
    API -->|Feedback insights| Gemini[Google Gemini API]
    API -->|Product images| Cloudinary[Cloudinary]
```

## Project structure

```text
ValidIQ/
├── README.md
├── backend/
│   ├── config/                 # MongoDB connection
│   ├── controllers/            # Auth, products, votes, feedback, analytics, reports
│   ├── middleware/             # Authentication, roles, security, uploads, errors
│   ├── models/                 # User, Product, Vote, Feedback
│   ├── routes/                 # Auth, product, and analytics route definitions
│   ├── scripts/                # Legacy product-image migration utility
│   ├── services/               # Analytics, Gemini, Cloudinary, PDF/report services
│   ├── tests/                  # Backend automated tests
│   ├── uploads/                # Local uploads and legacy image files
│   ├── utils/                  # Token and diagnostic utilities
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── assets/
    │   ├── components/         # Common, consumer, and founder components
    │   ├── context/            # Authentication context
    │   ├── hooks/
    │   ├── layouts/
    │   ├── pages/              # Public, founder, and consumer pages
    │   ├── services/           # API and product services
    │   └── utils/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vercel.json             # SPA route rewrite
    └── vite.config.js
```

## Requirements

- Windows 10/11
- Node.js 22 or later and npm
- MongoDB connection string
- Gemini API key for AI insights
- Cloudinary account credentials for product image uploads

## Local setup on Windows

Run commands from PowerShell in the cloned project directory. Install backend and frontend dependencies separately.

### Configure and run the backend

```powershell
cd .\backend
npm install
Copy-Item .env.example .env
notepad .env
npm run dev
```

Fill in the backend values in `.env` using the variable names below. For image uploads, add the Cloudinary variables as well; they are used by the backend service.

The backend runs on `http://localhost:5000` by default. `PORT` may be set to another port.

### Configure and run the frontend

Open a second PowerShell window at the project directory:

```powershell
cd .\frontend
npm install
Copy-Item .env.example .env
npm run dev
```

The Vite development server is configured for `http://localhost:5173`. Its API base URL defaults to `http://localhost:5000/api`.

## Environment variables

Use placeholder values in documentation and keep actual values in local or hosting-provider environment settings. Do not commit `.env` files.

### Backend

```dotenv
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
JWT_SECRET=<long-random-secret>
GEMINI_API_KEY=<gemini-api-key>
FRONTEND_ORIGIN=https://<frontend-origin>
CLOUDINARY_CLOUD_NAME=<cloudinary-cloud-name>
CLOUDINARY_API_KEY=<cloudinary-api-key>
CLOUDINARY_API_SECRET=<cloudinary-api-secret>
```

- `MONGO_URI` and `JWT_SECRET` are required for normal backend operation.
- `GEMINI_API_KEY` is used for AI insights.
- Cloudinary variables are required when uploading product images.
- `FRONTEND_ORIGIN` is the exact production frontend HTTPS origin. Local `http://localhost:5173` is allowed by the backend.
- `PORT` defaults to `5000` when not supplied.

### Frontend

```dotenv
VITE_API_URL=http://localhost:5000/api
```

`VITE_API_URL` sets the backend API base URL. Vite variables are included in browser-delivered code, so never put credentials or private keys in frontend environment variables.

## Running the application

Start the backend and frontend in separate terminals:

```powershell
# Terminal 1
cd .\backend
npm run dev
```

```powershell
# Terminal 2
cd .\frontend
npm run dev
```

For a production frontend build:

```powershell
cd .\frontend
npm run build
```

The generated static assets are placed in `frontend/dist`.

## API endpoints

Protected endpoints require `Authorization: Bearer <JWT>`. Founder and consumer routes also enforce their respective roles. All routes below are implemented by the backend route files.

### Authentication — `/api/auth`

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a founder or consumer |
| `POST` | `/api/auth/login` | Public | Log in and receive a JWT |
| `GET` | `/api/auth/me` | Authenticated | Get the current user's profile |

### Products, votes, and feedback — `/api/products`

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/products` | Founder | Create a product, optionally with an image |
| `GET` | `/api/products/mine` | Founder | List the founder's products |
| `GET` | `/api/products/:id` | Owning founder | Get an owned product |
| `PUT` | `/api/products/:id` | Owning founder | Update an owned product and optionally replace its image |
| `DELETE` | `/api/products/:id` | Owning founder | Delete an owned product |
| `GET` | `/api/products/discover` | Consumer | Browse products; accepts `q`, `category`, `page`, and `limit` query parameters |
| `GET` | `/api/products/discover/:id` | Consumer | Get a product available for discovery |
| `GET` | `/api/products/:id/validation` | Owning founder | Get product details, vote totals, and feedback |
| `GET` | `/api/products/:id/insights` | Owning founder | Generate or retrieve Gemini feedback insights |
| `GET` | `/api/products/:id/report.pdf` | Owning founder | Download a PDF validation report |
| `GET` | `/api/products/:id/vote` | Consumer | Get the current consumer's vote |
| `PUT` | `/api/products/:id/vote` | Consumer | Save or update a vote |
| `GET` | `/api/products/:id/feedback/mine` | Consumer | List the current consumer's feedback for a product |
| `POST` | `/api/products/:id/feedback` | Consumer | Submit feedback for a product |
| `PATCH` | `/api/products/feedback/:feedbackId` | Feedback owner | Update the consumer's feedback |
| `DELETE` | `/api/products/feedback/:feedbackId` | Feedback owner | Delete the consumer's feedback |

### Founder analytics

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/founder/analytics` | Founder | Get product, category, voting, feedback, and trend analytics |

Optional analytics query parameters are `productId`, `category`, `from`, `to`, and `granularity` (`day`, `week`, or `month`). Dates use `YYYY-MM-DD` and UTC; a requested date range cannot exceed 12 calendar months.

The backend also serves `GET /` as a basic API-running response.

## Deployment

- **Frontend (Vercel):** [https://validiq-frontend.vercel.app](https://validiq-frontend.vercel.app)
- **Backend (Render):** [https://validiq-backend.onrender.com](https://validiq-backend.onrender.com)

The Vercel project should use `frontend` as its root directory, build with `npm run build`, and publish `dist`. The `frontend/vercel.json` rewrite sends browser routes to `index.html` for React Router navigation and refreshes.

Configure these production settings in the hosting dashboards:

- Set Vercel's `VITE_API_URL` to `https://validiq-backend.onrender.com/api`.
- Set the backend's `FRONTEND_ORIGIN` to `https://validiq-frontend.vercel.app`.
- Configure backend database, JWT, Gemini, and Cloudinary values using the environment-variable names above. Keep all secrets on the backend; do not put them in Vite variables.
- The backend package's production start command is `npm start`.

## Tests and checks

The backend uses Node's built-in test runner:

```powershell
cd .\backend
npm test
```

This runs the tests in `backend/tests` without requiring a separate test-runner package.

The frontend package currently defines a production build command, but no frontend test script:

```powershell
cd .\frontend
npm run build
```

## Security

- Passwords are hashed with `bcryptjs`; API authentication uses signed JWTs with a one-day expiry.
- Route middleware requires authentication and enforces founder/consumer roles. Founder product operations are scoped to product ownership.
- Login attempts are rate-limited to 10 attempts per 15-minute window; successful logins are excluded from the count.
- Helmet sets security headers. CORS allows the local frontend origin and the configured production `FRONTEND_ORIGIN`.
- Express trusts one proxy hop for the Render reverse proxy.
- Product and feedback fields are validated. Image uploads are memory-buffered, limited to 2 MB, restricted to JPEG/PNG/WebP, and checked against file signatures.
- Gemini input and output processing redacts common direct personal identifiers and validates the structured response.
- PDF reports are returned with private, no-store cache headers. Passwords and Cloudinary public IDs are excluded from normal serialized model output.

## Future enhancements

These are ideas, not features currently implemented:

- Email verification and password recovery.
- Automated browser-level end-to-end tests and continuous integration.
- Additional report export formats and configurable reporting periods.
- More research workflows for comparing product concepts.

## License

No license is specified in this repository. Until a license is added, reuse and redistribution permissions are not defined.
