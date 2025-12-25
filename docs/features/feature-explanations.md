# 📚 Feature Explanations - Settings, Profile & Notifications

## 1️⃣ **Notifications System**

### What It Does
Displays real-time notifications to users. For example:
- When a new ticket arrives
- When an urgent ticket is assigned
- When someone mentions you (@mention)
- When there's a system update

### How It Works

#### a) NotificationPopover (Bell icon in top right):
A small popup window that opens when you click the bell icon:
- Shows unread notification count with red badge (e.g., 5)
- Each notification has:
  - An icon (warning for urgent, inbox icon for new ticket)
  - Title
  - Short description
  - Time ago it was received ("5 mins ago", "2 hours ago")
  - Unread notifications are highlighted with blue background

**Features:**
- ✅ "Mark All as Read" button - mark all notifications read with one click
- 🔄 Refresh button - check for new notifications
- 🔗 Clicking a notification takes you to related page (e.g., ticket detail)
- "View All Notifications" button - goes to full notifications page

#### b) Notifications Page (/dashboard/notifications):
Full-screen page listing all notifications. Can include more details and filtering options.

---

## 2️⃣ **Settings Page**

### What It Does
Manages all application personalization and security settings.

### 4 Main Sections:

#### **📋 Profile Tab**
User's personal information:
- Name/Surname
- Email (read-only, display only)
- Phone number
- Position/Title
- **Regional Settings:**
  - Language selection (Turkish/English)
  - Timezone (Istanbul, London, etc.)
  - Date format (DD/MM/YYYY or MM/DD/YYYY)
  - Time format (24-hour or 12-hour)

#### **🔔 Notifications Tab**
Configure when you want to receive notifications:

**Email Notifications:**
- ✅ Master on/off toggle
- Urgent tickets
- New tickets
- Ticket updates
- Assigned tickets
- Mentions (@mention)
- Daily digest email
- Weekly digest email

**Push Notifications (Browser):**
- Urgent tickets
- New tickets
- Updates
- Assignments
- Mentions

**Desktop Notifications:**
- System notifications on/off
- Notification sound on/off

**Quiet Hours:**
- Start time (e.g., 22:00)
- End time (e.g., 08:00)
- No notifications during these hours

#### **🎨 Appearance Tab**
Visual settings:

**Theme:**
- 🌞 Light
- 🌙 Dark
- 🔄 System (automatic - follows OS)

**Font Size:**
- Small (14px)
- Medium (16px - default)
- Large (18px)

**Accessibility:**
- Compact mode (tighter UI, more content)
- Reduced motion (disable animations)
- High contrast (clearer colors)

#### **🔒 Security Tab**
Account security settings:

**Password:**
- Current password
- New password (min 8 characters)
- Password confirmation
- "Change Password" button

**Two-Factor Authentication (2FA):**
- Status: Active/Inactive
- QR code setup
- Backup codes

**Active Sessions:**
- Which devices are logged in
- IP address, device info, last activity for each session
- "End Session" button

**Danger Zone:**
- 🗑️ Delete Account (irreversible!)

#### **⚡ Action Buttons (Top right):**
- 📥 Import - load settings from JSON file
- 📤 Export - save settings as JSON file
- 🔄 Reset - restore all settings to defaults

---

## 3️⃣ **Profile Page (/dashboard/profile)**

### What It Does
Shows user's general performance statistics and activities.

### Sections:

#### **👤 User Info (Top):**
- Profile photo
- Name/Surname
- Position
- Email
- Phone
- "Edit Profile" button (goes to settings page)

#### **📊 Performance Metrics (4 Cards):**
1. **Tickets Resolved:** Total tickets you've resolved
2. **Average Response Time:** How fast you respond
3. **Satisfaction Rate:** How customers rate you (%)
4. **Active Tickets:** How many tickets currently on you

Each card has a trend indicator:
- ↗️ Green arrow: Increase from last month (good)
- ↘️ Red arrow: Decrease from last month
- ➡️ Gray line: No change

#### **📈 Statistics:**
- Daily/weekly/monthly charts
- Category-based distribution
- Performance trends

#### **📝 Recent Activities:**
Recent actions taken:
- "Resolved ticket TKT-001 - 2 hours ago"
- "Added comment to TKT-005 - 5 hours ago"
Each activity is clickable, takes you to related ticket

---

## 🔧 **Technical Infrastructure (How It's Coded)**

**1. State Management (useNotifications, useSettings):**
- Data storage in browser using `localStorage`
- Real-time updates
- Automatic synchronization

**2. Responsive Design:**
- Tab titles abbreviated on mobile (icon only)
- Full text visible on desktop
- Action buttons hidden on mobile

**3. Accessibility:**
- Screen reader support
- Keyboard navigation
- ARIA labels
- Color-blind friendly

**4. Type Safety:**
- All types defined with TypeScript
- Input validation with Zod
- All data structures safe
