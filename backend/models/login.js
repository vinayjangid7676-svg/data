// model/user.js
const db = require('../config/db');
const bcrypt = require('bcryptjs');

const UserModel = {
  findByEmail: async (email) => {
    const [rows] = await db.query("SELECT * FROM login WHERE email = ?", [email]);
    return rows[0];
  },

  create: async (userData) => {
    const { name, email, password } = userData;
    // Password ko hash karna zaroori hai security ke liye
    const hashedPassword = await bcrypt.hash(password, 10);
    const query = "INSERT INTO login (name, email, password) VALUES (?, ?, ?)";
    const [result] = await db.query(query, [name, email, hashedPassword]);
    return result;
  }
};

module.exports = UserModel;