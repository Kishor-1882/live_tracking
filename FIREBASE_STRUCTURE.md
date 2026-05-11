# Firebase Firestore Structure

This document outlines the database schema for the Live Tracking system as per the current Firestore implementation.

## Collections

### 1. `branchs`
Stores information about different office branches.
- **Document ID**: Branch Name (e.g., `Chennai`, `Coimbatore`)
- **Fields**:
    - `name` (string): The name of the branch.
    - `count` (number): Number of employees or records associated with this branch.

---

### 2. `customers`
Stores customer details and their geographic locations.
- **Document ID**: Auto-generated ID (e.g., `8OkWEKzxOdikaLAJvSMG`)
- **Fields**:
    - `name` (string): Customer name (e.g., "customer Our Land").
    - `contact` (string): Contact phone number.
    - `branch` (string): Associated branch name.
    - `createdAt` (timestamp): Time of document creation.
    - `location` (map):
        - `address` (string): Physical address or landmark.
        - `name` (string): Location name.
        - `lat` (number): Latitude coordinate.
        - `lng` (number): Longitude coordinate.

---

### 3. `users`
Stores profile and status information for employees/users.
- **Document ID**: Unique User ID (e.g., `01LpVICY9ZYOr4amvDCylYV0Ydt1`)
- **Fields**:
    - `displayName` (string): Full name of the user.
    - `email` (string): User's email address.
    - `phoneNumber` (string): User's phone number.
    - `password` (string): User's password.
    - `branch` (string): Assigned branch.
    - `area` (string): Assigned area (e.g., "KARUR").
    - `deviceId` (string): Registered device ID for tracking.
    - `isTracking` (boolean): Current tracking status.
    - `isBreak` (boolean): Whether the user is currently on a break.
    - `profileImage` (string): URL to the profile picture in Firebase Storage.
    - `lastRecordDate` (string): Date of the last tracking record (YYYY-MM-DD).
    - `lastUpdated` (timestamp/null): Timestamp of the last status update.

---

### 4. `tracking`
Stores real-time and historical tracking data for users.
- **Document ID**: Matches the User ID from the `users` collection.
- **Fields**:
    - `initialized` (boolean): Whether tracking has been initialized for this user.
    - `lastRecordDate` (string): Date of the last record.
    - `totalDistanceKm` (number): Total cumulative distance covered by the user.
    - `lastUpdated` (null): Reserved for future use.

#### Sub-collection: `dailyRecords`
Stores tracking details grouped by date.
- **Document ID**: Date string (YYYY-MM-DD, e.g., `2026-05-07`)
- **Fields**:
    - `userId` (string): Reference to the user.
    - `displayName` (string): User's name at the time of recording.
    - `branch` (string): User's branch at the time of recording.
    - `startTime` (timestamp): Tracking start time for the day.
    - `isTracking` (boolean): Tracking status for the day.
    - `isBreak` (boolean): Break status for the day.
    - `totalDistanceKm` (number): Total distance covered on this specific day.
    - `cumulativeDistanceKm` (number): Running total of distance.
    - `distanceFromPrevious` (number): Distance between the last two recorded points.
    - `lat` (number): Current/Last latitude.
    - `lng` (number): Current/Last longitude.
    - `profileImage` (string): Snapshot of profile image URL.
    - `locations` (array of objects):
        - `lat` (number): Latitude.
        - `lng` (number): Longitude.
        - `time` (timestamp): Time of this specific coordinate record.

---

### 5. `admins`
Stores profile information for administrative users.
- **Document ID**: Auto-generated ID (e.g., `4d9qofx60DSOSBZDIjnuTPrQNsH3`)
- **Fields**:
    - `displayName` (string): Admin's full name.
    - `emailId` (string): Admin's email address.
    - `phno` (string): Admin's phone number.
    - `password` (string): Admin's login password.
    - `address` (string): Admin's physical address.
    - `profileUrl` (string): URL to the admin's profile picture in Firebase Storage.
    - `createdAt` (timestamp): Time when the admin account was created.

---

### 6. `fvm`, `mail`, `tasks`
(Additional collections observed in the root collection list)
