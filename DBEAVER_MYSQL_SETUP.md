# DBeaver MySQL Driver Setup Guide

## Problem
Error: "Class not found: com.mysql.cj.jdbc.Driver"
This means DBeaver cannot find the MySQL JDBC driver.

## Solution: Configure MySQL Driver in DBeaver

### Step 1: Download MySQL JDBC Driver

1. Go to MySQL Connector/J download page:
   - Official: https://dev.mysql.com/downloads/connector/j/
   - Or direct download: https://dev.mysql.com/get/Downloads/Connector-J/mysql-connector-j-8.3.0.zip

2. Download the ZIP file (Platform Independent version)

3. Extract the ZIP file and locate `mysql-connector-j-8.3.0.jar` (or similar version)

### Step 2: Configure Driver in DBeaver

#### Method 1: Through Driver Manager (Recommended)

1. **Open DBeaver**
2. **Go to Database → Driver Manager** (or press `Ctrl+Shift+D`)
3. **Find MySQL** in the driver list
4. **Click "Edit"** button
5. **Go to "Libraries" tab**
6. **Click "Add File"** button
7. **Browse and select** the `mysql-connector-j-8.3.0.jar` file you downloaded
8. **Click "OK"** to save

#### Method 2: Through New Connection Wizard

1. **Click "New Database Connection"** (or press `Ctrl+Shift+N`)
2. **Select "MySQL"** from the list
3. **Click "Edit Driver Settings"** button (gear icon)
4. **Go to "Libraries" tab**
5. **Click "Add File"** button
6. **Browse and select** the `mysql-connector-j-8.3.0.jar` file
7. **Click "OK"**

### Step 3: Create Connection

1. **Host:** `localhost`
2. **Port:** `3306`
3. **Database:** `from_heart_practice` (or your database name)
4. **Username:** `root` (or your MySQL username)
5. **Password:** Your MySQL password
6. **Click "Test Connection"** to verify
7. **Click "Finish"** to save

## Alternative: Quick Fix Using Maven Repository

If you prefer, you can download directly from Maven:

1. Go to: https://repo1.maven.org/maven2/mysql/mysql-connector-java/
2. Download the latest version (e.g., `mysql-connector-java-8.0.33.jar`)
3. Follow Step 2 above to add it to DBeaver

## Verify Connection

After configuration:
1. Test the connection using "Test Connection" button
2. If successful, you should see "Connected" message
3. Expand the connection to see your database and tables

## Troubleshooting

### If driver still not found:
1. Make sure you downloaded the correct JAR file (not the source code)
2. Restart DBeaver after adding the driver
3. Check DBeaver logs: Window → Show View → Log

### If connection fails:
1. Verify MySQL is running: `mysql --version` or check MySQL service
2. Check MySQL user permissions
3. Verify firewall settings (port 3306 should be open)
4. Check MySQL configuration file (`my.cnf` or `my.ini`)

## Your Database Configuration

Based on your `.env` file:
- **Host:** localhost
- **Port:** 3306
- **Database:** from_heart_practice
- **Username:** root
- **Password:** (check your .env file)

## Notes

- The MySQL Connector/J driver is a JAR file that DBeaver needs to connect to MySQL
- DBeaver uses JDBC (Java Database Connectivity) to connect to databases
- Make sure you're using a compatible version (8.x is recommended for MySQL 8.0+)

