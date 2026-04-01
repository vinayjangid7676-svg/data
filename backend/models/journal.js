const db = require('../config/db'); 

const JournalModel = {
  // 1. Naya Trade Create Karna
  create: async (data) => {
    const { trade_date, symbol, strategy,emotions, type, rr, pnl } = data;
    
    // id aur created_at database khud handle karega (AUTO_INCREMENT & DEFAULT)
    const query = `
      INSERT INTO trades 
      (trade_date, symbol, strategy,emotions, type, rr, pnl) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    
    // Values ko usi order mein rakhein jo query mein hai
    const values = [
      trade_date || new Date().toISOString().slice(0, 10), // Agar date nahi hai to aaj ki date
      symbol, 
      strategy, 
      emotions,
      type, 
      rr, 
      pnl
    ];

    try {
      const [result] = await db.query(query, values);
      return result;
    } catch (err) {
      console.error("Database Insert Error:", err);
      throw err;
    }
  },
  
  // 2. Saare Trades Fetch Karna
  findAll: async () => {
    try {
      // created_at DESC se latest trades sabse upar dikhenge
      const [rows] = await db.query("SELECT * FROM trades ORDER BY created_at DESC");
      return rows;
    } catch (err) {
      console.error("Database Fetch Error:", err);
      throw err;
    }
  }
};

module.exports = JournalModel;