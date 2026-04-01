const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
require('dotenv').config();
const db = require('./config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const app = express();
app.use(cors());
app.use(express.json());
const JournalModel = require('./models/journal');
const nodemailer = require('nodemailer'); // Yeh line missing hai
// Pehle se likhe imports ke niche ye add karein
const User = require('./models/login'); // Check karein ki path sahi hai ya nahi
const JWT_SECRET = process.env.JWT_SECRET || "your_secret_key"; // Secret key define karein

db.getConnection()
    .then(() => console.log("✅ Database Connected!"))
    .catch(err => console.error("❌ DB Connection Failed:", err.message));

const verifyToken = (req, res, next) => {
    // Header check karein
    const authHeader = req.headers['authorization']; 
    
    if (!authHeader) {
        return res.status(403).json({ message: "Token missing!" });
    }
    // "Bearer <token>" mein se sirf <token> nikalne ke liye split karein
    const token = authHeader.split(" ")[1];
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.status(401).json({ message: "Invalid or Expired Token" });
        }
        req.user = decoded;
        next(); 
    });
};
// 3. Delete Trade (Security check: wahi user delete kar sake jiska trade hai)
app.delete('/api/trades/delete/:id', verifyToken, async (req, res) => {
    const { id } = req.params;
    const userId = req.user.id;

    try {
        // Sirf wahi trade delete hoga jiska ID match karega AND user_id match karega
        const [result] = await db.query('DELETE FROM trades WHERE id = ? AND user_id = ?', [id, userId]);

        if (result.affectedRows > 0) {
            res.status(200).json({ success: true, message: "Trade deleted" });
        } else {
            res.status(403).json({ success: false, message: "Unauthorized or not found" });
        }
    } catch (err) {
        res.status(500).json({ error: "Delete failed" });
    }
});
// UPDATE Trade
app.put('/api/trades/:id', async (req, res) => {
    try {
        await JournalModel.update(req.params.id, req.body);
        res.json({ message: "Trade Updated Successfully" });
    } catch (err) {
        res.status(500).json({ error: "Update failed" });
    }
});

// 1. Get Trades (Sirf logged-in user ki)
app.get('/api/trades', verifyToken, async (req, res) => {
    try {
        const userId = req.user.id; // Token se nikali gayi ID
        // Model mein userId pass karein
        const rows = await JournalModel.findByUser(userId); 
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: "Fetch failed" });
    }
});

// 2. Add New Trade (User ID ke saath save karein)
app.post('/api/trades', verifyToken, async (req, res) => {
    try {
        // Frontend se aaye data mein backend ki decoded ID merge karein
        const tradeData = { ...req.body, user_id: req.user.id }; 
        const result = await JournalModel.create(tradeData);
        res.json({ success: true, message: "Trade Added!", id: result.insertId });
    } catch (err) {
        console.error("Insert Error:", err);
        res.status(500).json({ error: "Insert failed" });
    }
});
// 1. SMTP Configuration (Bilkul PHPMailer ki tarah)
const transporter = nodemailer.createTransport({
    host: 'mail.gkontechnologies.com',
    port: 465,
    secure: true,
    auth: {
        user: 'sales@gkontechnologies.com',  
        pass: '15h_AC#*Ccsc' 
    }
});


// --- FORGOT PASSWORD ROUTE (Step 1: OTP Send) ---
app.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body; 
    const user = await User.findByEmail(email); 
    if (!user) {
      return res.status(404).json({ success: false, message: "This email does not exist." });
    } 
    // 6-digit OTP generate karein
    const otp = Math.floor(100000 + Math.random() * 900000).toString(); 
    const expiry = new Date(Date.now() + 10 * 60000); // 10 minutes valid
    await db.query('UPDATE login SET otp = ?, otp_expiry = ? WHERE email = ?', [otp, expiry, email]); 
    const mailOptions = {
      from: "sales@gkontechnologies.com",
      to: email,
      subject: 'Password Reset OTP',
      text: `Aapka password reset OTP hai: ${otp}. Ye 10 minutes tak valid hai.`
    }; 
    try { 
        const info = await transporter.sendMail(mailOptions); 
        return res.status(200).json({ 
            success: true, 
            message: "OTP sent successfully!" 
        });
    } catch (error) { 
        return res.status(500).json({ 
            success: false, 
            message: "Mail server error: " + error.message 
        });
    }
  } catch (err) { 
    res.status(500).json({ success: false, message: err.message });
  }
});
// --- RESET PASSWORD ROUTE (Step 2: OTP Verify & Password Update) ---
app.post("/reset-password", async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const [rows] = await db.query('SELECT * FROM login WHERE email = ? AND otp = ?', [email, otp]);
    const user = rows[0];

    if (!user) {
      return res.status(400).json({ success: false, message: "Invalid OTP or Email." });
    }

    // Check if OTP is expired
    if (new Date() > new Date(user.otp_expiry)) {
      return res.status(400).json({ success: false, message: "OTP has expired." });
    }

    // New Password Hash karein
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Password update karein aur OTP clear karein
    await db.query('UPDATE login SET password = ?, otp = "", otp_expiry = NULL WHERE email = ?', [hashedPassword, email]);

    res.status(200).json({ success: true, message: "Password updated successfully!" });

  } catch (err) {
    console.error("DETAILED ERROR:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});
// --- SIGNUP ROUTE ---
app.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Check if user already exists
    // Note: User.findByEmail should internaly point to 'login' table
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Email already exists. Please Login." });
    }

    // 2. Create User
    // Note: User.create should internally point to 'login' table
    await User.create({ name, email, password });
    res.status(201).json({ success: true, message: "User registered successfully!" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});
// --- LOGIN ROUTE ---
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findByEmail(email);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    console.log("Is Match?:", isMatch);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1h' });
    res.status(200).json({
      success: true,
      token: token,
      user: { name: user.name, email: user.email }
    });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});
app.listen(5199, () => console.log("Server running on port 5199"));