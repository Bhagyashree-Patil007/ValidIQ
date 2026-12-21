# ValidIQ Project Demonstration Script

**Target duration:** About 8 minutes  
**Audience:** Technical interviewer, instructor, or project reviewer  
**Environment:** Prefer a local or staging environment with designated demo accounts and demo data.

## Before the demonstration

- Confirm the frontend and backend are available in the environment you plan to show.
- Prepare a founder account and a separate consumer account. Use a second browser profile or private window when switching roles.
- Prepare a demo product and image file, plus at least three analyzable feedback entries if you plan to request Gemini insights.
- Use a designated demo product for the deletion step. Deletion is a real action; do not delete production or personal data.
- Do not show credentials, API keys, tokens, private user data, or provider dashboards.
- If an external service is unavailable, explain the implemented behavior rather than claiming the live integration succeeded.

## Demonstration timeline

### 0:00–0:35 — Introduction

**Demonstrate**

- Open the ValidIQ landing page.
- Point out that there are Founder and Consumer roles.

**Say**

> “ValidIQ is a product-validation platform. Founders publish product ideas, consumers respond with votes and feedback, and founders review the resulting data. Gemini insights are an additional summary when enough feedback is available.”

### 0:35–1:20 — Founder registration/login and dashboard

**Demonstrate**

- If safe in the selected environment, show the founder registration flow; otherwise use the prepared demo founder account and show login.
- Open the founder dashboard and identify the product-management entry points.

**Say**

> “The application separates founder and consumer experiences. The backend authenticates requests and restricts founder product operations to the product owner.”

### 1:20–2:40 — Create, edit, and delete a product

**Demonstrate**

1. Open the product form.
2. Create a demo product with a title, description, category, expected price, and—if available—an image.
3. Open the created product for editing and make a small demo-only change.
4. Show the delete action only for the designated demo product; confirm the deletion if the UI asks.

**Say**

> “Product data is validated by the backend. Product images are optional for a product request; when an image is supplied, the backend validates it and sends it to Cloudinary. Product-management requests are scoped to the signed-in founder.”

**Caution**

Do not delete an existing or production product. If no safe demo product is available, explain the delete flow without executing it.

### 2:40–3:35 — Consumer registration/login, discovery, search, and category filter

**Demonstrate**

- Switch to the consumer browser profile.
- Register a consumer demo account if appropriate, or log in to the prepared consumer account.
- Open product discovery.
- Search by a short product term and select a category filter.
- Open a matching product.

**Say**

> “Consumers can browse paginated products, search by text, filter by category, and open product details. These discovery operations are protected for the consumer role.”

### 3:35–4:20 — Vote and feedback

**Demonstrate**

- Choose “interested” or “not interested”.
- Submit written feedback for the demo product.
- If useful, show that the consumer can update or remove their own feedback.

**Say**

> “A consumer has one current vote per product; changing the choice updates that vote record. Feedback is stored separately and can be managed by its owner.”

### 4:20–5:40 — Founder validation, analytics, and Gemini insights

**Demonstrate**

- Switch back to the founder profile.
- Open the product validation page and review the current vote and feedback data.
- Open analytics and show product/category filters or a date/granularity filter.
- Request Gemini insights only if the product has at least three analyzable feedback entries.

**Say**

> “Analytics are based on recorded platform activity. The Gemini service analyzes up to 100 recent feedback entries and requires at least three entries that remain analyzable after common identifier redaction. Its output is validated and should be treated as an aid to review, not a prediction.”

**If there is insufficient feedback**

Explain the insufficient-feedback response rather than presenting fabricated insights. Do not add made-up counts or AI output to the demonstration.

### 5:40–6:25 — PDF report

**Demonstrate**

- Use the founder-only report action to download a product PDF.
- Open the downloaded report and point out product details, actual platform metrics, trends, and AI sections if available.

**Say**

> “The report combines owner-scoped product details and actual vote and feedback analytics. AI content is included when available; the report service can represent handled AI unavailability without inventing platform metrics.”

### 6:25–7:10 — Cloudinary image storage

**Demonstrate**

- Point to the product image in the founder or consumer view.
- If using a safe demo product, show its image after creation or replacement.

**Say**

> “Multer receives one image in memory. The backend allows JPEG, PNG, or WebP up to 2 MB, checks the file signature, then uploads it to Cloudinary. The product stores the secure image URL and a Cloudinary public ID; the public ID is excluded from normal API serialization.”

### 7:10–8:00 — Closing

**Demonstrate**

- Return to the founder dashboard or project landing page.
- Optionally summarize the Vercel frontend and Render backend deployment targets documented for the project.

**Say**

> “ValidIQ connects product publishing, consumer responses, founder analytics, optional AI feedback insights, and PDF reporting. It organizes evidence collected through the platform; it does not determine whether a product will succeed commercially.”

## If a live integration is unavailable

- **Gemini:** Show the insufficient-feedback or unavailable state, or explain the service flow from the source code. Do not imply a successful live AI response unless observed.
- **Cloudinary:** Explain the configured upload path and validation behavior. Do not claim an upload succeeded unless observed during this demonstration.
- **Deployment:** The project documentation lists the Vercel and Render URLs. Do not claim a live health check unless you perform one.
- **PDF download:** If the route is unavailable, describe the implemented report contents without presenting an unverified PDF as a live result.

