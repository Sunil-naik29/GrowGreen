# GrowGreen (Runnable)

Buyer + Seller marketplace with an **Admin portal** to approve/reject seller requests.

## Prerequisites
- Node.js 18+ (recommended)
- MySQL 8+

## 1) Database setup
1. Create a MySQL database and run:
   - `database/growgreen_db.sql`
2. The SQL seeds a default admin user:
   - **Email:** `admin@growgreen.com`
   - **Password:** `Admin123!`
3. The SQL also seeds a demo approved seller (so catalog shows products immediately):
   - **Email:** `seller@growgreen.com`
   - **Password:** `Seller123!`
4. The SQL also seeds **10 demo sellers + 10 demo buyers** (for testing):
   - Sellers: `seller1..seller10@growgreen.com` (password: `User123!`)
   - Buyers: `buyer1..buyer10@growgreen.com` (password: `User123!`)

## 2) Backend (API)
```bash
cd backend
npm install
# edit DATABASE_URL in backend/.env (file already exists in this repo)
npm run dev
```

API health: `http://localhost:4000/api/health`

### Buyer AI chat (optional)
To enable the buyer chat widget on product pages:
1. Set `OPENAI_API_KEY` in `backend/.env`
2. (Optional) set `OPENAI_BASE_URL` and `OPENAI_MODEL`

## 3) Frontend (Web)
```bash
cd frontend
npm install
# edit VITE_API_URL in frontend/.env if needed (file already exists in this repo)
npm run dev
```

Web: `http://localhost:5173`

## 💳 Razorpay (Online Payments) Setup

Online payments work only if you add your Razorpay keys in **backend/.env**.

1. Open: `backend/.env`
2. Set:
   - `RAZORPAY_KEY_ID=...`
   - `RAZORPAY_KEY_SECRET=...`
3. Restart backend server (`npm run dev`)
4. In Checkout, choose **UPI (Razorpay)** or **Online payment (Razorpay)**.

Note: Use Razorpay **Test Mode** keys for local development.

## Main flows to test
1. **Seller request**
   - Open website → **Become a Seller** → fill details → **Request seller account**
2. **Admin reviews request**
   - Login as admin → Dashboard → **Seller Requests** → Approve/Reject
3. **Seller login**
   - Seller can login **only after approval**.
