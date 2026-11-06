# 🌾 KrishiSetu — Smart Agricultural Marketplace & Farmer Empowerment Platform

**KrishiSetu** is a multilingual, full-stack digital agricultural ecosystem designed to connect farmers, traders and Farmer Producer Organizations (FPOs) through technology. It provides a unified platform for agricultural trading, crop discovery, market intelligence, community collaboration and access to government schemes.

Built with **React, Vite, FastAPI and PostgreSQL**, KrishiSetu aims to improve agricultural market accessibility, promote transparent transactions and empower farmers with reliable digital resources.

---

## 🚀 Key Features

### 1. Role-Based Portals

KrishiSetu provides three distinct portals with role-based authentication, navigation and access permissions.

**👨‍🌾 Farmer Portal**
- Farmer registration and profile management.
- Farm details including location, farm area and soil type.
- Create and manage agricultural crop listings.
- Publish crop details, expected harvest dates, quantities, quality and expected prices.
- Create and manage crop auctions.
- View trader bids and auction results.
- Access market prices and agricultural news.
- Join crop-based and location-based communities.
- Discover government agricultural schemes.
- Create and participate in buyer requests and Digital Rooms.

**🏢 Trader Portal**
- Dedicated trader registration and login.
- Explore farmer profiles and available agricultural products.
- Search and filter crops by location, quantity, availability and harvest period.
- View farmer-created auctions and submit bids.
- Create and manage purchase requests.
- Communicate and coordinate with farmers through Digital Rooms.
- Access market intelligence and agricultural updates.

**📊 FPO Admin Portal**
- Dedicated FPO administration dashboard.
- Monitor farmer and platform registration statistics.
- View aggregate reports and analytics.
- Access state-wise registration breakdowns.
- Export and download reports.
- Monitor platform-level agricultural activity.

### 2. Multilingual Support

KrishiSetu is designed to support India's diverse agricultural community.

Supported languages:
- English
- Hindi
- Marathi

Features:
- Language switcher across the application.
- Consistent translations across all three portals.
- Localized navigation, buttons, forms and system messages.
- Language preference persistence across sessions.
- Support for multilingual agricultural communication.

### 3. Agricultural Marketplace
- Farmers can publish crop listings.
- Traders can discover available agricultural products.
- Crop details include planting date, expected harvest, quantity, quality, expected price and location.
- Optional crop images.
- Search and filtering functionality.
- Role-based listing and marketplace permissions.

### 4. Crop Auctions
- Farmers can create and publish crop auctions.
- Traders can explore active auctions and submit bids.
- Auction results and end details are available for participating users.
- Backend-enforced role permissions prevent unauthorized auction creation.

### 5. Buyer Requests & Digital Rooms
- Traders can publish agricultural purchase requirements.
- Farmers can discover relevant purchase requests.
- Digital Rooms support scheduled online meetings between farmers and traders.
- Designed to facilitate direct communication and business coordination.

### 6. Crop & Regional Communities

KrishiSetu introduces crop-based and geographically organized agricultural communities.

**API endpoints:**
- `GET /api/v1/content/community/groups` — List available communities.
- `POST /api/v1/content/community/groups` — Create a community (login required).
- `POST /api/v1/content/community/groups/{id}/join` — Join a community (login required).
- `GET /api/v1/content/community/posts` — Retrieve community posts.
- `POST /api/v1/content/community/posts` — Publish a community post.

**Features:**
- Crop-specific communities.
- State, District, Taluka and Village-based groups.
- Community creation and membership.
- PostgreSQL-backed posts.
- Community-specific discussions and knowledge sharing.

**Starter crop communities:**
- Cotton
- Papaya
- Banana
- Jowar
- Wheat
- Bajra
- Fruits
- Vegetables

### 7. Live Agricultural Market Prices

KrishiSetu provides an official-source-based mandi price synchronization system.

**Data source:** Government of India's Agmarknet dataset through data.gov.in.

Resource ID: `9ef84268-d588-465a-a308-a864a43d0070`

**Features:**
- Crop-wise mandi price information.
- State and district filtering.
- Mandi/market-based filtering.
- Market price records stored in PostgreSQL.
- Last-updated information.
- Agricultural price ticker for important crops.
- Admin-triggered official data synchronization.
- Automatic synchronization every 24 hours when configured.

**API endpoint:**
- `POST /api/v1/market-prices/sync` — Trigger official price synchronization (admin access required).

**Important:** KrishiSetu does not generate artificial market prices. If the official data source is unavailable or API credentials are missing, the application displays an appropriate error or empty state.

### 8. Government Agricultural Schemes

The platform includes a directory of 12 farmer-focused government schemes with official information links and document guidance.

| Scheme | Description |
|---|---|
| PM-KISAN | Income support for eligible farmers |
| PMFBY | Pradhan Mantri Fasal Bima Yojana |
| KCC | Kisan Credit Card |
| PMKSY | Pradhan Mantri Krishi Sinchayee Yojana |
| Soil Health Card | Soil health and nutrient information |
| e-NAM | National Agriculture Market |
| PM-KUSUM | Solar energy support for agriculture |
| Agriculture Infrastructure Fund | Agricultural infrastructure financing |
| RKVY | Rashtriya Krishi Vikas Yojana |
| PM-AASHA | Agricultural price support |
| SMAM | Sub-Mission on Agricultural Mechanization |
| NBHM | National Beekeeping and Honey Mission |

**Features:**
- Scheme directory.
- Scheme descriptions and eligibility guidance.
- Required document information.
- Official government portal links.
- Apply Now navigation.
- Guidance to verify current eligibility and state-specific requirements.

### 9. Agricultural News & Updates

KrishiSetu integrates official agriculture-related updates from the Press Information Bureau (PIB).

**Features:**
- Official PIB Press Releases RSS feed integration.
- Agriculture-related news filtering.
- Automatic news importing.
- Source-linked news records.
- PostgreSQL persistence.
- Refresh interval of at least 30 minutes per backend process.
- Previously saved records are retained when the feed is temporarily unavailable.

**API endpoint:**

`GET /api/v1/content/resources/news?refresh=true`

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| UI | HTML5, CSS3, Bootstrap/Tailwind CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Migrations | Alembic |
| API | RESTful APIs |
| Authentication | Role-based authentication and authorization |
| Localization | English, Hindi and Marathi |
| Data Integration | data.gov.in Agmarknet API |
| News Integration | PIB RSS Feed |
| Version Control | Git and GitHub |
| Deployment | Render (frontend, backend and PostgreSQL) |

---

## 📁 Project Structure

```text
KrishiSetu/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   │
│   ├── alembic/
│   │   └── versions/
│   │
│   ├── requirements.txt
│   └── alembic.ini
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── contexts/
│   │   ├── locales/
│   │   └── App.jsx
│   │
│   ├── package.json
│   └── vite.config.js
│
├── .env.example
├── .gitignore
└── README.md
```

*The directory structure above represents the logical project organization; individual filenames may vary in the repository.*

---

## ⚙️ Installation & Local Setup

### Prerequisites

- Python 3.12 or later.
- Node.js 20 or later.
- npm.
- PostgreSQL.
- Git.
- Optional: data.gov.in API key for official mandi price synchronization.

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd KrishiSetu
```

### 2. Configure Environment Variables

Create your `.env` file using `.env.example` if setting up for the first time.

**Important:** If an existing `.env` file is already configured, preserve it. Do not overwrite existing database credentials or secret keys.

Configure the following variables according to your backend settings:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/krishisetu
SECRET_KEY=your_secure_secret_key
DATA_GOV_IN_API_KEY=your_data_gov_in_api_key
```

The data.gov.in API key is optional and required only for official live mandi-price synchronization.

### 3. Backend Setup (Windows PowerShell)

From the project root:

```powershell
py -3.12 -m venv backend\.venv

.\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

$env:PYTHONPATH = "$PWD\backend"

.\backend\.venv\Scripts\python.exe -m alembic -c backend\alembic.ini upgrade head

.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

Backend server:

`http://127.0.0.1:8000`

### 4. Frontend Setup

Open a second PowerShell terminal:

```powershell
cd frontend

npm ci

npm run dev
```

Frontend development server:

`http://127.0.0.1:5174`

Keep both frontend and backend terminals running during local development.

### 5. PostgreSQL Database

Ensure PostgreSQL is running and the database specified in `DATABASE_URL` exists.

Run database migrations:

```powershell
$env:PYTHONPATH = "$PWD\backend"

.\backend\.venv\Scripts\python.exe -m alembic -c backend\alembic.ini upgrade head
```

---

## 🔗 API Documentation

Once the backend is running, access:

| Resource | URL |
|---|---|
| Backend Health | http://127.0.0.1:8000/health |
| Swagger API Documentation | http://127.0.0.1:8000/api/docs |
| OpenAPI Specification | http://127.0.0.1:8000/api/openapi.json |
| API Base URL | http://127.0.0.1:8000/api/v1 |

Swagger UI allows developers to inspect available endpoints, request parameters and API responses.

---

## 🔐 Security & Data Integrity

- Role-based access control for Farmer, Trader and FPO Admin portals.
- Backend-side authorization and permission enforcement.
- PostgreSQL-backed persistent application data.
- Environment-based configuration for sensitive credentials.
- No hardcoded API secrets.
- Official-source-based mandi price synchronization.
- Source-linked agricultural news.
- Government scheme information linked to official portals.
- No fabricated market price or news records.

---

## 🌐 Deployment

KrishiSetu is designed for deployment using Render.

**Recommended deployment architecture:**

1. PostgreSQL — Hosted database.
2. FastAPI — Backend web service.
3. React/Vite — Frontend static site.

**Deployment requirements:**
- Push the latest project code to GitHub.
- Create a PostgreSQL database on Render.
- Configure backend environment variables.
- Deploy FastAPI using the appropriate start command.
- Run Alembic migrations against the production database.
- Configure the frontend API URL to point to the deployed backend.
- Deploy the frontend as a static site.
- Configure CORS and production environment settings.
- Test authentication, registration, role permissions and API connectivity.

Never commit `.env`, database passwords, API keys or secret credentials to GitHub.

---

## ⚠️ Important Notes & Limitations

1. **Live Mandi Prices:** Require a valid data.gov.in API key and network access. Without these, the platform will not generate sample or fabricated prices.

2. **Government Schemes:** Eligibility conditions, required documents and application procedures may change. Users should verify details through the linked official government portals.

3. **News Synchronization:** Depends on the availability of the official PIB RSS feed. Existing saved news records remain available during temporary feed failures.

4. **Database Migrations:** Apply all Alembic migrations before running the application in a new environment.

5. **Production Validation:** Run dependency installation, frontend builds, database migrations and API smoke tests on the target deployment environment before production release.

6. **Digital Rooms:** Online meeting functionality requires its corresponding meeting infrastructure and integration to be configured and tested.

## 🎯 Project Vision

KrishiSetu aims to bridge the gap between farmers, traders and agricultural organizations by creating a transparent, accessible and technology-driven agricultural ecosystem.

By combining agricultural marketplaces, regional communities, market intelligence, government resources and multilingual accessibility, KrishiSetu seeks to make digital agriculture more inclusive and efficient.

**KrishiSetu — Connecting Farmers, Empowering Agriculture.**


## 👩‍💻 Development & Contribution

Contributions, suggestions and improvements are welcome.

Developers can contribute by:
- Improving frontend usability and accessibility.
- Developing and optimizing REST APIs.
- Enhancing agricultural data integrations.
- Improving multilingual support.
- Strengthening security and database performance.
- Adding new farmer-focused digital services.

---

**Built with ❤️ to empower India's agricultural ecosystem.**
