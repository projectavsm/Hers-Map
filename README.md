# Hers Map 🗺️

Hers Map is a web application that helps users find and share locations where menstruation products are available.  
It is built with **React (frontend)** and **Flask (backend)**, with MySQL as the database.

---

## 🚀 Features
- Map-based interface to view available products.
- User accounts with login/signup.
- Role-based access (User & Admin).
- Admin dashboard for approving/rejecting locations.
- Comment system with moderation.
- Multi-language support (English & Nepali).

---

## 📂 Project Structure
Hers-Map/
│── backend/ # Flask API (Python, MySQL, JWT Auth)
│── frontend/ # React frontend (map UI, dashboards)
│── .gitignore
│── README.md

yaml
Copy
Edit

---

## ⚙️ Setup Instructions

### 1. Clone Repository
```bash
git clone https://github.com/projectavsm/Hers-Map.git
cd Hers-Map
2. Backend Setup
bash
Copy
Edit
cd backend
python -m venv venv
source venv/bin/activate   # On Windows: venv\Scripts\activate
pip install -r requirements.txt
flask run
3. Frontend Setup
bash
Copy
Edit
cd ../frontend
npm install
npm start
🛠 Tech Stack
Frontend: React, Leaflet.js, TailwindCSS

Backend: Flask, MySQL, JWT

Deployment: GitHub + (optional: Docker/Heroku)