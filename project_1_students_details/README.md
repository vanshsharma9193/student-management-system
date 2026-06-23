# AuraGrad - Premium Student Management System

A sleek, premium, and fully responsive single-page web application for managing student profiles and tracking score performance. This project transitions the basic command-line logic into a visual administrative dashboard.

## 🚀 Features

1. **Analytical Dashboard**:
   - Live metrics calculating **Total Registered Students**, **Overall Class Average**, and the **Top Performing Student**.
   - Subject-wise score breakdown averages (English, Hindi, Physics, Chemistry, Biology) visualised with dynamic progress bars.
   - Interactive leaderboard ranking the top performing student profiles.
2. **Robust Student Registry**:
   - Comprehensive validation on forms (checks for unique roll numbers, non-empty fields, correct contact number formats, and subject marks capped between 0 and 100).
3. **Directory Directory Console**:
   - Dynamic searching by **Student Name** or **Roll Number**.
   - Select filtering by **Academic Program**.
   - Actionable management buttons (Modals for **Updating records** inline, and **Delete confirmations** to prevent accidental removal).
4. **Data Persistence**:
   - Interfaced with standard `localStorage` so that added records persist across browser refreshes and tab closures.
5. **Database Export & Import**:
   - **Export Database**: Securely downloads active profiles into a structured JSON file.
   - **Import Database**: Restores student records or merges external profile lists from JSON backups.

---

## 🛠️ Tech Stack & Files

- **Core Structure**: [index.html](file:///c:/Users/vansh/OneDrive/Documents/internship_practial/project_1_students_details/index.html)
- **Styling**: [style.css](file:///c:/Users/vansh/OneDrive/Documents/internship_practial/project_1_students_details/style.css) (Vanilla CSS featuring glassmorphism, responsive CSS grid, flex layouts, and keyframe animations)
- **Core Controller**: [app.js](file:///c:/Users/vansh/OneDrive/Documents/internship_practial/project_1_students_details/app.js) (Manages internal array state, validation algorithms, dashboard metrics, and local storage integration)
- **Icons**: Lucide Icons (imported via CDN)
- **Fonts**: Outfit (headings) and Inter (body content) imported via Google Fonts API

---

## 🏃 How to Run the Website

Since the project is built using vanilla Web standards (HTML, CSS, and JS), it does not require any build tools or packages.

### Option 1: Direct File Open
Double-click `index.html` inside this directory to open the portal immediately in any modern web browser.

### Option 2: Live Server (Recommended)
If you are using Visual Studio Code:
1. Install the **Live Server** extension.
2. Right-click `index.html` and select **Open with Live Server**.
3. The site will run on a local port (usually `http://127.0.0.1:5500/`), enabling automatic hot-reloading when modifications are saved.
